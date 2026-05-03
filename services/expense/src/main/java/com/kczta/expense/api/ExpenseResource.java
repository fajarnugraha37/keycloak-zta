package com.kczta.expense.api;

import com.kczta.expense.api.dto.*;
import com.kczta.expense.domain.*;
import com.kczta.expense.infrastructure.*;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;
import org.eclipse.microprofile.jwt.JsonWebToken;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Path("/api/v1/expenses")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ExpenseResource {

    @Inject ExpenseService expenseService;
    @Inject ExpenseReportRepository reportRepo;
    @Inject CurrencyRepository currencyRepo;
    @Inject ExpenseCategoryRepository categoryRepo;
    @Inject MinioFileService fileService;
    @Inject SecurityIdentity identity;
    @Inject JsonWebToken jwt;

    // =========================================================================
    // List — ZTA query-level ownership + ACL filtering
    // =========================================================================
    @GET
    public Response list(@QueryParam("page") @DefaultValue("1") int page,
                         @QueryParam("limit") @DefaultValue("20") int limit,
                         @QueryParam("status") String status) {
        var user = extractUser();
        var reports = reportRepo.findAllAccessibleByUser(user.userId, user.attributes, page, limit);
        var total = reportRepo.countAccessibleByUser(user.userId, user.attributes);
        var data = reports.stream().map(this::mapToResponse).toList();
        var meta = new PaginationMeta(page, limit, total, (int) Math.ceil((double) total / limit));
        return Response.ok(new SuccessEnvelope<>(data, meta)).build();
    }

    // =========================================================================
    // Create
    // =========================================================================
    @POST
    public Response create(@Valid CreateReportRequest request) {
        var user = extractUser();
        var report = expenseService.createDraft(
                request.title(), request.baseCurrencyId(), user.userId, currencyRepo);

        if (request.lineItems() != null) {
            for (var li : request.lineItems()) {
                expenseService.addLineItem(report.id, li.categoryId(),
                        LocalDate.parse(li.transactionDate()),
                        new BigDecimal(li.originalAmount()), li.originalCurrencyId(),
                        li.exchangeRate() != null ? new BigDecimal(li.exchangeRate()) : null,
                        li.description(), user.userId, currencyRepo, categoryRepo);
            }
        }

        var refreshed = reportRepo.findById(report.id);
        return Response.status(Response.Status.CREATED)
                .entity(new SuccessEnvelope<>(mapToResponse(refreshed), null)).build();
    }

    // =========================================================================
    // Get Detail — ZTA ACL check at query level
    // =========================================================================
    @GET
    @Path("/{id}")
    public Response get(@PathParam("id") UUID id) {
        var user = extractUser();
        var report = reportRepo.findByIdIfAccessible(id, user.userId, user.attributes);
        if (report == null) return Response.status(404).build();
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report), null)).build();
    }

    // =========================================================================
    // Add Line Item
    // =========================================================================
    @POST
    @Path("/{id}/line-items")
    public Response addLineItem(@PathParam("id") UUID reportId, @Valid CreateLineItemRequest req) {
        var user = extractUser();
        var item = expenseService.addLineItem(reportId, req.categoryId(),
                LocalDate.parse(req.transactionDate()),
                new BigDecimal(req.originalAmount()), req.originalCurrencyId(),
                req.exchangeRate() != null ? new BigDecimal(req.exchangeRate()) : null,
                req.description(), user.userId, currencyRepo, categoryRepo);
        return Response.status(Response.Status.CREATED)
                .entity(new SuccessEnvelope<>(mapLineItem(item), null)).build();
    }

    // =========================================================================
    // Submit
    // =========================================================================
    @POST
    @Path("/{id}/submit")
    public Response submit(@PathParam("id") UUID id) {
        var user = extractUser();
        var report = expenseService.submit(id, user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report), null)).build();
    }

    // =========================================================================
    // Approve / Reject
    // =========================================================================
    @POST
    @Path("/{id}/approve")
    public Response approve(@PathParam("id") UUID id, @Valid ApproveRejectRequest req) {
        var user = extractUser();
        var actions = req.lineItemActions().stream()
                .map(a -> new ExpenseService.ApproveRejectAction(a.lineItemId(), a.action(), a.rejectReason()))
                .toList();
        var report = expenseService.approveReject(id, actions, req.generalComment(), user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report), null)).build();
    }

    // =========================================================================
    // Clarify
    // =========================================================================
    @POST
    @Path("/{id}/clarify")
    public Response clarify(@PathParam("id") UUID id, @Valid ClarificationRequest req) {
        var user = extractUser();
        var report = expenseService.requestClarification(id, req.clarificationNote(), user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report), null)).build();
    }

    // =========================================================================
    // Payout
    // =========================================================================
    @POST
    @Path("/{id}/payout")
    public Response payout(@PathParam("id") UUID id) {
        var user = extractUser();
        var report = expenseService.triggerPayout(id, user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report), null)).build();
    }

    // =========================================================================
    // Delete (Soft)
    // =========================================================================
    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") UUID id) {
        var user = extractUser();
        expenseService.softDelete(id, user.userId);
        return Response.noContent().build();
    }

    // =========================================================================
    // History
    // =========================================================================
    @GET
    @Path("/history")
    public Response history(@QueryParam("page") @DefaultValue("1") int page,
                            @QueryParam("limit") @DefaultValue("20") int limit) {
        var user = extractUser();
        var reports = reportRepo.findHistoryByUser(user.userId, user.attributes, page, limit);
        var data = reports.stream().map(this::mapToResponse).toList();
        return Response.ok(new SuccessEnvelope<>(data, null)).build();
    }

    // =========================================================================
    // Workflow History
    // =========================================================================
    @GET
    @Path("/{id}/workflow-history")
    public Response workflowHistory(@PathParam("id") UUID id) {
        var user = extractUser();
        var report = reportRepo.findByIdIfAccessible(id, user.userId, user.attributes);
        if (report == null) return Response.status(404).build();
        var data = report.workflowHistory.stream()
                .map(h -> new WorkflowHistoryResponse(
                        h.id, h.expenseLineItem != null ? h.expenseLineItem.id : null,
                        h.fromStatus, h.toStatus, h.actorId, null,
                        h.actionTimestamp, h.commentNote, h.attachmentUrlKey))
                .toList();
        return Response.ok(new SuccessEnvelope<>(data, null)).build();
    }

    // =========================================================================
    // Metrics
    // =========================================================================
    @GET
    @Path("/metrics")
    public Response metrics() {
        var user = extractUser();
        var reports = reportRepo.findAllAccessibleByUser(user.userId, user.attributes, 0, 1000);
        var summary = Map.of(
                "total", reports.size(),
                "draft", reports.stream().filter(r -> "DRAFT".equals(r.status)).count(),
                "submitted", reports.stream().filter(r -> "SUBMITTED".equals(r.status)).count(),
                "approved", reports.stream().filter(r -> "APPROVED".equals(r.status) || "PARTIALLY_APPROVED".equals(r.status)).count(),
                "paid", reports.stream().filter(r -> "PAID".equals(r.status)).count()
        );
        return Response.ok(new SuccessEnvelope<>(summary, null)).build();
    }

    // =========================================================================
    // Receipts
    // =========================================================================
    @GET
    @Path("/{id}/receipt")
    public Response downloadReceipt(@PathParam("id") UUID id) {
        var user = extractUser();
        var report = reportRepo.findByIdIfAccessible(id, user.userId, user.attributes);
        if (report == null) return Response.status(404).build();
        var item = report.lineItems.stream()
                .filter(i -> i.receiptUrlKey != null && !i.receiptUrlKey.isEmpty())
                .findFirst().orElse(null);
        if (item == null) return Response.status(404).build();
        var presignedUrl = fileService.generatePresignedDownloadUrl(item.receiptUrlKey);
        return Response.status(Response.Status.FOUND).header("Location", presignedUrl).build();
    }

    @DELETE
    @Path("/{id}/receipt")
    public Response deleteReceipt(@PathParam("id") UUID id) {
        var user = extractUser();
        var report = reportRepo.findByIdIfAccessible(id, user.userId, user.attributes);
        if (report == null) return Response.status(404).build();
        if (!"DRAFT".equals(report.status) && !"CLARIFICATION_REQUESTED".equals(report.status))
            throw new IllegalStateException("Can only delete receipts from DRAFT or CLARIFICATION_REQUESTED reports");
        for (var item : report.lineItems) {
            if (item.receiptUrlKey != null) {
                fileService.delete(item.receiptUrlKey);
                item.receiptUrlKey = null;
            }
        }
        reportRepo.persist(report);
        return Response.noContent().build();
    }

    // =========================================================================
    // Mappers
    // =========================================================================
    private ExpenseReportResponse mapToResponse(ExpenseReport r) {
        return new ExpenseReportResponse(
                r.id, r.title, r.status, r.totalBaseAmount, r.approvedBaseAmount,
                r.baseCurrency != null ? r.baseCurrency.id : null,
                r.baseCurrency != null ? r.baseCurrency.code : null,
                r.currentAssigneeId, r.currentAssigneeGroupId,
                r.submittedAt, r.approvedAt, null, null,
                r.lineItems.stream().map(this::mapLineItem).toList(),
                r.workflowHistory.stream().map(h -> new WorkflowHistoryResponse(
                        h.id, h.expenseLineItem != null ? h.expenseLineItem.id : null,
                        h.fromStatus, h.toStatus, h.actorId, null,
                        h.actionTimestamp, h.commentNote, h.attachmentUrlKey)).toList()
        );
    }

    private LineItemResponse mapLineItem(ExpenseLineItem i) {
        return new LineItemResponse(
                i.id, i.status,
                i.expenseCategory != null ? i.expenseCategory.id : null,
                i.expenseCategory != null ? i.expenseCategory.name : null,
                i.transactionDate != null ? i.transactionDate.toString() : null,
                i.description, i.originalAmount,
                i.originalCurrency != null ? i.originalCurrency.id : null,
                i.originalCurrency != null ? i.originalCurrency.code : null,
                i.exchangeRate, i.baseCurrencyAmount,
                i.receiptUrlKey, i.isPolicyViolation, i.violationReason
        );
    }

    private record UserContext(UUID userId, List<String> attributes) {}

    private UserContext extractUser() {
        var userId = UUID.fromString(identity.getPrincipal().getName());
        var attributes = new ArrayList<String>();
        // Build ABAC attributes from JWT claims
        if (jwt.containsClaim("department_id")) {
            attributes.add("department_" + jwt.getClaim("department_id"));
        }
        attributes.addAll(identity.getRoles().stream()
                .map(r -> "role_" + r.toUpperCase())
                .toList());
        return new UserContext(userId, attributes);
    }
}
