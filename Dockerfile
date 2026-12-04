FROM node:24-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev --ignore-scripts --no-fund \
    && mkdir -p /data/monitor && chown -R 1000:1000 /data && chmod 700 /data/monitor

# No shell, npm, package manager or development dependencies in runtime.
FROM gcr.io/distroless/nodejs24-debian13:nonroot AS runtime
ENV NODE_ENV=production HIVE_MCP_TRANSPORT=http HIVE_MCP_HTTP_HOST=0.0.0.0 HIVE_MCP_HTTP_ALLOW_NONLOCAL=1 HIVE_MCP_HTTP_PORT=3000 HIVE_MCP_MONITOR_DIR=/data/monitor HOME=/tmp
WORKDIR /app
COPY --from=build --chown=1000:1000 /app/node_modules ./node_modules
COPY --from=build --chown=1000:1000 /app/dist ./dist
COPY --chown=1000:1000 package.json LICENSE ./
COPY --from=build --chown=1000:1000 /data /data
# Preserve ownership compatibility with existing monitor volumes (UID 1000).
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["/nodejs/bin/node","-e","fetch('http://127.0.0.1:3000/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]
ENTRYPOINT ["/nodejs/bin/node"]
CMD ["dist/index.js"]
