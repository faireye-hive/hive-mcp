# HTTP transport (0.9.0, experimental)

The default remains stdio. Opt in to Streamable HTTP with HIVE_MCP_TRANSPORT=http or npm run start:http. Uses the installed MCP SDK v1 stateless JSON response transport, one fresh MCP server per POST, shared process-level RPC cache and optional monitor. No SSE GET stream, resumability or session identifiers. See https://ts.sdk.modelcontextprotocol.io/server.

## Local use

Generate a strong token locally (never commit it):

```sh
export HIVE_MCP_HTTP_TOKEN="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
npm ci --ignore-scripts
npm run build
npm run start:http
```

Endpoint http://127.0.0.1:3000/mcp. Configure a compatible MCP client with URL and Authorization: Bearer <token>. Client format varies. GET /healthz reports process liveness only, no provider data or token. MCP requires POST, application/json, Accept application/json and text/event-stream; no query string. The SDK handles JSON-RPC protocol negotiation. Example client configuration (replace placeholder locally):

```json
{"mcpServers":{"hive":{"url":"http://127.0.0.1:3000/mcp","headers":{"Authorization":"Bearer YOUR_RANDOM_TOKEN"}}}}
```

## Security boundary

Single trusted operator, shared token grants access to all HTTP-enabled tools and optional shared watcher configuration/events. No OAuth, dynamic registration, per-user identities, multi-tenant isolation, browser CORS or public anonymous access. HTTP startup refuses HIVE_MCP_DRAFTS=1 or HAFSQL_SQL_ENABLED=1; local stdio continues to support the existing opt-in features. No signing/broadcast. HAFSQL REST is independently disabled by default; set HAFSQL_REST_ENABLED=1 to enable it. SQL remains forbidden over MCP HTTP, including the experimental plaintext option. Do not put credentials in URLs or logs.

Loopback bind by default. Nonlocal 0.0.0.0 requires HIVE_MCP_HTTP_ALLOW_NONLOCAL=1; deploy behind a trusted HTTPS reverse proxy or private encrypted tunnel, with direct backend access blocked. Add exact public Host (including port if necessary) to HIVE_MCP_HTTP_ALLOWED_HOSTS, comma-separated; no wildcard. All Origin headers are rejected. Proxy must preserve Host and Authorization, enforce TLS, limits and avoid logging tokens. Never expose plaintext bearer authentication publicly. No claim of compatibility with ChatGPT's remote connector OAuth requirements.

HIVE_MCP_HTTP_PORT defaults to 3000; token via HIVE_MCP_HTTP_TOKEN or HIVE_MCP_HTTP_TOKEN_FILE (one only; file path controlled by operator). Token comparison uses constant-time digest comparison. Absolute body-read deadline 10 seconds, duplicate security-sensitive headers rejected, body cap 64 KiB, header cap 8 KiB, up to 8 active MCP requests and 120 admitted requests/minute across authorized clients, socket limits/timeouts. Additional reverse proxy limits required for unauthenticated traffic. No automatic token rotation; restart to rotate.

## Docker

```sh
export HIVE_MCP_HTTP_TOKEN="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
docker compose up --build -d
curl http://127.0.0.1:3000/healthz
```

Compose publishes loopback only, uses non-root container user, read-only root, private volume and dropped capabilities. Enable monitoring explicitly with HIVE_MCP_MONITOR=1 before starting. All clients with the token share that queue; only one replica per volume. RC.3 container uses a distroless runtime without psql, npm, shell or package manager. UID 1000 is retained for existing volumes. Use host-side docker logs/inspect or node executable for diagnostics; no shell exec. Token is passed through environment; for stricter secret management mount a private token file and set HIVE_MCP_HTTP_TOKEN_FILE instead. RC.3 pins the runtime base digest and overlays a corrected Debian security package; builder tags and apt repository remain mutable. Rebuild and scan before production deployment. CI builds and smoke-tests container; no external hosting is deployed by this release.

Stop via docker compose down (named volume retained); never remove the volume unless intentionally deleting watch state. A stale monitor lock after crash requires operator inspection.
