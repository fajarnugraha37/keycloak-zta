package ratelimit

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type Limiter struct {
	client  *redis.Client
	max     int
	window  time.Duration
}

func NewLimiter(client *redis.Client, max int, window time.Duration) *Limiter {
	return &Limiter{client: client, max: max, window: window}
}

func (l *Limiter) Allow(ctx context.Context, provider string, clientIP string) (bool, error) {
	if l.client == nil {
		return true, nil
	}
	key := fmt.Sprintf("rate:%s:%s", provider, clientIP)
	
	// Token Bucket via Lua script
	script := `
		local key = KEYS[1]
		local rate = tonumber(ARGV[1])
		local capacity = tonumber(ARGV[2])
		local now = tonumber(ARGV[3])
		local requested = 1

		local bucket = redis.call("HMGET", key, "tokens", "last_update")
		local tokens = tonumber(bucket[1])
		local last_update = tonumber(bucket[2])

		if not tokens then
			tokens = capacity
			last_update = now
		end

		local time_passed = math.max(0, now - last_update)
		tokens = math.min(capacity, tokens + time_passed * (rate / 60))

		if tokens >= requested then
			tokens = tokens - requested
			redis.call("HMSET", key, "tokens", tokens, "last_update", now)
			redis.call("EXPIRE", key, 120)
			return 1
		else
			return 0
		end
	`
	
	now := time.Now().Unix()
	res, err := l.client.Eval(ctx, script, []string{key}, l.max, l.max, now).Result()
	if err != nil {
		return true, err
	}
	
	return res.(int64) == 1, nil
}
