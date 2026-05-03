#!/bin/bash
# =============================================================================
# Kafka Topic Initialization — KRaft mode (no Zookeeper)
# =============================================================================
set -e

BOOTSTRAP_SERVER="kafka:9092"
REPLICATION_FACTOR=1
PARTITIONS=3

echo "==> Waiting for Kafka to be ready..."
until /opt/kafka/bin/kafka-broker-api-versions.sh --bootstrap-server "$BOOTSTRAP_SERVER" > /dev/null 2>&1; do
  sleep 2
done
echo "==> Kafka is ready. Creating topics..."

declare -A TOPICS=(
  # Domain events
  ["expense.events"]="Expense lifecycle events (created, submitted, approved, rejected)"
  ["payout.events"]="Payout lifecycle events (initiated, completed, failed)"
  ["acl.events"]="ACL synchronization events across services"
  ["user.events"]="User profile sync events from Keycloak (CQRS materialized views)"
  ["notification.events"]="Notification dispatch events"
  ["webhook.events"]="External webhook payload events from payment providers"

  # Dead Letter Queues
  ["expense.dlq"]="Expense event DLQ"
  ["payout.dlq"]="Payout event DLQ"
  ["acl.dlq"]="ACL event DLQ"
  ["notification.dlq"]="Notification event DLQ"
  ["webhook.dlq"]="Webhook event DLQ"

  # Debezium internal topics (auto-created if not present)
  ["connect-configs"]="Debezium Connect config storage"
  ["connect-offsets"]="Debezium Connect offset storage"
  ["connect-status"]="Debezium Connect status storage"
)

for TOPIC in "${!TOPICS[@]}"; do
  DESCRIPTION="${TOPICS[$TOPIC]}"
  echo "  Creating topic: $TOPIC — $DESCRIPTION"
  /opt/kafka/bin/kafka-topics.sh \
    --bootstrap-server "$BOOTSTRAP_SERVER" \
    --create \
    --if-not-exists \
    --topic "$TOPIC" \
    --replication-factor "$REPLICATION_FACTOR" \
    --partitions "$PARTITIONS" \
    --config cleanup.policy=delete \
    --config retention.ms=604800000
done

echo "==> Debezium Connect topics (connect-configs, connect-offsets, connect-status)"
/opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server "$BOOTSTRAP_SERVER" \
  --create \
  --if-not-exists \
  --topic "connect-configs" \
  --replication-factor 1 \
  --partitions 1 \
  --config cleanup.policy=compact

/opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server "$BOOTSTRAP_SERVER" \
  --create \
  --if-not-exists \
  --topic "connect-offsets" \
  --replication-factor 1 \
  --partitions 25 \
  --config cleanup.policy=compact

/opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server "$BOOTSTRAP_SERVER" \
  --create \
  --if-not-exists \
  --topic "connect-status" \
  --replication-factor 1 \
  --partitions 5 \
  --config cleanup.policy=compact

echo "==> Topic initialization complete. Listing topics:"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server "$BOOTSTRAP_SERVER" --list
