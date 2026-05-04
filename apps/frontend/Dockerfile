FROM oven/bun:1.2-alpine AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

# Static export served by NGINX — this Dockerfile is for dev only.
# In production, NGINX mounts the `build/client/` directory directly.
FROM nginx:1.27-alpine
COPY --from=builder /app/build/client /usr/share/nginx/html
EXPOSE 80
