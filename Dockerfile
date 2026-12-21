FROM node:24-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.20.0 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
RUN pnpm install --frozen-lockfile

FROM base AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.20.0 --activate
COPY --from=deps /app/node_modules ./node_modules
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY . .
RUN pnpm exec prisma generate
ARG NEXT_PUBLIC_GA_ID
ENV NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID
RUN pnpm build

FROM alpine:3.24 AS runner
WORKDIR /app
ENV NODE_ENV=production

# Keep the runner patched against HIGH CVEs flagged by Trivy on the
# alpine:3.24 base image:
# - apk upgrade --no-cache pulls the latest Alpine 3.24 package rebuilds
# - busybox / busybox-binsh / ssl_client >= 1.37.0-r35 fix CVE-2026-124747,
#   CVE-2026-140044, CVE-2026-38754
# - OpenSSL (libcrypto3 / libssl3) >= 3.5.10-r0 fixes CVE-2026-107494,
#   CVE-2026-124709
# - zlib >= 1.3.2-r1 fixes CVE-2026-85091
RUN apk upgrade --no-cache \
    && apk add --no-cache \
    libstdc++ \
    "busybox>=1.37.0-r35" \
    "busybox-binsh>=1.37.0-r35" \
    "ssl_client>=1.37.0-r35" \
    "libcrypto3>=3.5.10-r0" \
    "libssl3>=3.5.10-r0" \
    "zlib>=1.3.2-r1"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=base /usr/local/bin/node /usr/local/bin/node
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/data/rag/public.json ./data/rag/public.json

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
