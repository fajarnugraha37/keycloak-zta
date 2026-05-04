package config

import (
	"os"
	"time"
)

type Config struct {
	HTTPPort             string
	DBHost               string
	DBPort               string
	DBName               string
	DBUser               string
	DBPassword           string
	DBSchema             string
	ValkeyAddr           string
	RateLimitMax         int
	RateLimitWindow      time.Duration
	KafkaConsumerGroupID string
	JWKSUrl              string
	ProviderSecrets      map[string]string
}

func Load() Config {
	secrets := make(map[string]string)
	if s := os.Getenv("HMAC_SECRET_STRIPE"); s != "" {
		secrets["stripe"] = s
	}
	if s := os.Getenv("HMAC_SECRET_BANK"); s != "" {
		secrets["bank"] = s
	}
	if len(secrets) == 0 {
		secrets["stripe"] = envOrDefault("HMAC_SECRET", "dev-secret-stripe")
		secrets["bank"] = envOrDefault("HMAC_SECRET", "dev-secret-bank")
	}
	return Config{
		HTTPPort:        envOrDefault("HTTP_PORT", "8083"),
		DBHost:          envOrDefault("DB_HOST", "postgres"),
		DBPort:          envOrDefault("DB_PORT", "5432"),
		DBName:          envOrDefault("DB_NAME", "zta_db"),
		DBUser:          envOrDefault("DB_USER", "zta_user"),
		DBPassword:      envOrDefault("DB_PASSWORD", "zta_pass"),
		DBSchema:        envOrDefault("DB_SCHEMA", "webhook_schema"),
		ValkeyAddr:           envOrDefault("VALKEY_ADDR", "valkey:6379"),
		KafkaConsumerGroupID: envOrDefault("KAFKA_CONSUMER_GROUP_ID", "webhook-ingestor"),
		JWKSUrl:              envOrDefault("JWKS_URL", "http://keycloak:8080/realms/kc-zta/protocol/openid-connect/certs"),
		RateLimitMax:         100,
		RateLimitWindow: time.Minute,
		ProviderSecrets: secrets,
	}
}

func envOrDefault(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}
