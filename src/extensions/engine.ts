import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { rpc } from './rpc';
import { safe,username,symbol,limit,offset } from './common';
import { searchContracts,contractTables } from './engine-catalog';
import { ENGINE_CHAIN,engineFind,engineFindOne,enginePage,engineContract,contractName,tableName,querySchema,projectionSchema,indexesSchema,pageLimit,pageOffset,summarizeBlock } from './engine-query';

const blockNumber=z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const includeTransactions=z.boolean().default(false);
const optionalAccount=username.optional();
const nftSymbol=z.string().min(1).max(20).regex(/^[A-Z]+$/);

export function registerEngineTools(server:McpServer){
 // Preserve legacy tools and array responses.
 server.tool('get_engine_tokens','List Hive Engine token definitions.',{symbol:symbol.optional(),limit,offset},({symbol,limit,offset})=>safe(()=>engineFind('tokens','tokens',symbol?{symbol}:{},limit,offset)));
 server.tool('get_engine_balances','Get Hive Engine balances including stake fields.',{account:username,symbol:symbol.optional(),limit,offset},({account,symbol,limit,offset})=>safe(()=>engineFind('tokens','balances',{account,...(symbol?{symbol}:{})},limit,offset)));
 server.tool('get_token_price','Get Hive Engine market metrics in SWAP.HIVE.',{symbol},({symbol})=>safe(()=>engineFind('market','metrics',{symbol},1)));
 server.tool('get_liquidity_pools','Get Hive Engine liquidity pools.',{tokenPair:z.string().regex(/^[A-Z0-9.]+:[A-Z0-9.]+$/).optional(),limit,offset},({tokenPair,limit,offset})=>safe(()=>engineFind('marketpools','pools',tokenPair?{tokenPair}:{},limit,offset)));
 server.tool('get_liquidity_positions','Get account liquidity positions.',{account:username,limit,offset},({account,limit,offset})=>safe(()=>engineFind('marketpools','liquidityPositions',{account},limit,offset)));

 server.tool('engine_list_contracts','Search the documented reference contract index; not a live inventory.',{query:z.string().max(100).default('')},({query})=>safe(async()=>({source:'hive-engine/hivesmartcontracts-wiki/Contract-Action-Index.md',live:false,contracts:searchContracts(query)})));
 server.tool('engine_get_contract','Read deployed contract metadata, excluding source code.',{name:contractName},({name})=>safe(async()=>{const c=await engineContract(name);return {name:c.name,owner:c.owner,version:c.version,tables:contractTables(name,c.tables)};}));
 server.tool('engine_list_tables','Discover tables of a deployed contract from live getContract metadata.',{name:contractName},({name})=>safe(async()=>{const c=await engineContract(name);return {contract:name,tables:contractTables(name,c.tables)};}));
 server.tool('engine_find','Read a page from any Hive Engine contract table. Use supported Mongo-style filters, optional indexes and 0/1 projection.',{contract:contractName,table:tableName,query:querySchema,limit:pageLimit,offset:pageOffset,indexes:indexesSchema,project:projectionSchema},({contract,table,query,limit,offset,indexes,project})=>safe(()=>enginePage(contract,table,query,limit,offset,indexes,project)));
 server.tool('engine_find_one','Read one matching contract table row or null.',{contract:contractName,table:tableName,query:querySchema,project:projectionSchema},({contract,table,query,project})=>safe(()=>engineFindOne(contract,table,query,project)));
 server.tool('engine_get_transaction','Read a sidechain transaction by transaction ID, including logs.',{txid:z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/)},({txid})=>safe(()=>rpc(ENGINE_CHAIN,'getTransactionInfo',{txid})));
 server.tool('engine_get_block','Read a Hive Engine block by sidechain block number.',{blockNumber,includeTransactions},({blockNumber,includeTransactions})=>safe(async()=>summarizeBlock(await rpc(ENGINE_CHAIN,'getBlockInfo',{blockNumber}),includeTransactions)));
 server.tool('engine_get_latest_block','Read latest sidechain block metadata.',{includeTransactions},({includeTransactions})=>safe(async()=>summarizeBlock(await rpc(ENGINE_CHAIN,'getLatestBlockInfo',{}),includeTransactions)));
 server.tool('engine_get_block_by_hive','Find sidechain block by referenced Hive block number.',{hiveBlockNumber:blockNumber,includeTransactions},({hiveBlockNumber,includeTransactions})=>safe(async()=>summarizeBlock(await rpc(ENGINE_CHAIN,'getBlockInfoByHiveBlock',{hiveBlockNumber}),includeTransactions)));
 server.tool('engine_get_status','Read Hive Engine node status and disabled RPC methods.',{},()=>safe(()=>rpc(ENGINE_CHAIN,'getStatus',{})));

 server.tool('get_engine_order_book','Read buy or sell orders sorted by price; prices are in SWAP.HIVE.',{symbol,side:z.enum(['buy','sell']),limit:pageLimit,offset:pageOffset},({symbol,side,limit,offset})=>safe(()=>enginePage('market',side==='buy'?'buyBook':'sellBook',{symbol},limit,offset,[{index:'priceDec',descending:side==='buy'}])));
 server.tool('get_engine_trades','Read recent trades for a token; contract history is limited to about 24 hours.',{symbol,limit:pageLimit,offset:pageOffset},({symbol,limit,offset})=>safe(()=>enginePage('market','tradesHistory',{symbol},limit,offset,[{index:'_id',descending:true}])));
 server.tool('get_engine_delegations','Read incoming or outgoing token delegations.',{account:username,symbol:symbol.optional(),direction:z.enum(['incoming','outgoing']).default('outgoing'),limit:pageLimit,offset:pageOffset},({account,symbol,direction,limit,offset})=>safe(()=>enginePage('tokens','delegations',{[direction==='incoming'?'to':'from']:account,...(symbol?{symbol}:{})},limit,offset)));
 server.tool('get_engine_pending_unstakes','Read pending token unstaking records.',{account:username,symbol:symbol.optional(),limit:pageLimit,offset:pageOffset},({account,symbol,limit,offset})=>safe(()=>enginePage('tokens','pendingUnstakes',{account,...(symbol?{symbol}:{})},limit,offset)));
 server.tool('get_engine_pending_undelegations','Read pending token undelegation cooldowns.',{account:username,symbol:symbol.optional(),limit:pageLimit,offset:pageOffset},({account,symbol,limit,offset})=>safe(()=>enginePage('tokens','pendingUndelegations',{account,...(symbol?{symbol}:{})},limit,offset)));
 server.tool('get_engine_nft_collections','Read NFT collection definitions.',{symbol:nftSymbol.optional(),limit:pageLimit,offset:pageOffset},({symbol,limit,offset})=>safe(()=>enginePage('nft','nfts',symbol?{symbol}:{},limit,offset)));
 server.tool('get_engine_nft_instances','Read NFT instances of a specific collection, optionally owned by a Hive account.',{symbol:nftSymbol,account:optionalAccount,limit:pageLimit,offset:pageOffset},({symbol,account,limit,offset})=>safe(()=>enginePage('nft',symbol+'instances',account?{account,ownedBy:'u'}:{},limit,offset)));
}
