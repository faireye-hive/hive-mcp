# 0.7.1 dependency remediation

Baseline CI 0.7.0: 14 runtime findings (2 critical, 6 high, 3 moderate, 3 low), 26 overall. Replace the DHive read adapter with the existing bounded read-only RPC stack; remove direct DHive, dotenv, unused Babel presets, ts-node, rimraf and shx. Pin SDK 1.32.2 and Zod 4.6.7, and regenerate the lockfile using npm, not a manually edited dependency tree. Keep legacy source for provenance only; the old DHive-dependent suites are no longer supported. Use offline adapter tests and MCP smoke tests instead. No live wallet or signing. Do not publish a clean-audit claim without observing a fresh audit.

## Verified result

Candidate workflow 47397321015, job 145266200319: Node 22 install/build, 109 offline tests, 2 MCP smoke tests passed. Runtime and total npm audit: zero findings at time of execution. Lockfile commit 79845946697fd33661aba38e214525058b3e9044; 383 entries. The temporary write-enabled workflow was removed; permanent CI uses read-only permissions and blocks runtime high/critical findings or audit errors. Final candidate CI 47397583954 passed both Node 22/24 and blocking audit. Live RPC validation remains pending. A zero audit is not proof of application security.
