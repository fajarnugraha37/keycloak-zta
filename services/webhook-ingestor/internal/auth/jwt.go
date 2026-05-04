package auth

import (
	"context"
	"log/slog"
	"net/http"
	"strings"

	"github.com/MicahParks/keyfunc/v3"
	"github.com/golang-jwt/jwt/v5"
	"github.com/kc-zta/webhook-ingestor/internal/shared"
)

type Middleware struct {
	jwks keyfunc.Keyfunc
}

func NewMiddleware(jwksURL string) (*Middleware, error) {
	k, err := keyfunc.NewDefault([]string{jwksURL})
	if err != nil {
		return nil, err
	}
	return &Middleware{jwks: k}, nil
}

func (m *Middleware) RequireRole(role string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			authHeader := r.Header.Get("Authorization")
			if !strings.HasPrefix(authHeader, "Bearer ") {
				shared.WriteError(w, r, 401, "Unauthorized", "Missing or invalid Authorization header")
				return
			}
			tokenStr := strings.TrimPrefix(authHeader, "Bearer ")

			token, err := jwt.Parse(tokenStr, m.jwks.Keyfunc)
			if err != nil || !token.Valid {
				slog.Warn("invalid jwt", "error", err)
				shared.WriteError(w, r, 401, "Unauthorized", "Invalid token")
				return
			}

			claims, ok := token.Claims.(jwt.MapClaims)
			if !ok {
				shared.WriteError(w, r, 401, "Unauthorized", "Invalid token claims")
				return
			}

			realmAccess, ok := claims["realm_access"].(map[string]interface{})
			if !ok {
				shared.WriteError(w, r, 403, "Forbidden", "Missing realm_access")
				return
			}

			roles, ok := realmAccess["roles"].([]interface{})
			if !ok {
				shared.WriteError(w, r, 403, "Forbidden", "Missing roles")
				return
			}

			hasRole := false
			for _, rl := range roles {
				if rStr, ok := rl.(string); ok && rStr == role {
					hasRole = true
					break
				}
			}

			if !hasRole {
				shared.WriteError(w, r, 403, "Forbidden", "Insufficient privileges")
				return
			}

			ctx := context.WithValue(r.Context(), "claims", claims)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}