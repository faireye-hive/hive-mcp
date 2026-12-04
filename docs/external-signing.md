# External signing boundary (0.7.0)

The MCP never approves, signs, broadcasts, or accepts signatures. Draft tools are opt-in and return a five-minute envelope containing exactly one operation, required authority, account, chain, and SHA-256 digest. This digest is an integrity checksum, not authentication, a Hive transaction ID, or evidence of human consent.

A trusted client, independent of model-callable tools, should:

1. Receive the entire draft envelope; reject truncated or expired output.
2. Load its own operator-controlled policy and verify the draft using verifyDraft from dist/security/drafts.js. Do not derive policy from model output.
3. Display the full operation, account, destination, amount, currency, memo, post content and authority as applicable. Render untrusted text literally, never as executable HTML.
4. Require a real user gesture and confirmation in the wallet. Do not interpret a chat message, model argument, or digest as approval.
5. Use a compatible external Hive wallet to construct a fresh transaction and sign/broadcast only after review. Check actual wallet/network/account before proceeding; prevent replay using consumed draft IDs in the trusted client. A wallet adapter and persistent replay ledger are not implemented in this release.
6. Return verified transaction status from the wallet or chain, never infer success from a draft.

No private keys in the MCP or logs. No arbitrary custom_json, authority change, owner-key operations, Hive Engine writes, or automatic retries of transactions. Draft transfer limits are per operation, not spending budgets. The user must verify balances and cumulative spending independently. Do not connect a real signing wallet until dependency audit and end-to-end review are completed.

Local inspection: `npm run review:draft -- draft.json` verifies the structure and policy and prints the full payload with escaped non-ASCII characters. It does not record approval, sign, broadcast or provide authorization to a wallet.
