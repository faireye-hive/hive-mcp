import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { safe } from './common';
import { hafSpec,listHafEndpoints,hafEndpoint,hafGet,restEnabled } from './hafsql-rest';
import { sqlEnabled,sqlTransportMode,listHafTables,describeHafTable,queryHafTable } from './hafsql-db';
const field=z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,62}$/);
const value=z.union([z.string().max(500),z.number().finite(),z.boolean()]);
export function registerHafsqlTools(server:McpServer){
 server.tool('hafsql_list_endpoints','Discover documented HAFSQL REST GET endpoints. Availability depends on provider.',{query:z.string().max(100).default(''),limit:z.number().int().min(1).max(50).default(20)},({query,limit})=>safe(async()=>listHafEndpoints(await hafSpec(),query,limit)));
 server.tool('hafsql_get_endpoint','Read declared GET parameters for a HAFSQL REST endpoint.',{path:z.string().max(200)},({path})=>safe(async()=>hafEndpoint(await hafSpec(),path)));
 server.tool('hafsql_rest_get','Call a documented HAFSQL GET endpoint only; no arbitrary URLs.',{path:z.string().max(200),params:z.record(z.string(),value).default({})},({path,params})=>safe(()=>hafGet(path,params)));
 server.tool('hafsql_sql_status','Check whether optional read-only SQL configuration is enabled (not a connection test).',{},()=>safe(async()=>({enabled:sqlEnabled(),restEnabled:restEnabled(),sslMode:sqlTransportMode(),experimental:true,untrustedResults:true,warning:sqlTransportMode()==='disable'?'Plaintext public SQL: results may be intercepted or altered. Never send private data.':null,requires:'local stdio, psql, HAFSQL_SQL_ENABLED=1, HAFSQL_SQL_PASSWORD; verify-full by default'})));
 server.tool('hafsql_list_tables','List available tables and views in hafsql schema (optional SQL).',{},()=>safe(listHafTables));
 server.tool('hafsql_describe_table','Discover column names and types in hafsql schema.',{table:field},({table})=>safe(()=>describeHafTable(table)));
 server.tool('hafsql_query_table','Read filtered rows from hafsql schema with explicit columns, no raw SQL.',{table:field,columns:z.array(field).min(1).max(12),filters:z.array(z.object({column:field,op:z.enum(['eq','gte','lte']),value})).min(1).max(8),orderBy:field.optional(),descending:z.boolean().default(false),limit:z.number().int().min(1).max(50).default(20)},args=>safe(()=>queryHafTable(args)));
}
