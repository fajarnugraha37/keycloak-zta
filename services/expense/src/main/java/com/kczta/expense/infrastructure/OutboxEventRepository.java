package com.kczta.expense.infrastructure;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kczta.expense.domain.OutboxEvent;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.util.UUID;

@ApplicationScoped
public class OutboxEventRepository implements PanacheRepositoryBase<OutboxEvent, UUID> {

    @Inject ObjectMapper objectMapper;

    public void publish(String aggregateType, UUID aggregateId, String eventType, Object payload) {
        try {
            OutboxEvent event = new OutboxEvent();
            event.aggregateType = aggregateType;
            event.aggregateId = aggregateId;
            event.eventType = eventType;
            event.payload = objectMapper.writeValueAsString(payload);
            persist(event);
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize outbox event payload", e);
        }
    }
}
