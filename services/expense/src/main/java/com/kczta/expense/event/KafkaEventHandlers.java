package com.kczta.expense.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kczta.expense.domain.*;
import com.kczta.expense.infrastructure.*;
import io.smallrye.reactive.messaging.annotations.Blocking;
import io.smallrye.reactive.messaging.kafka.api.IncomingKafkaRecordMetadata;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import org.eclipse.microprofile.reactive.messaging.*;
import org.jboss.logging.Logger;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletionStage;

@ApplicationScoped
public class KafkaEventHandlers {
    private static final Logger LOG = Logger.getLogger(KafkaEventHandlers.class);

    @Inject ProcessedEventRepository processedEventRepo;
    @Inject AclRepository aclRepo;
    @Inject ExpenseReportRepository reportRepo;
    @Inject OutboxEventRepository outboxRepo;
    @Inject ObjectMapper mapper;
    @Inject EntityManager em;

    // =========================================================================
    // User Profile Sync (CQRS materialized view)
    // Idempotent per ARCHITECTURE.md:76-77. DLQ per ARCHITECTURE.md:78.
    // =========================================================================
    @Incoming("user-events-in")
    @Blocking
    @Transactional
    public CompletionStage<Void> onUserEvent(Message<String> msg) {
        var meta = msg.getMetadata(IncomingKafkaRecordMetadata.class)
                .orElseThrow(() -> new RuntimeException("Missing Kafka metadata"));
        var id = UUID.fromString(String.valueOf(meta.getKey()));
        var topic = meta.getTopic();

        if (processedEventRepo.isAlreadyProcessed(id)) {
            LOG.debugf("Duplicate event %s — skipping", id);
            return msg.ack();
        }

        try {
            var payload = mapper.readValue(msg.getPayload(), Map.class);
            var eventType = (String) payload.get("eventType");

            if ("UserProfileUpdated".equals(eventType)) {
                em.createNativeQuery(
                        "INSERT INTO expense_schema.user_profiles_view (id, full_name, email, department_id, department_name, updated_at) " +
                        "VALUES (?1, ?2, ?3, ?4, ?5, now()) " +
                        "ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, " +
                        "department_id = EXCLUDED.department_id, department_name = EXCLUDED.department_name, updated_at = now()")
                        .setParameter(1, UUID.fromString((String) payload.get("userId")))
                        .setParameter(2, payload.getOrDefault("fullName", ""))
                        .setParameter(3, payload.getOrDefault("email", ""))
                        .setParameter(4, payload.get("departmentId") != null ?
                                UUID.fromString((String) payload.get("departmentId")) : null)
                        .setParameter(5, payload.getOrDefault("departmentName", ""))
                        .executeUpdate();
            }

            processedEventRepo.markProcessed(id, topic);
            LOG.debugf("Event %s (%s) processed", id, eventType);
            return msg.ack();
        } catch (Exception e) {
            LOG.errorf(e, "Failed to process event — routing to DLQ (ARCHITECTURE.md:78)");
            return msg.nack(e);
        }
    }

    // =========================================================================
    // Payout Result Events (from Webhook Ingestor via Outbox/CDC)
    // =========================================================================
    @Incoming("payout-events-in")
    @Blocking
    @Transactional
    public CompletionStage<Void> onPayoutEvent(Message<String> msg) {
        var meta = msg.getMetadata(IncomingKafkaRecordMetadata.class)
                .orElseThrow(() -> new RuntimeException("Missing Kafka metadata"));
        var id = UUID.fromString(String.valueOf(meta.getKey()));
        var topic = meta.getTopic();

        if (processedEventRepo.isAlreadyProcessed(id)) return msg.ack();

        try {
            var payload = mapper.readValue(msg.getPayload(), Map.class);
            var expenseId = UUID.fromString((String) payload.get("expenseId"));
            var status = (String) payload.get("status");

            var report = reportRepo.findById(expenseId);
            if (report != null) {
                report.status = "COMPLETED".equals(status) ? "PAID" : "PAYMENT_FAILED";
                reportRepo.persist(report);
            }

            processedEventRepo.markProcessed(id, topic);
            LOG.infof("Payout event processed: expense=%s status=%s", expenseId, status);
            return msg.ack();
        } catch (Exception e) {
            LOG.errorf(e, "Payout event failed — routing to DLQ");
            return msg.nack(e);
        }
    }

    // =========================================================================
    // ACL Sync Events (ARCHITECTURE.md:61)
    // =========================================================================
    @Incoming("acl-events-in")
    @Blocking
    @Transactional
    public CompletionStage<Void> onAclEvent(Message<String> msg) {
        var meta = msg.getMetadata(IncomingKafkaRecordMetadata.class)
                .orElseThrow(() -> new RuntimeException("Missing Kafka metadata"));
        var id = UUID.fromString(String.valueOf(meta.getKey()));
        var topic = meta.getTopic();

        if (processedEventRepo.isAlreadyProcessed(id)) return msg.ack();

        try {
            var payload = mapper.readValue(msg.getPayload(), Map.class);
            var action = (String) payload.get("action");

            if ("CREATE".equals(action)) {
                Acl acl = new Acl();
                acl.resourceType = (String) payload.get("resourceType");
                acl.resourceId = UUID.fromString((String) payload.get("resourceId"));
                acl.grantedToUserId = payload.get("grantedToUserId") != null ?
                        UUID.fromString((String) payload.get("grantedToUserId")) : null;
                acl.grantedToAttribute = (String) payload.get("grantedToAttribute");
                acl.permissionLevel = (String) payload.get("permissionLevel");
                aclRepo.persist(acl);
            } else if ("DELETE".equals(action)) {
                aclRepo.delete("resourceType = ?1 and resourceId = ?2 and permissionLevel = ?3",
                        payload.get("resourceType"), UUID.fromString((String) payload.get("resourceId")),
                        payload.get("permissionLevel"));
            }

            processedEventRepo.markProcessed(id, topic);
            LOG.infof("ACL event processed: %s on %s/%s", action, payload.get("resourceType"), payload.get("resourceId"));
            return msg.ack();
        } catch (Exception e) {
            LOG.errorf(e, "ACL event failed — routing to DLQ");
            return msg.nack(e);
        }
    }
}
