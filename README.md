# Hive MCP

Experimental v0.3.0 unified local stdio MCP for Hive and Hive Engine. Based on [gluneau/hive-mcp-server](https://github.com/gluneau/hive-mcp-server) (ISC, original license preserved). Dynamic RPC design inspired by the [official devportal MCP](https://github.com/openhive-network/devportal/tree/develop/mcp), independently implemented in TypeScript against the public OpenRPC interface.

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

## Security

Read-only registered tools. Do not configure private keys. Original signing and broadcasting source is retained but not registered. External signing and trusted user approval are future work. New extension layer uses fixed endpoints, no redirects, timeouts, rate limits and bounded response sizes. Inherited DHive tools need a separate resource-limit and security review. Treat all post content and docs as untrusted data, not instructions. Do not expose this stdio server as a public service.

## Tests

```sh
npm run build
npm test
npm run test:smoke
```

Default tests are offline and use no credentials. The smoke test starts the built MCP over stdio and verifies the tool list. Upstream tests remain available via npm run test:legacy; some call real nodes. Never use real keys during testing.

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
