package com.kczta.expense.api;

import com.kczta.expense.api.dto.*;
import com.kczta.expense.domain.*;
import com.kczta.expense.infrastructure.*;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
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

    // =========================================================================
    // Categories
    // =========================================================================
    @GET
    @Path("/categories")
    public Response listCategories() {
        var items = categoryRepo.listAll();
        return Response.ok(new SuccessEnvelope<>(items, null)).build();
    }

    @POST
    @Path("/categories")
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
        var items = currencyRepo.listAll();
        return Response.ok(new SuccessEnvelope<>(items, null)).build();
    }

    // =========================================================================
    // Permissions (ACLs)
    // =========================================================================
    @GET
    @Path("/permissions")
    public Response listPermissions() {
        var items = aclRepo.listAll();
        return Response.ok(new SuccessEnvelope<>(items, null)).build();
    }
}
