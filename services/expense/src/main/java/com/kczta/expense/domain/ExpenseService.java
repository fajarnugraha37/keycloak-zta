package com.kczta.expense.domain;

import com.kczta.expense.infrastructure.*;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import org.jboss.logging.Logger;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.*;

@ApplicationScoped
public class ExpenseService {
    private static final Logger LOG = Logger.getLogger(ExpenseService.class);

    private final ExpenseReportRepository reportRepo;
    private final OutboxEventRepository outboxRepo;
    private final AclRepository aclRepo;
    private final CurrencyRepository currencyRepo;
    private final ExpenseCategoryRepository categoryRepo;

    public ExpenseService(ExpenseReportRepository reportRepo, OutboxEventRepository outboxRepo,
                          AclRepository aclRepo, CurrencyRepository currencyRepo,
                          ExpenseCategoryRepository categoryRepo) {
        this.reportRepo = reportRepo;
        this.outboxRepo = outboxRepo;
        this.aclRepo = aclRepo;
        this.currencyRepo = currencyRepo;
        this.categoryRepo = categoryRepo;
    }

    // =========================================================================
    // Authorization
    // =========================================================================

    public boolean canRead(ExpenseReport report, UUID userId, List<String> roles) {
        if (report.createdBy.equals(userId)) return true;
        if (!aclRepo.findPermissions("ExpenseReport", report.id, userId, roles).isEmpty()) return true;
        return false;
    }

    public boolean canEdit(ExpenseReport report, UUID userId) {
        return report.createdBy.equals(userId) &&
               ("DRAFT".equals(report.status) || "CLARIFICATION_REQUESTED".equals(report.status));
    }

    public void requireOwnerOrAcl(ExpenseReport report, UUID userId, List<String> roles) {
        if (!canRead(report, userId, roles)) {
            throw new SecurityException("Access denied to expense report " + report.id);
        }
    }

    // =========================================================================
    // Create
    // =========================================================================

    @Transactional
    public ExpenseReport createDraft(String title, UUID baseCurrencyId, UUID userId) {
        Currency baseCurrency = currencyRepo.findById(baseCurrencyId);
        if (baseCurrency == null) throw new IllegalArgumentException("Base currency not found: " + baseCurrencyId);

        ExpenseReport report = new ExpenseReport();
        report.title = title;
        report.baseCurrency = baseCurrency;
        report.createdBy = userId;
        report.updatedBy = userId;
        reportRepo.persist(report);

        appendHistory(report, null, "DRAFT", userId, "Report created");
        outboxRepo.publish("ExpenseReport", report.id, "ExpenseCreated", Map.of("id", report.id));

        LOG.infof("Expense report created: %s by user %s", report.id, userId);
        return report;
    }

    // =========================================================================
    // Line Items
    // =========================================================================

    @Transactional
    public ExpenseLineItem addLineItem(UUID reportId, UUID categoryId, LocalDate transactionDate,
                                        BigDecimal originalAmount, UUID originalCurrencyId,
                                        BigDecimal exchangeRate, String description, UUID userId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new jakarta.ws.rs.NotFoundException("Report not found: " + reportId);
        if (!"DRAFT".equals(report.status)) throw new IllegalStateException("Can only add items to DRAFT reports");

        ExpenseCategory category = categoryRepo.findById(categoryId);
        if (category == null) throw new IllegalArgumentException("Category not found: " + categoryId);

        Currency originalCurrency = currencyRepo.findById(originalCurrencyId);
        if (originalCurrency == null) throw new IllegalArgumentException("Currency not found: " + originalCurrencyId);

        if (exchangeRate == null) exchangeRate = BigDecimal.ONE;
        BigDecimal baseCurrencyAmount = originalAmount.multiply(exchangeRate).setScale(4, RoundingMode.HALF_EVEN);

        ExpenseLineItem item = new ExpenseLineItem();
        item.expenseReport = report;
        item.expenseCategory = category;
        item.transactionDate = transactionDate;
        item.description = description;
        item.originalAmount = originalAmount;
        item.originalCurrency = originalCurrency;
        item.exchangeRate = exchangeRate;
        item.baseCurrencyAmount = baseCurrencyAmount;
        item.createdBy = userId;
        item.updatedBy = userId;

        // Soft limit policy violation check
        if (category.softLimitAmount != null && originalAmount.compareTo(category.softLimitAmount) > 0) {
            item.isPolicyViolation = true;
            item.violationReason = String.format("Exceeds soft limit of %s %s",
                    category.softLimitAmount.toPlainString(), category.limitCurrency != null ? category.limitCurrency.code : "");
        }

        report.lineItems.add(item);
        recalculateTotals(report);
        report.updatedBy = userId;
        reportRepo.persist(report);

        LOG.infof("Line item %s added to report %s", item.id, reportId);
        return item;
    }

    // =========================================================================
    // Submit
    // =========================================================================

    @Transactional
    public ExpenseReport submit(UUID reportId, UUID userId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new jakarta.ws.rs.NotFoundException("Report not found");
        if (!"DRAFT".equals(report.status)) throw new IllegalStateException("Only DRAFT reports can be submitted");
        if (!report.createdBy.equals(userId)) throw new SecurityException("Only the owner can submit");
        if (report.lineItems.isEmpty()) throw new IllegalStateException("Cannot submit an empty report");

        String prevStatus = report.status;
        report.status = "SUBMITTED";
        report.submittedAt = OffsetDateTime.now();
        report.updatedBy = userId;
        recalculateTotals(report);
        reportRepo.persist(report);

        appendHistory(report, prevStatus, "SUBMITTED", userId, "Report submitted for approval");
        outboxRepo.publish("ExpenseReport", report.id, "ExpenseSubmitted",
                Map.of("id", report.id, "submittedBy", userId));

        LOG.infof("Expense report %s submitted by %s", reportId, userId);
        return report;
    }

