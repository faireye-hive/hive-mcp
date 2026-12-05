# Changelog

## 1.0.0-rc.3
- HAFSQL REST and SQL disabled by default; explicit local public-only plaintext SQL option, no automatic TLS downgrade.
- Advisory untrusted-data metadata and client rendering/security guide.
- Replace runtime with distroless Node 24 Debian 13; no npm/shell, preserve UID 1000.
- Pin observed runtime digest and apply authenticated Debian libssl3t64 security package overlay; build and image scan passed in run 47418198352.
- Harden HTTP header/body handling and RPC envelope checks.
- Separate optional experimental SQL probe from RPC/REST release validation. TLS remains mandatory.
- Preserve 76 MCP tools; package private, no wallet signing or broadcast.

## 1.0.0-rc.2
- 41 representative live checks, 127 offline tests, 5 MCP smoke tests.
- HAFSQL SQL TLS probe failed closed; provider does not support SSL.
- Container scan found 42 high/critical occurrences; remediation in rc.3.

## 1.0.0-rc.1
- First live validation, Docker Compose and npm pack checks.

## 0.9.0 and earlier
- HTTP and Docker; local monitoring; draft-only permissions; dependency remediation; bilingual discovery; caching and failover; Hive Engine and HAFSQL. See plano.md and estado.md for detailed history.
