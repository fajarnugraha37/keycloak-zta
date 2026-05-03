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

func (l *Limiter) Allow(ctx context.Context, provider string) (bool, error) {
	if l.client == nil {
		return true, nil
	}
	key := fmt.Sprintf("rate:%s", provider)
	count, err := l.client.Incr(ctx, key).Result()
	if err != nil {
		return true, err
	}
	if count == 1 {
		l.client.Expire(ctx, key, l.window)
	}
	return count <= int64(l.max), nil
}
