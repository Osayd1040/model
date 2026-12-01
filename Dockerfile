# Build in CI/workstation; transfer the immutable image to EasyPanel.
FROM node:22.22.0-bookworm-slim AS dependencies
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
FROM node:22.22.0-bookworm-slim
ARG APP_REVISION=development
ENV NODE_ENV=production PORT=8787 DATA_DIR=/data APP_REVISION=$APP_REVISION
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY build/ ./build/
COPY dist/ ./dist/
COPY migrations/ ./migrations/
COPY scripts/backup.mjs scripts/restore.mjs scripts/admin.mjs ./scripts/
RUN mkdir /data /backups && chown node:node /data /backups
USER node
VOLUME ["/data"]
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=4s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:8787/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "build/server.mjs"]
