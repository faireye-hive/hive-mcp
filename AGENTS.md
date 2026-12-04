# Hive MCP contribution instructions

Before any work, read plano.md and estado.md. Check the current branch and CI results, and preserve tool compatibility unless a breaking change is explicitly agreed. Update plano.md and estado.md in the same delivery as code changes. Keep tests offline by default; never use real private keys or broadcast transactions during tests. Record observed validation separately from pending validation. Do not treat a pushed commit as a passing build.
