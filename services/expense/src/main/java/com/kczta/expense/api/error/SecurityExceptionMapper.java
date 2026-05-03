package com.kczta.expense.api.error;

import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import org.jboss.logging.Logger;

@Provider
public class SecurityExceptionMapper implements ExceptionMapper<SecurityException> {
    private static final Logger LOG = Logger.getLogger(SecurityExceptionMapper.class);

    @Override
    public Response toResponse(SecurityException e) {
        LOG.warnf("Authorization failure: %s", e.getMessage());
        return Response.status(Response.Status.FORBIDDEN)
                .entity(new ProblemDetail(
                        "https://docs.kc-zta.local/errors/forbidden",
                        "Access Denied",
                        403,
                        e.getMessage() != null ? e.getMessage() : "You do not have permission to access this resource",
                        null, null, null))
                .build();
    }
}
