package com.kczta.expense.api;

import com.kczta.expense.api.dto.*;
import com.kczta.expense.domain.*;
import com.kczta.expense.infrastructure.*;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;
import java.util.*;

@Path("/api/v1/admin")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AdminResource {

    @Inject CurrencyRepository currencyRepo;
    @Inject ExpenseCategoryRepository categoryRepo;
    @Inject AclRepository aclRepo;
    @Inject OutboxEventRepository outboxRepo;

    // =========================================================================
    // Categories
    // =========================================================================
    @GET
    @Path("/categories")
    public Response listCategories() {
        return Response.ok(new SuccessEnvelope<>(categoryRepo.listAll(), null)).build();
    }

    @POST
    @Path("/categories")
    @Transactional
    public Response createCategory(ExpenseCategory category) {
        categoryRepo.persist(category);
        return Response.status(Response.Status.CREATED)
                .entity(new SuccessEnvelope<>(category, null)).build();
    }

    // =========================================================================
    // Currencies
    // =========================================================================
    @GET
    @Path("/currencies")
    public Response listCurrencies() {
        return Response.ok(new SuccessEnvelope<>(currencyRepo.listAll(), null)).build();
    }

    // =========================================================================
    // Permissions (ACLs) — with Kafka sync per ARCHITECTURE.md:61
    // =========================================================================
    @GET
    @Path("/permissions")
    public Response listPermissions() {
        return Response.ok(new SuccessEnvelope<>(aclRepo.listAll(), null)).build();
    }

    @POST
    @Path("/permissions")
    @Transactional
    public Response createPermission(Acl acl) {
        aclRepo.persist(acl);
        // Publish ACL change to Kafka for cross-service synchronization
        outboxRepo.publish("Acl", acl.id, "AclCreated",
                Map.of("action", "CREATE", "resourceType", acl.resourceType,
                        "resourceId", acl.resourceId.toString(),
                        "grantedToUserId", acl.grantedToUserId != null ? acl.grantedToUserId.toString() : null,
                        "grantedToAttribute", acl.grantedToAttribute,
                        "permissionLevel", acl.permissionLevel));
        return Response.status(Response.Status.CREATED)
                .entity(new SuccessEnvelope<>(acl, null)).build();
    }

    @DELETE
    @Path("/permissions/{id}")
    @Transactional
    public Response deletePermission(@PathParam("id") UUID id) {
        Acl acl = aclRepo.findById(id);
        if (acl == null) return Response.status(404).build();
        outboxRepo.publish("Acl", acl.id, "AclDeleted",
                Map.of("action", "DELETE", "resourceType", acl.resourceType,
                        "resourceId", acl.resourceId.toString(),
                        "grantedToUserId", acl.grantedToUserId != null ? acl.grantedToUserId.toString() : null,
                        "grantedToAttribute", acl.grantedToAttribute,
                        "permissionLevel", acl.permissionLevel));
        aclRepo.delete(acl);
        return Response.noContent().build();
    }
}
