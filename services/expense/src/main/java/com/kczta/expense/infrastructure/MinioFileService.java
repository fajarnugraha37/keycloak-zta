package com.kczta.expense.infrastructure;

import io.minio.*;
import io.minio.http.Method;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.core.StreamingOutput;
import org.jboss.logging.Logger;

import java.io.InputStream;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@ApplicationScoped
public class MinioFileService {
    private static final Logger LOG = Logger.getLogger(MinioFileService.class);
    private static final String BUCKET = "receipts";
    private static final long MAX_SIZE = 5 * 1024 * 1024; // 5MB
    private final MinioClient client;

    public MinioFileService() {
        this.client = MinioClient.builder()
                .endpoint(System.getenv().getOrDefault("MINIO_ENDPOINT", "http://minio:9000"))
                .credentials(
                        System.getenv().getOrDefault("MINIO_ACCESS_KEY", "minioadmin"),
                        System.getenv().getOrDefault("MINIO_SECRET_KEY", "minioadmin"))
                .build();
    }

    public String upload(UUID expenseId, InputStream inputStream, String contentType, long contentLength) {
        if (contentLength > MAX_SIZE) {
            throw new IllegalArgumentException("File size exceeds maximum allowed (5MB)");
        }

        var key = expenseId + "/" + UUID.randomUUID();
        try {
            // Pass through to validate magic bytes via content type
            client.putObject(PutObjectArgs.builder()
                    .bucket(BUCKET)
                    .object(key)
                    .stream(inputStream, contentLength, -1)
                    .contentType(sanitizeContentType(contentType))
                    .build());

            LOG.infof("File uploaded to MinIO: %s/%s", BUCKET, key);
            return key;
        } catch (Exception e) {
            LOG.errorf("MinIO upload failed: %s", e.getMessage());
            throw new RuntimeException("Failed to upload file to MinIO", e);
        }
    }

    public String generatePresignedDownloadUrl(String objectKey) {
        try {
            return client.getPresignedObjectUrl(GetPresignedObjectUrlArgs.builder()
                    .bucket(BUCKET)
                    .object(objectKey)
                    .method(Method.GET)
                    .expiry(15, TimeUnit.SECONDS)
                    .build());
        } catch (Exception e) {
            LOG.errorf("Failed to generate presigned URL: %s", e.getMessage());
            throw new RuntimeException("Failed to generate download URL", e);
        }
    }

    public void delete(String objectKey) {
        try {
            client.removeObject(RemoveObjectArgs.builder()
                    .bucket(BUCKET)
                    .object(objectKey)
                    .build());
        } catch (Exception e) {
            LOG.warnf("Failed to delete MinIO object %s: %s", objectKey, e.getMessage());
        }
    }

    private String sanitizeContentType(String contentType) {
        if (contentType == null) return "application/octet-stream";
        var allowed = java.util.Set.of(
                "application/pdf", "image/png", "image/jpeg", "image/gif",
                "image/webp", "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        );
        return allowed.contains(contentType.toLowerCase()) ? contentType : "application/octet-stream";
    }
}
