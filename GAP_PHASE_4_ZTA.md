# ZTA mTLS Gap Audit — Service-to-Service Communication

## Scope
Full audit of every communication path in the platform against ZTA mandate: "No Implicit Trust — Services communicate via mTLS" (GEMINI.md:22, ARCHITECTURE.md:10, INFRASTRUCTURE.md:45-50).

---

## Edge Layer (NGINX Proxy)

| From | To | Current | Target | Certs Needed |
|------|----|---------|--------|-------------|
| Browser | NGINX | HTTPS 443 ✅ | HTTPS 443 | nginx.crt (done) |
| NGINX | BFF (`/auth/*`, `/bff/*`) | HTTP :3001 ❌ | HTTPS :3443 + mTLS | bff.crt, bff.key |
| NGINX | Webhook Ingestor (`/webhooks/*`) | HTTP :8083 ❌ | HTTPS :8443 + mTLS | webhook-server.crt, webhook-server.key |
| NGINX | Kong (`/api/*`) | HTTPS 8443 + mTLS ✅ | HTTPS 8443 + mTLS | Done (nginx-client.crt, kong.crt) |
| NGINX | Keycloak | HTTP :8080 | HTTP :8080 ✅ | OIDC protocol, internal DMZ |
| NGINX | pgAdmin | HTTP :80 | HTTP :80 ✅ | Admin UI, internal |
| NGINX | MinIO Console | HTTP :9001 | HTTP :9001 ✅ | Admin UI, internal |
| NGINX | Kafka UI | HTTP :8080 | HTTP :8080 ✅ | Admin UI, internal |
| NGINX | Kong Admin | HTTP :8001 | HTTP :8001 ✅ | Admin UI, internal |
| NGINX | RedisInsight | HTTP :5540 | HTTP :5540 ✅ | Admin UI, internal |
| NGINX | Mailpit | HTTP :8025 | HTTP :8025 ✅ | Admin UI, internal |

---

## Gateway Layer (Kong → Upstream Services)

| From | To | Current | Target | Certs Needed |
|------|----|---------|--------|-------------|
| Kong | Expense Service | HTTPS 8443 + mTLS ✅ | HTTPS 8443 + mTLS | Done (kong-client.crt, expense-service.crt) |
| Kong | Notification Service | NOT CONFIGURED ❌ | Not routed via Kong | Notification is Kafka consumer only. If admin endpoints needed later, route via Kong. |

---

## Service-to-Service (Internal Network)

| From | To | Current | Target | Rationale |
|------|----|---------|--------|-----------|
| Expense | Notification | Async (Kafka) ✅ | Async (Kafka) ✅ | Event-driven, no direct HTTP |
| Expense | PostgreSQL | JDBC (password) ✅ | JDBC (password) ✅ | DB-native auth |
| Expense | Kafka | PLAINTEXT :9092 ❌ | SSL :9093 | Kafka broker SSL |
| Expense | MinIO | HTTP :9000 ❌ | HTTPS :9000 | MinIO TLS |
| Expense | Valkey | Plain :6379 ❌ | Plain :6379 ✅ | Internal cache, Valkey auth |
| Expense | Keycloak | HTTP :8080 | HTTP :8080 ✅ | OIDC discovery, internal |
| BFF | Keycloak | HTTP :8080 ✅ | HTTP :8080 ✅ | OIDC protocol flow |
| Debezium | PostgreSQL | JDBC ✅ | JDBC ✅ | CDC connection |

---

## GAP Summary

| # | Gap | Priority | Effort |
|---|-----|----------|--------|
| GAP-ZTA-1 | NGINX → BFF: no mTLS | **Critical** | Issue bff cert, configure BFF HTTPS, update NGINX |
| GAP-ZTA-2 | NGINX → Webhook Ingestor: no mTLS | **Critical** | Issue webhook cert, configure webhook HTTPS, update NGINX |
| GAP-ZTA-3 | Expense → Kafka: PLAINTEXT | Medium | Configure Kafka SSL listener |
| GAP-ZTA-4 | Expense → MinIO: HTTP | Medium | MinIO TLS config |
| GAP-ZTA-5 | Notification not in Kong | Low | Kafka consumer, no HTTP endpoint needed |

---

## Required Actions

### 1. New Certificates (update init-certs.sh)
```
issue_cert "bff" "bff,bff.zta_dmz,localhost"
issue_cert "webhook-server" "webhook-ingestor,webhook-ingestor.zta_dmz,localhost"
```

### 2. BFF: Add HTTPS + mTLS
- Listen on :3443 SSL
- Client cert verification via root_ca.crt
- Docker: mount pki-certs, expose 3443, add cert env vars
- NGINX: proxy_pass https://bff:3443 with client cert

### 3. Webhook Ingestor: Add HTTPS + mTLS
- Listen on :8443 SSL  
- Client cert verification via root_ca.crt
- Docker: mount pki-certs, expose 8443, add cert env vars
- NGINX: proxy_pass https://webhook-ingestor:8443 with client cert

### 4. Kafka SSL (Lower Priority)
- Configure KAFKA_LISTENER_SECURITY_PROTOCOL_MAP for SSL
- Issue kafka cert from Step CA
- Update expense-service Kafka bootstrap to kafka:9093 with SSL

### 5. MinIO HTTPS (Lower Priority)
- Configure MinIO server cert
- Update quarkus.s3.endpoint-override to https://minio:9000

---

*Audit performed: 2026-05-03 | Version 1.0*
