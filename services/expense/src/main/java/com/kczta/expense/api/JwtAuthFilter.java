package com.kczta.expense.api;

import io.quarkus.security.identity.SecurityIdentity;
import io.smallrye.jwt.auth.principal.JWTParser;
import io.smallrye.jwt.auth.principal.ParseException;
import jakarta.inject.Inject;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.ext.Provider;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.jboss.logging.Logger;

import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Provider
public class JwtAuthFilter implements ContainerRequestFilter {
    private static final Logger LOG = Logger.getLogger(JwtAuthFilter.class);

    @Inject
    SecurityIdentity identity;

    @Override
    public void filter(ContainerRequestContext ctx) {
        if (identity == null || identity.isAnonymous()) return;

        var token = identity.getPrincipal();
        if (!(token instanceof JsonWebToken jwt)) return;

        // SmallRye JWT has already validated the signature via JWKS.
        // Extract claims for downstream authorization.
        var userId = jwt.getSubject();
        var groups = jwt.getGroups();
        var roles = groups != null ? new ArrayList<>(groups) : new ArrayList<String>();

        LOG.debugf("JWT validated via JWKS: sub=%s, roles=%s", userId, roles);

        ctx.setSecurityContext(new ValidatedSecurityContext(
                UUID.fromString(userId),
                roles,
                ctx.getSecurityContext()));
    }

    private static class ValidatedSecurityContext implements SecurityContext {
        private final UUID userId;
        private final List<String> roles;
        private final SecurityContext delegate;

        ValidatedSecurityContext(UUID userId, List<String> roles, SecurityContext delegate) {
            this.userId = userId;
            this.roles = roles;
            this.delegate = delegate;
        }

        @Override
        public Principal getUserPrincipal() {
            return () -> userId.toString();
        }

        @Override
        public boolean isUserInRole(String role) {
            return roles.contains(role);
        }

        @Override
        public boolean isSecure() { return delegate.isSecure(); }

        @Override
        public String getAuthenticationScheme() { return "JWT_JWKS"; }
    }
}
