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

    public ExpenseService(ExpenseReportRepository reportRepo, OutboxEventRepository outboxRepo,
                          AclRepository aclRepo) {
        this.reportRepo = reportRepo;
        this.outboxRepo = outboxRepo;
        this.aclRepo = aclRepo;
    }

    // =========================================================================
    // ZTA Authorization (ARCHITECTURE.md:60-61)
    // =========================================================================
    public boolean isOwner(ExpenseReport report, UUID userId) {
        return report.createdBy.equals(userId);
    }

    public boolean isOwnerOrHasAcl(ExpenseReport report, UUID userId, List<String> attributes) {
        if (report.createdBy.equals(userId)) return true;
        return !aclRepo.findPermissions("ExpenseReport", report.id, userId, attributes).isEmpty();
    }

    public void requireOwnerOrAcl(ExpenseReport report, UUID userId, List<String> attributes) {
        if (!isOwnerOrHasAcl(report, userId, attributes)) {
            throw new SecurityException("Access denied to expense report " + report.id);
        }
    }

    public void requireEditable(ExpenseReport report, UUID userId) {
        if (!report.createdBy.equals(userId))
            throw new SecurityException("Only the owner can edit report " + report.id);
        if (!"DRAFT".equals(report.status) && !"CLARIFICATION_REQUESTED".equals(report.status))
            throw new IllegalStateException("Report " + report.id + " is not in editable state");
    }

    // =========================================================================
    // Create (outbox embedded in transaction per GEMINI.md:2.2)
    // =========================================================================
    @Transactional
    public ExpenseReport createDraft(String title, UUID baseCurrencyId, UUID userId,
                                     CurrencyRepository currencyRepo) {
        Currency baseCurrency = currencyRepo.findById(baseCurrencyId);
        if (baseCurrency == null) throw new IllegalArgumentException("Base currency not found");

        ExpenseReport report = new ExpenseReport();
        report.title = title;
        report.baseCurrency = baseCurrency;
        report.createdBy = userId;
        report.updatedBy = userId;
        reportRepo.persist(report);
        reportRepo.flush();

        appendHistory(report, null, "DRAFT", userId, "Report created");

        // Outbox in same transaction
        outboxRepo.publish("ExpenseReport", report.id, "ExpenseCreated",
                Map.of("id", report.id.toString(), "title", title, "createdBy", userId.toString()));

        LOG.infof("Expense report created: %s by user %s", report.id, userId);
        return report;
    }

    // =========================================================================
    // Add Line Item
    // =========================================================================
    @Transactional
    public ExpenseLineItem addLineItem(UUID reportId, UUID categoryId, LocalDate transactionDate,
                                        BigDecimal originalAmount, UUID originalCurrencyId,
                                        BigDecimal exchangeRate, String description, UUID userId,
                                        CurrencyRepository currencyRepo, ExpenseCategoryRepository categoryRepo) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new RuntimeException("Report not found: " + reportId);
        if (!"DRAFT".equals(report.status)) throw new IllegalStateException("Can only add items to DRAFT reports");
        if (!report.createdBy.equals(userId)) throw new SecurityException("Only owner can add items");

        ExpenseCategory category = categoryRepo.findById(categoryId);
        Currency originalCurrency = currencyRepo.findById(originalCurrencyId);
        if (category == null) throw new IllegalArgumentException("Category not found");
        if (originalCurrency == null) throw new IllegalArgumentException("Currency not found");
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

        if (category.softLimitAmount != null && originalAmount.compareTo(category.softLimitAmount) > 0) {
            item.isPolicyViolation = true;
            item.violationReason = "Exceeds soft limit of " + category.softLimitAmount.toPlainString() +
                    (category.limitCurrency != null ? " " + category.limitCurrency.code : "");
        }

        report.lineItems.add(item);
        recalculateTotals(report);
        report.updatedBy = userId;
        reportRepo.persist(report);

        outboxRepo.publish("ExpenseReport", report.id, "LineItemAdded",
                Map.of("reportId", report.id.toString(), "itemId", item.id.toString()));

        LOG.infof("Line item %s added to report %s", item.id, reportId);
        return item;
    }

    // =========================================================================
    // Submit
    // =========================================================================
    @Transactional
    public ExpenseReport submit(UUID reportId, UUID userId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new RuntimeException("Report not found");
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
                Map.of("id", report.id.toString(), "title", report.title,
                        "amount", report.totalBaseAmount.toPlainString(),
                        "submittedBy", userId.toString()));

        LOG.infof("Report %s submitted by %s", reportId, userId);
        return report;
    }

    // =========================================================================
    // Approve / Reject (Manager — partial line-item approval)
    // =========================================================================
    @Transactional
    public ExpenseReport approveReject(UUID reportId, List<ApproveRejectAction> actions,
                                        String comment, UUID actorId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new RuntimeException("Report not found");
        if (!"SUBMITTED".equals(report.status))
            throw new IllegalStateException("Can only approve/reject SUBMITTED reports");

        boolean hasApproved = false, hasRejected = false;
        BigDecimal approvedTotal = BigDecimal.ZERO;

        for (var action : actions) {
            var item = report.lineItems.stream()
                    .filter(i -> i.id.equals(action.lineItemId))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("Line item not found: " + action.lineItemId));
            if (!"PENDING".equals(item.status))
                throw new IllegalStateException("Line item " + item.id + " is already " + item.status);
            item.status = action.action;
            item.updatedBy = actorId;
            if ("APPROVED".equals(action.action)) {
                hasApproved = true;
                approvedTotal = approvedTotal.add(item.baseCurrencyAmount);
            } else {
                hasRejected = true;
            }
        }

        String prevStatus = report.status;
        if (hasRejected && hasApproved) report.status = "PARTIALLY_APPROVED";
        else if (hasRejected) report.status = "REJECTED";
        else report.status = "APPROVED";

        report.approvedBaseAmount = approvedTotal.setScale(4, RoundingMode.HALF_EVEN);
        report.approvedAt = OffsetDateTime.now();
        report.updatedBy = actorId;
        reportRepo.persist(report);

        appendHistory(report, prevStatus, report.status, actorId,
                comment != null ? comment : (report.status + " by manager"));

        outboxRepo.publish("ExpenseReport", report.id, "Expense" + report.status,
                Map.of("id", report.id.toString(), "status", report.status,
                        "amount", report.approvedBaseAmount.toPlainString(),
                        "actorId", actorId.toString()));

        LOG.infof("Report %s: %s -> %s by %s", reportId, prevStatus, report.status, actorId);
        return report;
    }

    // =========================================================================
    // Clarification (Finance)
    // =========================================================================
    @Transactional
    public ExpenseReport requestClarification(UUID reportId, String note, UUID actorId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new RuntimeException("Report not found");
        if (!List.of("APPROVED", "PARTIALLY_APPROVED").contains(report.status))
            throw new IllegalStateException("Can only clarify APPROVED/PARTIALLY_APPROVED reports");

        String prevStatus = report.status;
        report.status = "CLARIFICATION_REQUESTED";
        report.updatedBy = actorId;
        reportRepo.persist(report);

        appendHistory(report, prevStatus, "CLARIFICATION_REQUESTED", actorId, note);

        outboxRepo.publish("ExpenseReport", report.id, "ClarificationRequested",
                Map.of("id", report.id.toString(), "note", note, "actorId", actorId.toString()));

        LOG.infof("Clarification requested for report %s by %s", reportId, actorId);
        return report;
    }

    // =========================================================================
    // Payout (Finance)
    // =========================================================================
    @Transactional
    public ExpenseReport triggerPayout(UUID reportId, UUID actorId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new RuntimeException("Report not found");
        if (!List.of("APPROVED", "PARTIALLY_APPROVED").contains(report.status))
            throw new IllegalStateException("Only approved reports can be paid out");

        String prevStatus = report.status;
        report.status = "PROCESSING_PAYMENT";
        report.updatedBy = actorId;
        reportRepo.persist(report);

        appendHistory(report, prevStatus, "PROCESSING_PAYMENT", actorId, "Payout initiated");

        outboxRepo.publish("ExpenseReport", report.id, "PayoutInitiated",
                Map.of("id", report.id.toString(), "amount", report.approvedBaseAmount.toPlainString(),
                        "actorId", actorId.toString()));

        LOG.infof("Payout triggered for report %s by %s", reportId, actorId);
        return report;
    }

    // =========================================================================
    // Soft Delete
    // =========================================================================
    @Transactional
    public void softDelete(UUID reportId, UUID userId) {
        ExpenseReport report = reportRepo.findById(reportId);
        if (report == null) throw new RuntimeException("Report not found");
        if (!report.createdBy.equals(userId)) throw new SecurityException("Only owner can delete");
        if (!"DRAFT".equals(report.status)) throw new IllegalStateException("Only DRAFT reports can be deleted");
        reportRepo.softDelete(report, userId);

        outboxRepo.publish("ExpenseReport", report.id, "ExpenseDeleted",
                Map.of("id", report.id.toString(), "deletedBy", userId.toString()));

        LOG.infof("Report %s soft-deleted by %s", reportId, userId);
    }

    // =========================================================================
    // Helpers
    // =========================================================================
    private void recalculateTotals(ExpenseReport report) {
        report.totalBaseAmount = report.lineItems.stream()
                .map(i -> i.baseCurrencyAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(4, RoundingMode.HALF_EVEN);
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
