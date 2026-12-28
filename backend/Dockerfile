# syntax=docker/dockerfile:1

# ---- Builder Stage ----
FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

# Install all dependencies (including dev) for building
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Generate the Prisma client from the copied schema.
RUN npx prisma generate

# Build the NestJS application (compile TypeScript)
RUN npm run build

# ---- Production Stage ----
FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl

# Install only production dependencies
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
RUN ln -s parser.js node_modules/stream-json/src/jsonl/Parser.js

# Copy built files and generated Prisma client from builder
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=node:node /app/prisma ./prisma


ENV NODE_ENV=production
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/health > /dev/null || exit 1
CMD ["node", "dist/main.js"]
