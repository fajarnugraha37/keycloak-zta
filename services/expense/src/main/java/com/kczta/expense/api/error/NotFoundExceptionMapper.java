package com.kczta.expense.api.error;

import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

@Provider
public class NotFoundExceptionMapper implements ExceptionMapper<NotFoundException> {
    @Override
    public Response toResponse(NotFoundException e) {
        return Response.status(404)
                .entity(new ProblemDetail(
                        "https://docs.kc-zta.local/errors/not-found",
                        "Resource Not Found",
                        404,
                        e.getMessage() != null ? e.getMessage() : "The requested resource was not found",
                        null, null, null))
                .build();
    }
}
