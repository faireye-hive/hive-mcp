import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { ENGINE,rpc } from './rpc';
import { safe,username,symbol,limit,offset } from './common';
function engine(contract:string,table:string,query:object,limit:number,offset=0){return rpc(ENGINE,'find',{contract,table,query,limit,offset,indexes:[]});}
export function registerEngineTools(server:McpServer){
 server.tool('get_engine_tokens','List Hive Engine token definitions.',{symbol:symbol.optional(),limit,offset},({symbol,limit,offset})=>safe(()=>engine('tokens','tokens',symbol?{symbol}:{},limit,offset)));
 server.tool('get_engine_balances','Get Hive Engine balances including stake fields.',{account:username,symbol:symbol.optional(),limit,offset},({account,symbol,limit,offset})=>safe(()=>engine('tokens','balances',{account,...(symbol?{symbol}:{})},limit,offset)));
 server.tool('get_token_price','Get Hive Engine market metrics in SWAP.HIVE.',{symbol},({symbol})=>safe(()=>engine('market','metrics',{symbol},1)));
 server.tool('get_liquidity_pools','Get Hive Engine liquidity pools.',{tokenPair:z.string().regex(/^[A-Z0-9.]+:[A-Z0-9.]+$/).optional(),limit,offset},({tokenPair,limit,offset})=>safe(()=>engine('marketpools','pools',tokenPair?{tokenPair}:{},limit,offset)));
 server.tool('get_liquidity_positions','Get account liquidity positions.',{account:username,limit,offset},({account,limit,offset})=>safe(()=>engine('marketpools','liquidityPositions',{account},limit,offset)));
}
