# 1.0 release validation

The candidate remains private on npm (no publication). Existing 76 tool names are retained. The release gate requires offline tests, stdio/HTTP smoke, blocking dependency audit, Docker and Compose, npm pack manifest, and public read-only integration checks. The live test is explicit and separate from offline CI; it does not create watchers or transactions. Results include only compact status/latency/error messages, no full post/account bodies. Public endpoints can be unavailable or rate-limited; a failed probe does not alone establish an implementation bug.

Run locally: npm ci --ignore-scripts; npm run build; npm test; npm run test:smoke; npm run test:package; npm run test:live. The live suite covers representative Hive, Hive Engine and catalog queries, not every tool. SQL TLS, remaining live tool coverage, wallet integration and public multi-tenant security remain separate gates. HAFSQL REST execution was subsequently verified. No real keys or transactions. A zero npm audit is not a code or container vulnerability scan.

The candidate uses existing HTTP bearer, single-operator boundary and local stdio. Do not expose plaintext publicly. Production image pinning/scanning, HTTPS proxy, end-to-end security review and OAuth if needed remain operator responsibilities. See docs/http.md.

Public RPC HTTP 403 is treated as a refusal by that provider; the router cools down that node and may select its already configured independently operated public alternative. No retry on the denied host, no changes to authorization, no bypass of access restrictions. REST GET checks only a documented narrow account route if available.

Live CI runs on workflow_dispatch or explicit main commit message marker [live]; documentation-only changes no longer contact providers. A documented /accounts/{username}/follow-counts route is preferred when the actual catalog advertises it. No full account data is logged.

## Observed candidate evidence

Run 47410425347 on commit 989523fbddb8d288c355beac871137bf67269b55: Node 22/24, 126 offline tests, 5 smoke tests, Docker, Compose, pack manifest, runtime/full audit zero findings and 21/21 representative live checks passed. No npm publication or public deployment. SQL TLS and exhaustive provider testing remain pending; candidate not yet stable.

## RC.2
Expanded representative live checks and explicit HAFSQL PostgreSQL check: verified TLS, read-only transaction, public schema discovery, one account row. The public role password is documented by the provider and used only in explicit live CI. System CA bundle is preferred when present; no downgrade if verification fails. Image scanning and remaining application review are still release gates.

RC.2 run 47411668772: 41/41 representative RPC/REST checks, 127 offline tests, 5 smoke, Docker/Compose/pack and zero npm audit findings. SQL test reported `server does not support SSL, but SSL was required` before any SQL query; no downgrade. Public endpoint is not usable under mandatory TLS. Image-audit is separate and explicit (manual or [scan]), uses a SHA-pinned signed-release Trivy action and fixed scanner version; includes OS and library findings, blocks HIGH/CRITICAL including unfixed findings. No scan success claimed until observed.

## RC.3
RC.2 image scan 47411999763: 23 OS findings (22 high/1 critical), 19 high globally installed npm/tar findings. RC.3 switches to distroless runtime; scan remains blocking without ignored unfixed issues. SQL is experimental local-only and isolated from RPC/REST live release check; explicit [sql-live] or manual workflow triggers it, and it still fails if verified TLS is unavailable. No npm publication, wallet integration or full external security audit.

RC.3 first scan 47417897543: 2 remaining high-severity libssl3t64 findings (CVE-2026-107494 and CVE-2026-124709), zero critical. The pinned runtime is supplemented with the actual Debian package payload and its control metadata from authenticated apt repositories; build requires the fixed version or newer. Rescan required, no finding exclusions. This is a temporary overlay until a verified upstream base incorporates the fix.

Observed run 47418198352: actual Debian security package libssl3t64 3.5.10-1~deb13u1 downloaded, all enabled jobs passed (Node 22/24, pack, Docker, Compose, npm audit and Trivy). Scanner detected 14 OS packages and no HIGH/CRITICAL findings. Live RPC/REST and optional SQL jobs were not rerun in this scan. Final metadata formatting revalidation requested. Runtime image pinned by digest, builder tags and apt package repository evolve; replace temporary overlay with verified patched upstream base when available.

RC.3 policy adjustment (operator requested): REST and SQL independently disabled by default. Explicit local public-only plaintext SQL is experimental; no automatic fallback and no private credentials. Existing SQL live CI remains TLS-only by default; the optional plaintext test must be explicitly enabled by the operator. Do not interpret mock tests as successful plaintext connectivity.
