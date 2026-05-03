#!/bin/sh
# =============================================================================
# Step CA Certificate Initialization — mTLS/TLS certs for all services
# =============================================================================
set -e

STEP_CA_URL="https://step-ca:9000"
STEP_CA_DIR="/home/step"
CERTS_OUT="/certs"
PASSWORD_FILE="$STEP_CA_DIR/secrets/password"
ROOT_CRT="$STEP_CA_DIR/certs/root_ca.crt"

echo "==> Waiting for Step CA to be healthy..."
until step ca health \
  --ca-url "$STEP_CA_URL" \
  --root "$ROOT_CRT" 2>/dev/null; do
  echo "    waiting..."
  sleep 2
done
echo "==> Step CA is ready."

# ---------------------------------------------------------------------------
# Issue certificates (pass --root and --ca-url explicitly, no bootstrap needed)
# ---------------------------------------------------------------------------
issue_cert() {
  local name="$1"
  local san="$2"

  if [ -f "$CERTS_OUT/${name}.crt" ]; then
    echo "   [SKIP] Certificate for ${name} already exists"
    return
  fi

  echo "   Issuing certificate: ${name} (SAN: ${san})"
  step ca certificate \
    --provisioner admin \
    --provisioner-password-file "$PASSWORD_FILE" \
    --ca-url "$STEP_CA_URL" \
    --root "$ROOT_CRT" \
    --san "$san" \
    "$name" \
    "$CERTS_OUT/${name}.crt" \
    "$CERTS_OUT/${name}.key"

  chmod 644 "$CERTS_OUT/${name}.crt"
  chmod 644 "$CERTS_OUT/${name}.key"
  echo "   Certificate issued: ${name}"
}

# NGINX — TLS termination cert for *.kc-zta.local
issue_cert "nginx" "kc-zta.local,*.kc-zta.local,nginx,localhost,127.0.0.1"

# NGINX client cert — for mTLS from NGINX to Kong
issue_cert "nginx-client" "nginx-client"

# Kong — server cert for TLS
issue_cert "kong" "kong,kong.zta_internal,kong.zta_dmz,localhost"

# Kong client cert — for mTLS from Kong to upstream services (future)
issue_cert "kong-client" "kong-client"

# Expense Service — server cert for mTLS from Kong
issue_cert "expense-service" "expense-service,expense-service.zta_internal,localhost"

# Copy CA root cert to output for trust stores
cp "$ROOT_CRT" "$CERTS_OUT/root_ca.crt"
chmod 644 "$CERTS_OUT/root_ca.crt"

echo "==> All certificates issued."
ls -la "$CERTS_OUT"/

# Copy to host-accessible directory for browser trust store import
echo "==> Copying certs to host-accessible directory (/certs-local)..."
cp -r "$CERTS_OUT"/* /certs-local/
echo "   Root CA: infrastructure/pki/certs/root_ca.crt"
echo "   Import this file into your browser/OS trust store."
ls -la /certs-local/
