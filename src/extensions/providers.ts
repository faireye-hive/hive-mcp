import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { safe } from './common';
import { rpcStatus,transportStatus } from './rpc';
import { restEnabled } from './hafsql-rest';
import { sqlEnabled,sqlTransportMode } from './hafsql-db';
import { HIVE_NODES,ENGINE_CONTRACTS,ENGINE_BLOCKCHAIN } from './router';
export const topics=['hive_account','hive_social','hive_history','engine_tokens','engine_market','engine_nfts','engine_blocks','indexed_history','sql_table'] as const;
export function queryRoute(topic:typeof topics[number],sql:boolean,rest=false){
 switch(topic){
  case 'hive_account':return {provider:'hive_rpc',tools:['get_hive_balances','get_hive_power','get_hive_rc']};
  case 'hive_social':return {provider:'hive_rpc',tools:['get_hive_account_posts','get_snaps_page','get_hive_community']};
  case 'hive_history':return {provider:'hive_rpc',tools:['get_account_history']};
  case 'engine_tokens':return {provider:'hive_engine',tools:['get_engine_tokens','get_engine_balances','engine_find']};
  case 'engine_market':return {provider:'hive_engine',tools:['get_token_price','get_engine_order_book','get_liquidity_pools']};
  case 'engine_nfts':return {provider:'hive_engine',tools:['get_engine_nft_collections','get_engine_nft_instances']};
  case 'engine_blocks':return {provider:'hive_engine',tools:['engine_get_block','engine_get_transaction']};
  case 'indexed_history':return {provider:'hafsql_rest',enabled:rest,tools:rest?['hafsql_list_endpoints','hafsql_get_endpoint','hafsql_rest_get']:[],alternative:sql?'hafsql_sql (only after matching table and columns)':null};
  case 'sql_table':return {provider:'hafsql_sql',enabled:sql,tools:sql?['hafsql_list_tables','hafsql_describe_table','hafsql_query_table']:[]};
 }
}
export function registerProviderTools(server:McpServer){
 server.tool('get_provider_status','Local observed RPC metrics, cache and provider configuration; no network probes.',{},()=>safe(async()=>({rpc:rpcStatus(),transport:transportStatus(),configured:{hive:HIVE_NODES,engineContracts:ENGINE_CONTRACTS,engineBlockchain:ENGINE_BLOCKCHAIN,hafsqlRest:restEnabled(),hafsqlSql:sqlEnabled(),hafsqlSqlMode:sqlTransportMode()},note:'Unobserved nodes are not verified. Legacy reads share RPC metrics; SQL metrics are separate.'})));
 server.tool('get_query_route','Choose provider and relevant tools for a query category without contacting APIs.',{topic:z.enum(topics)},({topic})=>safe(async()=>queryRoute(topic,sqlEnabled(),restEnabled())));
}
