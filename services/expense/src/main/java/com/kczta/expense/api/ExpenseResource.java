package com.kczta.expense.api;

import com.kczta.expense.api.dto.*;
import com.kczta.expense.domain.*;
import com.kczta.expense.infrastructure.ExpenseReportRepository;
import com.kczta.expense.infrastructure.MinioFileService;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;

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
    @Inject MinioFileService fileService;
    @Inject SecurityIdentity identity;

    // =========================================================================
    // List
    // =========================================================================
    @GET
    public Response list(@QueryParam("page") @DefaultValue("1") int page,
                         @QueryParam("limit") @DefaultValue("20") int limit,
                         @QueryParam("status") String status,
                         @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var reports = reportRepo.findByOwner(user.userId, page, limit);
        var total = reportRepo.countByOwner(user.userId);

        var data = reports.stream().map(r -> mapToResponse(r, user.userId)).toList();
        var meta = new PaginationMeta(page, limit, total, (int) Math.ceil((double) total / limit));
        return Response.ok(new SuccessEnvelope<>(data, meta)).build();
    }

    // =========================================================================
    // Create
    // =========================================================================
    @POST
    public Response create(@Valid CreateReportRequest request,
                           @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = expenseService.createDraft(request.title(), request.baseCurrencyId(), user.userId);

        if (request.lineItems() != null) {
            for (var li : request.lineItems()) {
                expenseService.addLineItem(report.id, li.categoryId(),
                        LocalDate.parse(li.transactionDate()),
                        new BigDecimal(li.originalAmount()), li.originalCurrencyId(),
                        li.exchangeRate() != null ? new BigDecimal(li.exchangeRate()) : null,
                        li.description(), user.userId);
            }
        }

        var refreshed = reportRepo.findByIdWithLineItems(report.id);
        return Response.status(Response.Status.CREATED)
                .entity(new SuccessEnvelope<>(mapToResponse(refreshed, user.userId), null)).build();
    }

    // =========================================================================
    // Get Detail
    // =========================================================================
    @GET
    @Path("/{id}")
    public Response get(@PathParam("id") UUID id,
                        @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = reportRepo.findByIdWithLineItems(id);
        if (report == null) return Response.status(404).build();
        expenseService.requireOwnerOrAcl(report, user.userId, user.roles);

        return Response.ok(new SuccessEnvelope<>(mapToResponse(report, user.userId), null)).build();
    }

    // =========================================================================
    // Add Line Item
    // =========================================================================
    @POST
    @Path("/{id}/line-items")
    public Response addLineItem(@PathParam("id") UUID reportId,
                                @Valid CreateLineItemRequest req,
                                @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var item = expenseService.addLineItem(reportId, req.categoryId(),
                LocalDate.parse(req.transactionDate()),
                new BigDecimal(req.originalAmount()), req.originalCurrencyId(),
                req.exchangeRate() != null ? new BigDecimal(req.exchangeRate()) : null,
                req.description(), user.userId);
        return Response.status(Response.Status.CREATED)
                .entity(new SuccessEnvelope<>(mapLineItem(item), null)).build();
    }

    // =========================================================================
    // Submit
    // =========================================================================
    @POST
    @Path("/{id}/submit")
    public Response submit(@PathParam("id") UUID id,
                           @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = expenseService.submit(id, user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report, user.userId), null)).build();
    }

    // =========================================================================
    // Approve / Reject
    // =========================================================================
    @POST
    @Path("/{id}/approve")
    public Response approve(@PathParam("id") UUID id,
                            @Valid ApproveRejectRequest req,
                            @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var actions = req.lineItemActions().stream()
                .map(a -> new ExpenseService.ApproveRejectAction(a.lineItemId(), a.action(), a.rejectReason()))
                .toList();
        var report = expenseService.approveReject(id, actions, req.generalComment(), user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report, user.userId), null)).build();
    }

    // =========================================================================
    // Clarify
    // =========================================================================
    @POST
    @Path("/{id}/clarify")
    public Response clarify(@PathParam("id") UUID id,
                            @Valid ClarificationRequest req,
                            @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = expenseService.requestClarification(id, req.clarificationNote(), user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report, user.userId), null)).build();
    }

    // =========================================================================
    // Payout
    // =========================================================================
    @POST
    @Path("/{id}/payout")
    public Response payout(@PathParam("id") UUID id,
                           @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = expenseService.triggerPayout(id, user.userId);
        return Response.ok(new SuccessEnvelope<>(mapToResponse(report, user.userId), null)).build();
    }

    // =========================================================================
    // Delete (Soft)
    // =========================================================================
    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") UUID id,
                           @Context jakarta.ws.rs.core.SecurityContext securityContext) {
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
                            @QueryParam("limit") @DefaultValue("20") int limit,
                            @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var reports = reportRepo.findByOwner(user.userId, page, limit);
        var total = reportRepo.countByOwner(user.userId);
        var data = reports.stream().map(r -> mapToResponse(r, user.userId)).toList();
        var meta = new PaginationMeta(page, limit, total, (int) Math.ceil((double) total / limit));
        return Response.ok(new SuccessEnvelope<>(data, meta)).build();
    }

    // =========================================================================
    // Workflow History
    // =========================================================================
    @GET
    @Path("/{id}/workflow-history")
    public Response workflowHistory(@PathParam("id") UUID id,
                                    @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = reportRepo.findByIdWithLineItems(id);
        if (report == null) return Response.status(404).build();
        expenseService.requireOwnerOrAcl(report, user.userId, user.roles);

        var data = report.workflowHistory.stream()
                .map(h -> new WorkflowHistoryResponse(
                        h.id, h.expenseLineItem != null ? h.expenseLineItem.id : null,
                        h.fromStatus, h.toStatus, h.actorId, null,
                        h.actionTimestamp, h.commentNote, h.attachmentUrlKey))
                .toList();
        return Response.ok(new SuccessEnvelope<>(data, null)).build();
    }

    // =========================================================================
    // Metrics / Dashboard
    // =========================================================================
    @GET
    @Path("/metrics")
    public Response metrics(@Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var reports = reportRepo.findByOwner(user.userId, 0, 1000);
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
    // Mappers
    // =========================================================================
    private ExpenseReportResponse mapToResponse(ExpenseReport r, UUID currentUserId) {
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

    // =========================================================================
    // Receipts — Secure File Management
    // =========================================================================

    @POST
    @Path("/{id}/receipt")
    @Consumes(jakarta.ws.rs.core.MediaType.MULTIPART_FORM_DATA)
    public Response uploadReceipt(@PathParam("id") UUID id,
                                  @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = reportRepo.findByIdWithLineItems(id);
        if (report == null) return Response.status(404).build();
        expenseService.requireOwnerOrAcl(report, user.userId, user.roles);
        if (!"DRAFT".equals(report.status) && !"CLARIFICATION_REQUESTED".equals(report.status)) {
            throw new IllegalStateException("Can only upload receipts to DRAFT or CLARIFICATION_REQUESTED reports");
        }

        // Proxy-stream upload — never load entire file into memory
        try {
            var body = ((jakarta.ws.rs.core.HttpHeaders) securityContext).getHeaderString("Content-Type");
            // In a real implementation, use JAX-RS multipart handling
            return Response.status(501).entity(new com.kczta.expense.api.error.ProblemDetail(
                    "https://docs.kc-zta.local/errors/not-implemented",
                    "Not Implemented",
                    501,
                    "File upload requires proper multipart streaming — use @FormDataParam",
                    null, null, null)).build();
        } catch (Exception e) {
            throw new RuntimeException("File upload failed", e);
        }
    }

    @GET
    @Path("/{id}/receipt")
    public Response downloadReceipt(@PathParam("id") UUID id,
                                    @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = reportRepo.findByIdWithLineItems(id);
        if (report == null) return Response.status(404).build();
        expenseService.requireOwnerOrAcl(report, user.userId, user.roles);

        // Find first line item with a receipt
        var item = report.lineItems.stream()
                .filter(i -> i.receiptUrlKey != null && !i.receiptUrlKey.isEmpty())
                .findFirst()
                .orElse(null);

        if (item == null) {
            return Response.status(404).build();
        }

        var presignedUrl = fileService.generatePresignedDownloadUrl(item.receiptUrlKey);
        return Response.status(Response.Status.FOUND)
                .header("Location", presignedUrl)
                .build();
    }

    @DELETE
    @Path("/{id}/receipt")
    public Response deleteReceipt(@PathParam("id") UUID id,
                                  @Context jakarta.ws.rs.core.SecurityContext securityContext) {
        var user = extractUser();
        var report = reportRepo.findByIdWithLineItems(id);
        if (report == null) return Response.status(404).build();
        expenseService.requireOwnerOrAcl(report, user.userId, user.roles);
        if (!"DRAFT".equals(report.status) && !"CLARIFICATION_REQUESTED".equals(report.status)) {
            throw new IllegalStateException("Can only delete receipts from DRAFT or CLARIFICATION_REQUESTED reports");
        }

        for (var item : report.lineItems) {
            if (item.receiptUrlKey != null) {
                fileService.delete(item.receiptUrlKey);
                item.receiptUrlKey = null;
            }
        }
        reportRepo.persist(report);
        return Response.noContent().build();
    }

    private static record UserContext(UUID userId, List<String> roles) {}

    private UserContext extractUser() {
        var principal = identity.getPrincipal();
        var userId = UUID.fromString(principal.getName());
        var roles = identity.getRoles().stream().map(String::toUpperCase).collect(Collectors.toList());
        return new UserContext(userId, roles);
    }
}
