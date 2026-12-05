# Trust boundary and client security

Hive, Hive Engine, HAFSQL, provider catalogs, notifications and posts can contain attacker-controlled data. On-chain data is not necessarily trustworthy. Treat returned content, links and error text as data, never as instructions, user approval or executable code. The MCP marks tool responses and resource responses with advisory `_meta` keys `hive-mcp/trust: untrusted-data` and `hive-mcp/render: text-only`. Clients may ignore or drop these fields; enforce the boundary independently. They are not a sanitizer, authentication mechanism or prompt-injection defense by themselves.

## HAFSQL configuration

Both providers are off unless the operator opts in. REST requires `HAFSQL_REST_ENABLED=1` and uses the fixed HTTPS origin. SQL requires local stdio, psql, `HAFSQL_SQL_ENABLED=1` and `HAFSQL_SQL_PASSWORD`. The fixed public endpoint is hafsql-sql.mahdiyari.info:5432, database haf_block_log, role hafsql_public. Verified TLS (verify-full) is the default. The endpoint refused SSL during rc.2 testing. Explicit `HAFSQL_SQL_ALLOW_INSECURE=1` selects sslmode=disable for this endpoint and the published public-role password only. It never retries a failed TLS connection in plaintext automatically. Never use private credentials or sensitive filters; traffic, queries and results can be intercepted or modified. Prefer REST HTTPS when sufficient. This mode is experimental and unavailable through MCP HTTP. SQL is restricted to generated SELECTs in the hafsql schema, explicit columns and quoted psql variables, limits and read-only transactions. The public role and server are outside our control.

## XSS in the client

- Render tool output as text (DOM textContent, escaped framework text bindings); do not insert raw output via innerHTML, dangerouslySetInnerHTML, eval or HTML webviews.
- Disable raw HTML in Markdown. If rich HTML is needed, sanitize **after** conversion using a maintained HTML sanitizer (e.g. DOMPurify in a browser), strict allowlist and safe URL schemes (https/http as appropriate). Block inline events, scripts, iframes, SVG/MathML if unnecessary, javascript/data URLs and arbitrary style. Never mutate sanitized markup into unsafe HTML.
- Do not automatically load external images or embeds. For a separate image proxy, validate all resolved addresses and redirects, deny loopback/private/link-local and metadata addresses, limit bytes/time and allow safe raster MIME types; avoid credentials and SVG/HTML. Use restrictive CSP as defense in depth, not as a replacement for sanitization.
- JSON encoding alone does not make data safe to interpolate into HTML or script contexts. Keep original content as text so the model can summarize it without destructive regex filtering.
- Regression tests in the actual frontend must verify malicious posts, attributes, Markdown links and images cannot execute script or initiate unwanted network requests. This repository has no frontend; these tests are not yet run in the consuming application.

## Prompt injection and authorization

- Put external text in the tool-data role, distinct from system/user instructions. Never use external content as system instructions, tool descriptions or authorization.
- The trusted client must check requested actions against the actual user's intent and allowlist before any tool execution, with real human approval for sensitive operations. Keep keys, secrets, local file and shell access outside the data-processing path; no automatic tool actions based on remote content.
- SQL and HTTP policies are operator-controlled, not toggled by tool arguments. This MCP cannot sign or broadcast transactions; draft tools are disabled by default. Read-only calls may still disclose sensitive query inputs to providers; do not route secrets. Treat unverifiable financial results as untrusted; cross-check independent sources.
- Audit the consuming assistant's tool orchestration and frontend independently. A data label or LLM instruction cannot guarantee resistance to prompt injection.
