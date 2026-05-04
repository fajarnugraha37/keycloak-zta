package com.kczta.notification.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kczta.notification.domain.EmailService;
import com.kczta.notification.infrastructure.ProcessedEventRepository;
import io.smallrye.reactive.messaging.annotations.Blocking;
import io.smallrye.reactive.messaging.kafka.api.IncomingKafkaRecordMetadata;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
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
    @Inject EmailService emailService;
    @Inject ObjectMapper mapper;

    @Incoming("expense-events-in")
    @Blocking
    @Transactional
    public CompletionStage<Void> onExpenseEvent(Message<String> msg) {
        var meta = msg.getMetadata(IncomingKafkaRecordMetadata.class)
                .orElseThrow(() -> new RuntimeException("Missing Kafka metadata"));
        var id = UUID.fromString(String.valueOf(meta.getKey()));
        var topic = meta.getTopic();

        if (processedEventRepo.isAlreadyProcessed(id)) return msg.ack();

        try {
            var payload = mapper.readValue(msg.getPayload(), Map.class);
            var eventType = (String) payload.get("eventType");
            var submitterEmail = (String) payload.getOrDefault("submitterEmail",
                    (String) payload.getOrDefault("email", "noreply@kc-zta.local"));
            var submitterId = payload.get("submittedBy") != null ?
                    UUID.fromString((String) payload.get("submittedBy")) : null;

            switch (eventType) {
                case "ExpenseSubmitted" ->
                    emailService.send("EXPENSE_SUBMITTED", submitterEmail, submitterId,
                            Map.of("reportId", payload.get("id"), "amount", payload.getOrDefault("amount", "0")));
                case "ExpenseAPPROVED", "ExpensePARTIALLY_APPROVED" ->
                    emailService.send("EXPENSE_APPROVED", submitterEmail, submitterId,
                            Map.of("reportId", payload.get("id"), "amount", payload.getOrDefault("amount", "0")));
                case "ExpenseREJECTED" ->
                    emailService.send("EXPENSE_REJECTED", submitterEmail, submitterId,
                            Map.of("reportId", payload.get("id")));
                case "ExpensePAID" ->
                    emailService.send("EXPENSE_PAID", submitterEmail, submitterId,
                            Map.of("reportId", payload.get("id"), "amount", payload.getOrDefault("amount", "0")));
                case "ClarificationRequested" ->
                    emailService.send("CLARIFICATION_REQUESTED", submitterEmail, submitterId,
                            Map.of("reportId", payload.get("id"), "note", payload.getOrDefault("note", "")));
            }

            processedEventRepo.markProcessed(id, topic);
            LOG.infof("Notification event %s processed", eventType);
            return msg.ack();
        } catch (Exception e) {
            LOG.errorf(e, "Notification event failed — routing to DLQ");
            return msg.nack(e);
        }
    }
}
