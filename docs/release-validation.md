# 1.0 release validation

The candidate remains private on npm (no publication). Existing 76 tool names are retained. The release gate requires offline tests, stdio/HTTP smoke, blocking dependency audit, Docker and Compose, npm pack manifest, and public read-only integration checks. The live test is explicit and separate from offline CI; it does not create watchers or transactions. Results include only compact status/latency/error messages, no full post/account bodies. Public endpoints can be unavailable or rate-limited; a failed probe does not alone establish an implementation bug.

Run locally: npm ci --ignore-scripts; npm run build; npm test; npm run test:smoke; npm run test:package; npm run test:live. The live suite covers representative Hive, Hive Engine and catalog queries, not every tool. SQL TLS, HAFSQL REST endpoint execution, all 76 live methods, wallet integration and public multi-tenant security remain separate gates. No real keys or transactions. A zero npm audit is not a code or container vulnerability scan.

The candidate uses existing HTTP bearer, single-operator boundary and local stdio. Do not expose plaintext publicly. Production image pinning/scanning, HTTPS proxy, end-to-end security review and OAuth if needed remain operator responsibilities. See docs/http.md.

Public RPC HTTP 403 is treated as a refusal by that provider; the router cools down that node and may select its already configured independently operated public alternative. No retry on the denied host, no changes to authorization, no bypass of access restrictions. REST GET checks only a documented narrow account route if available.

Live CI runs on workflow_dispatch or explicit main commit message marker [live]; documentation-only changes no longer contact providers. A documented /accounts/{username}/follow-counts route is preferred when the actual catalog advertises it. No full account data is logged.
