# Monitoring v0.8.0

## Provider mappings

- Price: market.metrics.lastPrice, SWAP.HIVE per token (last traded, not executable quote).
- Pools: marketpools.pools baseQuantity and quoteQuantity, percentage change in either reserve.
- Posts: bridge.get_account_posts sort=posts, 50 records.
- Mentions: bridge.account_notifications, latest 50 notifications, filter type mention.
- Transfers: condenser_api.get_account_history, latest 100/101 operations, native transfer only; memo excluded.
- Snaps: latest peak.snaps container, direct replies, up to 500 identities, upstream RPC size limit applies.

References: https://developers.hive.io/apidefinitions/bridge.html and https://github.com/hive-engine/hivesmartcontracts-wiki. Live provider validation remains pending.

## Local operation

Monitoring is disabled unless HIVE_MCP_MONITOR=1. No watchers are created on fresh startup. With opt-in, the model-callable create/remove tools modify only the local watch configuration. The operator is responsible for limiting account/market scopes and consenting to local storage. Never store keys, memos or full bodies in the queue. File system is operator-controlled, not a multi-tenant boundary. Restrict access to state directory; stop MCP before manually deleting state. Single writer lock prevents concurrent instances; after abnormal termination remove stale lock only after checking ownership/process status.

Client polls get_watch_events and stores nextSeq. No push, no acknowledgement or automatic execution; event processing is the client's responsibility. Retained events have monotonic local sequence, detection time, watcher ID, type and compact data. Queue retains 200 events; dropped count and historyGap make eviction visible. A full source window without overlap can emit possible_gap; this is not comprehensive gap detection. Source polling is best effort, with no exact-once guarantee, no irreversible-block confirmation, and finite deduplication history. Price calculations use JS floating-point for approximate alert thresholds, not accounting or execution.

Scheduler is not a service independent of the MCP client. When process is stopped no monitoring occurs. On restart due watches run again without claiming full historical recovery. No transaction, signature or wallet integration.
