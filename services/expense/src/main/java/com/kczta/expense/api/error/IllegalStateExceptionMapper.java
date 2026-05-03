package com.kczta.expense.api.error;

import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import org.jboss.logging.Logger;

@Provider
public class IllegalStateExceptionMapper implements ExceptionMapper<IllegalStateException> {
    private static final Logger LOG = Logger.getLogger(IllegalStateExceptionMapper.class);

    @Override
    public Response toResponse(IllegalStateException e) {
        LOG.warnf("Business rule violation: %s", e.getMessage());
        return Response.status(Response.Status.CONFLICT)
                .entity(new ProblemDetail(
                        "https://docs.kc-zta.local/errors/business-rule-violation",
                        "Business Rule Violation",
                        409,
                        e.getMessage(),
                        null,
                        null,
                        null))
                .build();
    }
}
