#!/bin/sh
# =============================================================================
# MinIO Bucket Initialization
# =============================================================================
set -e

echo "==> Configuring MinIO client..."
mc alias set local http://minio:9000 minioadmin minioadmin --api S3v4

echo "==> Creating receipts bucket..."
mc mb --ignore-existing local/receipts

echo "==> Setting receipts bucket to private (no public access)..."
mc anonymous set private local/receipts

echo "==> Verifying bucket..."
mc ls local/

echo "==> MinIO bucket initialization complete."
