package com.kczta.notification.infrastructure;

import com.kczta.notification.domain.*;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.UUID;

@ApplicationScoped
public class ProcessedEventRepository implements PanacheRepositoryBase<ProcessedEvent, UUID> {
    public boolean isAlreadyProcessed(UUID eventId) { return count("eventId = ?1", eventId) > 0; }
    public void markProcessed(UUID eventId, String topicName) {
        var pe = new ProcessedEvent();
        pe.eventId = eventId;
        pe.topicName = topicName;
        persist(pe);
    }
}
