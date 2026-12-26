ARG NODE_VERSION=20.15.1

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat || \
    apk add --no-cache --repository=http://dl-cdn.alpinelinux.org/alpine/edge/main libc6-compat
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

FROM node:${NODE_VERSION}-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_WP_GRAPHQL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_WP_IA_SNIPPET
ENV NEXT_PUBLIC_WP_GRAPHQL=${NEXT_PUBLIC_WP_GRAPHQL}
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_WP_IA_SNIPPET=${NEXT_PUBLIC_WP_IA_SNIPPET}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build with Turbopack enabled as configured in package.json
RUN npm run build
# Ensure image cache dir exists in the build output (to avoid ENOENT at runtime)
RUN mkdir -p .next/cache/images && touch .next/cache/images/.keep

# Distroless runtime (non-root, без shell/pkg-менеджера)
FROM gcr.io/distroless/nodejs20-debian12:nonroot AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Runtime env (server-only) - из docker-compose
ENV NEXT_PUBLIC_WP_GRAPHQL=""
ENV NEXT_PUBLIC_SITE_URL=""
ENV NEXT_PUBLIC_WP_IA_SNIPPET=""
ENV YANDEX_PAY_MP_WEBHOOK_URL=""
ENV YANDEX_PAY_WEBHOOK_ROUTES=""
ENV MP_REFERRAL_CREDIT_URL=""
ENV MP_SERVICE_TOKEN=""
ENV REFERRAL_DELIVERY_INTERVAL_SECONDS="60"

# Copy standalone output с нужными правами
COPY --from=builder --chown=nonroot:nonroot /app/.next/standalone /app/
COPY --from=builder --chown=nonroot:nonroot /app/.next/static /app/.next/static
COPY --from=builder --chown=nonroot:nonroot /app/.next/cache /app/.next/cache
COPY --from=builder --chown=nonroot:nonroot /app/public /app/public
COPY --chown=nonroot:nonroot entrypoint.js /app/entrypoint.js
COPY --chown=nonroot:nonroot runtime/client-brand-scheduler.js /app/runtime/client-brand-scheduler.js
COPY --chown=nonroot:nonroot src/shared/lib/client-brand-schedule.js /app/src/shared/lib/client-brand-schedule.js

USER nonroot

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["entrypoint.js"]
