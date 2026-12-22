FROM node:20-slim AS builder
WORKDIR /usr/src/app
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build && pnpm prune --prod

FROM node:20-slim AS runner
WORKDIR /usr/src/app
ENV NODE_ENV=production
ENV API_GATEWAY_PORT=3000

COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package.json ./

EXPOSE 3000
CMD ["node", "dist/main"]
