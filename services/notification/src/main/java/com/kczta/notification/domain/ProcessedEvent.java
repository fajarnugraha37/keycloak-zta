package com.kczta.notification.domain;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "processed_events")
public class ProcessedEvent {

    @Id
    @Column(name = "event_id")
    public UUID eventId;

    @Column(name = "topic_name", nullable = false, length = 200)
    public String topicName;

    @Column(name = "processed_at", nullable = false)
    public OffsetDateTime processedAt = OffsetDateTime.now();
}
