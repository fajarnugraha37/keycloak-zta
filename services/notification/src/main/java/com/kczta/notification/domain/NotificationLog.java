package com.kczta.notification.domain;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "notification_log")
public class NotificationLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    public UUID id;

    @Column(name = "template_code", nullable = false, length = 50)
    public String templateCode;

    @Column(name = "recipient_email", nullable = false, length = 255)
    public String recipientEmail;

    @Column(name = "recipient_user_id")
    public UUID recipientUserId;

    @Column(nullable = false, length = 10)
    public String status = "SENT";

    @Column(name = "error_reason", columnDefinition = "TEXT")
    public String errorReason;

    @Column(name = "sent_at", nullable = false)
    public OffsetDateTime sentAt = OffsetDateTime.now();
}
