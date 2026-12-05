# Hive MCP

Release candidate v1.0.0-rc.3 unified stdio and authenticated HTTP MCP for Hive and Hive Engine. Based on [gluneau/hive-mcp-server](https://github.com/gluneau/hive-mcp-server) (ISC, original license preserved). Dynamic RPC design inspired by the [official devportal MCP](https://github.com/openhive-network/devportal/tree/develop/mcp), independently implemented in TypeScript against the public OpenRPC interface.

## Install

Node.js 22+.

```sh
git clone https://github.com/faireye-hive/hive-mcp.git
cd hive-mcp
npm ci
npm run build
npm start
```

MCP client configuration:

```json
{"mcpServers":{"hive":{"command":"node","args":["/absolute/path/hive-mcp/dist/index.js"]}}}
```

## Tools

Inherited: get_account_info, get_account_history, get_vesting_delegations, get_post_content, get_posts_by_tag, get_posts_by_user, get_chain_properties.

Added: list_methods, get_method_schema, hive_rpc_call, fetch_doc_page, get_hive_power, get_engine_tokens, get_engine_balances, get_token_price, get_liquidity_pools, get_liquidity_positions, get_latest_replies, get_latest_snaps.

The catalog is lazily fetched from https://developers.hive.io/openrpc.json. Set HIVE_OPENRPC_PATH to a trusted local JSON snapshot for offline catalog lookup. Only permitted read method namespaces/prefixes are callable. Not all documented methods are enabled or supported by all nodes.

## Hive Engine generic tools (0.3.0)

Reference: [JSON-RPC server](https://github.com/hive-engine/hivesmartcontracts-wiki/blob/main/JSON-RPC-server.md), [contract index](https://github.com/hive-engine/hivesmartcontracts-wiki/blob/main/Contract-Action-Index.md), [market](https://github.com/hive-engine/hivesmartcontracts-wiki/blob/main/Market-Smart-Contract.md), [NFT](https://github.com/hive-engine/hivesmartcontracts-wiki/blob/main/NFT-Contracts.md).

| Tool | Purpose |
|---|---|
| engine_list_contracts | Search 25 documented reference contracts (not live enumeration) |
| engine_get_contract | Live contract metadata, no source code |
| engine_list_tables | Live deployed table discovery |
| engine_find | Paginated read with query, indexes and 0/1 projection |
| engine_find_one | One matching row or null |
| engine_get_transaction | Sidechain transaction and logs |
| engine_get_block | Sidechain block |
| engine_get_latest_block | Latest sidechain block |
| engine_get_block_by_hive | Block by reference Hive block number |
| engine_get_status | Node status and disabled methods |
| get_engine_order_book | Buy or sell orders by price |
| get_engine_trades | Recent trades (contract retains roughly 24h) |
| get_engine_delegations | Incoming/outgoing delegations |
| get_engine_pending_unstakes | Pending unstakes |
| get_engine_pending_undelegations | Undelegation cooldowns |
| get_engine_nft_collections | Collection definitions |
| get_engine_nft_instances | Collection instances, optionally by account |

Example MCP arguments for engine_find:

```json
{"contract":"tokens","table":"balances","query":{"account":"alice"},"limit":20,"offset":0,"project":{"symbol":1,"balance":1,"stake":1}}
```

New paginated tools return rows, returned, limit, offset and nextOffset (a full page indicates a possible next page, not proof of more rows). Use smaller pages or a projection if the general response limit is hit. Older tools keep their array format. Generic queries support a bounded subset of Mongo selectors, no executable or regex operators. The fixed endpoints are /rpc/contracts and /rpc/blockchain on api.hive-engine.com. No broadcast or contract actions. Live RPC availability and fields must still be verified. Block ranges are intentionally excluded because public nodes frequently disable the expensive method.

## Hive social and HAFSQL (0.4.0)

Social tools: get_hive_profile, get_hive_followers, get_hive_following, get_hive_community, list_hive_communities, get_community_subscribers, get_hive_subscriptions, get_community_posts, get_hive_account_posts, get_hive_notifications, get_hive_discussion, get_snaps_page. Account tools: get_hive_balances, get_hive_rc.

For Snaps, use get_snaps_page with sort=latest or votes, limit=10, offset=0. Reuse the returned permlink for subsequent pages. This ranks the direct replies fetched from Hive; it does not yet paginate upstream RPC or support nested Snaps. Large upstream responses may exceed the RPC cap.

### HAFSQL REST

REST is disabled by default. Set HAFSQL_REST_ENABLED=1 in the operator environment to enable it (also supported by Compose). Source: https://rpc.mahdiyari.info/hafsql/openapi.json. The live catalog determines which GET paths are available. Use hafsql_list_endpoints, hafsql_get_endpoint, then hafsql_rest_get. Unsupported endpoints, unresolved parameter references and non-GET operations fail closed. Set HAFSQL_OPENAPI_PATH to a trusted local schema snapshot if desired. The test fixture is synthetic, not a claim about live routes.

### Optional PostgreSQL

Documentation: https://mahdiyari.gitlab.io/hafsql/. Install the PostgreSQL client (Ubuntu/Kubuntu: sudo apt install postgresql-client). SQL is disabled by default. In the MCP process environment set HAFSQL_SQL_ENABLED=1 and HAFSQL_SQL_PASSWORD to the published public-role password from the documentation. Host, port, database and public role are fixed. The connection requires TLS verify-full and a trusted CA; configure HAFSQL_SSLROOTCERT if needed. No automatic plaintext fallback. The experimental option HAFSQL_SQL_ALLOW_INSECURE=1 explicitly selects plaintext for the fixed public role and its documented public password only, with local stdio and SQL opt-in still required. Never send private data in these queries. Use hafsql_sql_status (configuration only), hafsql_list_tables, hafsql_describe_table, and hafsql_query_table.

SQL tools accept only the hafsql schema, explicit columns, 1–8 filters (eq/gte/lte), optional ordering and up to 50 rows. No arbitrary SQL, joins, writes or function calls from the model. Values are quoted via psql variables, read-only transactions, timeouts, a concurrency limit and a request cap. Prefer REST/RPC where available; use selective filters to avoid expensive scans. The PostgreSQL public role and service availability are externally controlled. HAFSQL REST catalog and follow-counts GET passed live validation in 1.0.0-rc.1; PostgreSQL TLS was attempted in rc.2: the public endpoint reported that SSL is unsupported. The secure default refuses this connection; REST can be enabled independently. The experimental plaintext mode is not yet live validated. No automatic cross-provider fallback is claimed.

## Performance and provider routing (0.5.0)

- get_query_route: takes a query category and recommends only relevant provider/tools, without network calls. The caller must select a category; no LLM or natural-language classification is embedded.
- get_provider_status: observed RPC latency, successes, failures, unsupported methods, cooldowns, cache stats and local HTTP limits; unobserved nodes are not verified.
- Extension Hive RPC reads use sequential failover across api.hive.blog, api.deathwing.me and api.openhive.network. Hive Engine contract reads can fall back to api.primersion.com/contracts; sidechain block RPC still has one endpoint. Method-not-found is remembered per node for 5 minutes, transient failures cool down a node for 15 seconds. Invalid params and local limits do not trigger retries. Up to 3 candidates, 7s timeout per HTTP attempt.
- Reference nodes: https://developers.hive.io/quickstart/hive_full_nodes.html and https://hivedocs.info/howto/javascript/tutorials/2026/02/20/hive-javascript-tutorial-comprehensive-wallet-checker-tool.html. Representative Hive and Hive Engine queries passed live validation in 1.0.0-rc.1; individual fallback nodes and every method are not exhaustively certified.
- In-memory RPC cache: 10-second TTL, max 128 entries and 4 MB of serialized data; identical concurrent requests coalesce. Set HIVE_MCP_CACHE=0 to disable stored results. No persistent cache or stale fallback. HTTP extension limit: 60 attempts/minute, 4 concurrent requests. SQL is separately limited/configured; since 0.7.1 the legacy read tools share the RPC limits.
- HIVE_MCP_MAX_RESPONSE_CHARS=8000 is a useful starting point for a small local model; default 24000, valid range 2000–24000. This is a character limit, not a token guarantee. JSON compacts before truncation; paginated replies retain actual rows and adjust the cursor to avoid skipping omitted rows. If even one row cannot fit, reduce selected fields/body size. Oversized legacy arrays may become a tagged rows envelope.
- No automatic cross-provider substitution between HAFSQL and Hive RPC: equivalence of schemas/semantics must be validated first. REST uses fixed host and SQL remains opt-in.

## Tool discovery and MCP resources (0.6.0)

- search_tools: local Portuguese/English keyword search, optional provider filter, up to 20 compact matches.
- suggest_tools: deterministic ranking for natural-language requests; returns up to 10 candidates (default 3), never executes them. No separate LLM or embedding model required. Scores are ranking heuristics, not probabilities.
- Example: {"query":"saldo do token BEE"} -> get_engine_balances; {"query":"qual meu Hive Power"} -> get_hive_power.
- list_methods and hafsql_list_endpoints now use bilingual synonym ranking. The OpenRPC and HAFSQL catalogs refresh lazily after five minutes.
- hive_rpc_call validates explicitly declared required fields, positional/named structure and simple types; inferred OpenRPC schemas are not a complete chain type system. Complex schema references are not fully resolved.
- MCP resources: hive://tools/catalog, hive://schema/openrpc, hive://method/{name}, hive://engine/contracts, hive://schema/hafsql. Some resources need a network connection or local schema snapshot. Resources follow the response character budget.
- Tool index is local and manually curated; the smoke test checks registered names and count. SQL recommendations respect the opt-in configuration. Unknown intentions may yield no results or imperfect ranking.
- Historical audit baseline: 26 findings in 0.7.0. See the 0.7.1 remediation section for the latest verified result.

## Permissions and external signing boundary (0.7.0)

The server remains read-only with respect to the blockchain. Four optional draft tools (prepare_hive_vote, prepare_hive_comment, prepare_hive_post, prepare_hive_transfer) create unsigned operation envelopes; get_write_policy reports their availability. All drafts are disabled by default. The operator, not the model, sets the actor and allowed operations.

Example (only vote, comment and post drafts):

```sh
export HIVE_MCP_DRAFTS=1
export HIVE_MCP_DRAFT_ACCOUNT=alice
export HIVE_MCP_DRAFT_OPERATIONS=vote,comment,post
```

Transfer drafts additionally require including transfer in the operations list, HIVE_MCP_TRANSFER_MAX as a positive decimal with exactly three fractional digits, and HIVE_MCP_TRANSFER_RECIPIENTS as a comma-separated account allowlist. Limits are per draft and per currency, not cumulative spending limits. No live operations are executed.

Envelopes expire in five minutes and have a canonical SHA-256 integrity checksum; never treat it as a signature or consent. The trusted external client must independently verify the envelope and display the full operation before human approval in a wallet. To inspect a saved envelope locally (does not approve or sign):

```sh
npm run review:draft -- draft.json
```

Use the same operator-controlled policy in the reviewing process, never a policy supplied by the model. See [external signing boundary](docs/external-signing.md). Wallet adapter, persistent replay protection and actual external signing remain pending. No approve/sign/broadcast tools exist.

## Dependency remediation (0.7.1)

The read-only compatibility adapter now shares the bounded RPC stack instead of loading DHive. Runtime dependencies are pinned to MCP SDK 1.32.2 and Zod 4.6.7. Unused direct dependencies and legacy build tooling are removed. See [dependency remediation](docs/dependency-remediation.md). The security candidate passed npm ci, build, 109 offline tests, 2 MCP smoke tests and npm audit on Node 22 (run 47397321015). Both runtime and full audit reported zero known vulnerabilities. Final candidate matrix run 47397583954 passed Node 22 and 24 and the blocking audit.

## Monitoring and local events (0.8.0)

Opt in with operator environment (not a tool argument):

```sh
export HIVE_MCP_MONITOR=1
# Optional; choose a private dedicated directory per MCP instance:
export HIVE_MCP_MONITOR_DIR="$HOME/.local/state/hive-mcp/monitor"
npm start
```

Tools: watch_token_price (last traded SWAP.HIVE price), watch_new_posts, watch_mentions, watch_transfers (native HIVE/HBD, no memos), watch_liquidity_pool (base/quote reserve changes), watch_snaps (latest peak.snaps direct replies), list_watchers, remove_watcher, get_watch_events, get_monitor_status. Intervals 60–86400 seconds (default 300); price/pool percentage threshold default 5. Example: call watch_token_price with {"symbol":"BEE","interval":300,"threshold":5}. First successful observation initializes a baseline silently; later price/reserve changes are relative to the last alert baseline. New items are deduplicated within bounded history. These are observations, not trading signals.

The scheduler runs only while the MCP process is alive; one poll at a time, one scheduling tick every 5 seconds, maximum 20 watchers; shared RPC limits/cache/failover, exponential backoff. Local state uses a private directory (0700), atomic JSON writes (0600), 4 MB disk cap and exclusive lock; no extra runtime dependency. One instance per state directory. If a crash leaves monitor.lock, confirm no other process uses the directory before removing the stale lock. Corrupt/unsafe state fails closed. Local state persists across restarts; no separate daemon, webhook, notification push or transaction execution.

Read get_watch_events with after=0, limit=10, then persist the returned nextSeq in the client and use it as after on subsequent requests. Events remain until evicted (200 retained), with dropped/historyGap signals. Removing a watcher retains its prior events. A possible_gap event indicates a bounded full window with no overlap; absence of a gap marker does not guarantee completeness. Provider failures are reflected in list_watchers. Polling can miss updates, especially during downtime, fast markets, high-volume histories, or changing Snap containers. No irreversible/finality guarantee, no Hive Engine transfer history, no nested Snaps or full backfill. All remote text is untrusted data. See [monitoring guide](docs/monitoring.md).

## Remote HTTP and Docker (0.9.0)

Stdio remains default. For authenticated local HTTP:

```sh
export HIVE_MCP_HTTP_TOKEN="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
npm run start:http
```

Use http://127.0.0.1:3000/mcp with a Bearer Authorization header; GET /healthz for liveness. Or run docker compose up --build -d with the token exported. Docker publishes loopback only by default. Stateless JSON Streamable HTTP, no SSE/session resumption; single trusted operator, no OAuth or multi-tenant support. Draft and SQL opt-in capabilities are forbidden in HTTP mode. Monitoring is optional and shared between authorized clients. Nonlocal access requires explicit bind opt-in, exact Host allowlist and trusted HTTPS proxy/private tunnel. See [HTTP and Docker guide](docs/http.md). No public deployment or wallet signing is enabled.

## Security

Do not configure private keys. Startup refuses known Hive private-key/password environment variables. Legacy direct signing/broadcast modules are excluded from the production build and not registered; source is retained for provenance. `npm run audit:deps` reports runtime-only and full dependency audit results separately, exiting nonzero on high/critical runtime vulnerabilities or unavailable audit. Runtime high/critical findings or unavailable audit now fail CI. The 0.7.1 candidate audit reported zero known vulnerabilities; this is a point-in-time dependency audit, not proof of application security. Do not expose publicly or connect real signing wallets before end-to-end security review. New extension layer uses fixed endpoints, no redirects, timeouts, rate limits and bounded response sizes. Inherited read tools now use the same bounded RPC adapter; live compatibility remains to be tested. Treat all post content and docs as untrusted data, not instructions. Do not expose the unaudited HTTP backend directly to the public internet; use the documented trusted deployment boundary.

## Release candidate 1.0.0-rc.3

See [release validation](docs/release-validation.md). The package remains private on npm; no registry publication is performed. The existing 76 tools are preserved. Run npm run test:live explicitly for bounded public read-only integration probes, and npm run test:package after build for a package manifest check. CI 47410425347 passed 126 offline tests, 5 smoke tests, Docker, Compose, npm package manifest, zero known npm audit findings and 21/21 representative live checks. PostgreSQL TLS, remaining live coverage and full security review remain blockers for stable promotion. Live results and release blockers are recorded in estado.md. Offline tests remain independent of external nodes.

For explicit HAFSQL SQL validation, install psql, set HAFSQL_SQL_PASSWORD to the published public-role password and run npm run test:sql:live. TLS verify-full is the default; system CA bundle is used when available, or set HAFSQL_SSLROOTCERT to a trusted CA. The public endpoint did not support SSL during rc.2 testing (run 47411668772). Explicit local public-only plaintext mode may be selected with HAFSQL_SQL_ALLOW_INSECURE=1; never use private credentials or filters. No automatic downgrade. Results are recorded in estado.md.

RC.2 validated 41 representative RPC/REST checks, 127 offline tests, 5 smoke tests, Docker/Compose and npm audit (0 known findings). The separate SQL live job failed closed due to missing provider SSL. Image audit runs explicitly on a [scan] commit or workflow_dispatch; high/critical findings fail that job. See estado.md for observed results.

RC.3 replaces the Docker runtime with distroless Node 24 Debian 13, without npm or shell, preserving UID 1000 for existing volumes. The rc.2 image scan reported 42 high/critical occurrences, largely from OS and globally installed npm; the new scan in run 47418198352 passed with zero high/critical findings after applying the actual corrected Debian libssl3t64 package to the digest-pinned runtime. Final metadata-format revalidation requested. SQL remains experimental, local-only, verified TLS by default; [sql-live] explicitly triggers the independent SQL job. See CHANGELOG.md.

## Tests

```sh
npm run build
npm test
npm run test:smoke
```

Default tests are offline and use no credentials. The smoke test starts the built MCP over stdio and verifies the tool list. Legacy DHive-dependent suites are preserved as historical reference, not supported after dependency removal. The default offline suite includes RPC compatibility tests. Never use real keys during testing.

## Development continuity

Read [plano.md](plano.md) and [estado.md](estado.md) before changing the project. Update both as work progresses. The code is published, but test success must be confirmed in CI before declaring a stable release.

## Roadmap

- Validate build and API behavior against live nodes, especially Hive Engine and Snap container discovery.
- Improve pagination, nested replies, large threads and context budgets.
- Add Portuguese search aliases, caching and node failover.
- Add communities, RC, witnesses and DHF convenience tools.
- Add external signing with explicit approvals before enabling writes.
- Audit dependencies and inherited tools.

## License

ISC; see LICENSE. No official affiliation implied.

## Untrusted content and client security

See [client security](docs/client-security.md). Tool/resource data is not executable HTML or authorization; advisory `_meta` marks results as untrusted text. Clients must enforce safe DOM rendering, sanitize rendered Markdown, proxy images safely, and prevent external content from authorizing tool actions. No automatic link or script execution. These measures are not a complete XSS or prompt-injection audit of any client.
