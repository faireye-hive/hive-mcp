FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev --ignore-scripts --no-fund

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production HIVE_MCP_TRANSPORT=http HIVE_MCP_HTTP_HOST=0.0.0.0 HIVE_MCP_HTTP_ALLOW_NONLOCAL=1 HIVE_MCP_HTTP_PORT=3000 HIVE_MCP_MONITOR_DIR=/data/monitor
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json LICENSE ./
RUN mkdir -p /data/monitor && chown -R node:node /data && chmod 700 /data/monitor
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node","dist/index.js"]