    // =========================================================================
    // Approve / Reject (Manager — supports partial line-item approval)
    // =========================================================================

    @Transactional
    public ExpenseReport approveReject(UUID reportId, List<ApproveRejectAction> actions, String comment, UUID actorId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new jakarta.ws.rs.NotFoundException("Report not found");
        if (!"SUBMITTED".equals(report.status)) throw new IllegalStateException("Can only approve/reject SUBMITTED reports");

        boolean hasApproved = false;
        boolean hasRejected = false;
        BigDecimal approvedTotal = BigDecimal.ZERO;

        for (ApproveRejectAction action : actions) {
            ExpenseLineItem item = report.lineItems.stream()
                    .filter(i -> i.id.equals(action.lineItemId))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("Line item not found: " + action.lineItemId));

            if (!"PENDING".equals(item.status)) {
                throw new IllegalStateException("Line item " + item.id + " is already " + item.status);
            }

            item.status = action.action;
            item.updatedBy = actorId;

            if ("APPROVED".equals(action.action)) {
                hasApproved = true;
                approvedTotal = approvedTotal.add(item.baseCurrencyAmount);
            } else {
                hasRejected = true;
            }
        }

        // Determine report status
        String prevStatus = report.status;
        if (actions.size() == report.lineItems.size()) {
            if (hasRejected && hasApproved) {
                report.status = "PARTIALLY_APPROVED";
            } else if (hasRejected) {
                report.status = "REJECTED";
            } else {
                report.status = "APPROVED";
            }
        }

        report.approvedBaseAmount = approvedTotal.setScale(4, RoundingMode.HALF_EVEN);
        report.approvedAt = OffsetDateTime.now();
        report.updatedBy = actorId;
        reportRepo.persist(report);

        appendHistory(report, prevStatus, report.status, actorId,
                comment != null ? comment : (report.status + " by manager"));

        outboxRepo.publish("ExpenseReport", report.id, "Expense" + report.status,
                Map.of("id", report.id, "status", report.status, "actorId", actorId));

        LOG.infof("Report %s status changed: %s -> %s by %s", reportId, prevStatus, report.status, actorId);
        return report;
    }

    // =========================================================================
    // Clarification (Finance escalation)
    // =========================================================================

    @Transactional
    public ExpenseReport requestClarification(UUID reportId, String note, UUID actorId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new jakarta.ws.rs.NotFoundException("Report not found");
        if (!List.of("APPROVED", "PARTIALLY_APPROVED").contains(report.status))
            throw new IllegalStateException("Can only clarify APPROVED or PARTIALLY_APPROVED reports");

        String prevStatus = report.status;
        report.status = "CLARIFICATION_REQUESTED";
        report.updatedBy = actorId;
        reportRepo.persist(report);

        appendHistory(report, prevStatus, "CLARIFICATION_REQUESTED", actorId, note);

        outboxRepo.publish("ExpenseReport", report.id, "ClarificationRequested",
                Map.of("id", report.id, "actorId", actorId));

        LOG.infof("Clarification requested for report %s by %s", reportId, actorId);
        return report;
    }

    // =========================================================================
    // Payout (Finance trigger)
    // =========================================================================

    @Transactional
    public ExpenseReport triggerPayout(UUID reportId, UUID actorId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new jakarta.ws.rs.NotFoundException("Report not found");
        if (!List.of("APPROVED", "PARTIALLY_APPROVED").contains(report.status))
            throw new IllegalStateException("Only approved reports can be paid out");

        String prevStatus = report.status;
        report.status = "PROCESSING_PAYMENT";
        report.updatedBy = actorId;
        reportRepo.persist(report);

        appendHistory(report, prevStatus, "PROCESSING_PAYMENT", actorId, "Payout initiated");

        outboxRepo.publish("ExpenseReport", report.id, "PayoutInitiated",
                Map.of("id", report.id, "amount", report.approvedBaseAmount.toPlainString()));

        LOG.infof("Payout triggered for report %s by %s", reportId, actorId);
        return report;
    }

    // =========================================================================
    // Soft Delete (DRAFT only)
    // =========================================================================

    @Transactional
    public void softDelete(UUID reportId, UUID userId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new jakarta.ws.rs.NotFoundException("Report not found");
        if (!"DRAFT".equals(report.status)) throw new IllegalStateException("Only DRAFT reports can be deleted");
        reportRepo.softDelete(report, userId);

        LOG.infof("Report %s soft-deleted by %s", reportId, userId);
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    private void recalculateTotals(ExpenseReport report) {
        BigDecimal total = report.lineItems.stream()
                .map(i -> i.baseCurrencyAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(4, RoundingMode.HALF_EVEN);
        report.totalBaseAmount = total;
    }

    private void appendHistory(ExpenseReport report, String fromStatus, String toStatus,
                               UUID actorId, String comment) {
        ExpenseWorkflowHistory history = new ExpenseWorkflowHistory();
        history.expenseReport = report;
        history.fromStatus = fromStatus;
        history.toStatus = toStatus;
        history.actorId = actorId;
        history.actionTimestamp = OffsetDateTime.now();
        history.commentNote = comment;
        report.workflowHistory.add(history);
    }

    public record ApproveRejectAction(UUID lineItemId, String action, String rejectReason) {}
}
