package com.kczta.notification.api;

import com.kczta.notification.domain.EmailService;
import com.kczta.notification.domain.NotificationTemplate;
import com.kczta.notification.infrastructure.*;
import io.quarkus.security.Authenticated;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;
import org.eclipse.microprofile.jwt.JsonWebToken;

import java.util.*;

@Path("/api/v1/admin/notifications")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Authenticated
@RolesAllowed({"SYSTEM_ADMIN", "FINANCE_ADMIN"})
public class NotificationAdminResource {

    @Inject NotificationTemplateRepository templateRepo;
    @Inject NotificationLogRepository logRepo;
    @Inject SecurityIdentity identity;
    @Inject EmailService emailService;

    // =========================================================================
    // Templates
    // =========================================================================
    @GET
    @Path("/templates")
    public Response listTemplates() {
        return Response.ok(new SuccessEnvelope<>(templateRepo.listAll(), null)).build();
    }

    @PUT
    @Path("/templates/{code}")
    @Transactional
    public Response updateTemplate(@PathParam("code") String code, NotificationTemplate updated) {
        var existing = templateRepo.findById(code);
        if (existing == null) return Response.status(404).build();
        existing.subjectTemplate = updated.subjectTemplate;
        existing.bodyHtmlTemplate = updated.bodyHtmlTemplate;
        existing.isActive = updated.isActive;
        templateRepo.persist(existing);
        emailService.clearCache(code);
        return Response.ok(new SuccessEnvelope<>(existing, null)).build();
    }

    // =========================================================================
    // Logs
    // =========================================================================
    @GET
    @Path("/logs")
    public Response listLogs(@QueryParam("page") @DefaultValue("1") int page,
                             @QueryParam("limit") @DefaultValue("20") int limit) {
        var items = logRepo.findRecent(page, limit);
        var total = logRepo.countAll();
        var meta = new PaginationMeta(page, limit, total, (int) Math.ceil((double) total / limit));
        return Response.ok(new SuccessEnvelope<>(items, meta)).build();
    }

    public record SuccessEnvelope<T>(T data, Object meta) {}
    public record PaginationMeta(int page, int limit, long totalItems, int totalPages) {}
}
