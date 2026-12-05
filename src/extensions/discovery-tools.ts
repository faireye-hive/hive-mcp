import { McpServer,ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { safe } from './common';
import { sqlEnabled } from './hafsql-db';
import { searchTools,toolCatalog } from './discovery';
import { methods,isReadMethod } from './rpc';
import { hafSpec,listHafEndpoints,hafEndpoint,restEnabled } from './hafsql-rest';
import { boundedJson } from '../utils/response';
import { engineCatalog } from './engine-catalog';
import { readDraftPolicy } from '../security/drafts';
import { monitoringEnabled } from './monitoring';
import { describeMethod } from './openrpc-schema';
const provider=z.enum(['hive_rpc','hive_engine','hafsql_rest','hafsql_sql','local']);
function resource(uri:URL,data:unknown){return {_meta:{'hive-mcp/trust':'untrusted-data','hive-mcp/render':'text-only'},contents:[{uri:uri.href,mimeType:'application/json',text:boundedJson(data)}]};}
export function registerDiscoveryTools(server:McpServer){
 const draftPolicy=readDraftPolicy();
 const allowed=draftPolicy.enabled?draftPolicy.allowed:[];
 server.tool('search_tools','Search local tool descriptions and Portuguese/English aliases without contacting providers.',{query:z.string().max(300).default(''),provider:provider.optional(),limit:z.number().int().min(1).max(20).default(5)},({query,provider,limit})=>safe(async()=>searchTools(query,provider,limit,sqlEnabled(),allowed,monitoringEnabled(),restEnabled())));
 server.tool('suggest_tools','Rank relevant read, permitted draft-only and enabled local monitoring tools for a natural-language request. No tool is executed.',{query:z.string().min(1).max(300),limit:z.number().int().min(1).max(10).default(3)},({query,limit})=>safe(async()=>({matches:searchTools(query,undefined,limit,sqlEnabled(),allowed,monitoringEnabled(),restEnabled()),heuristic:true,executed:false})));
 server.resource('tool-catalog','hive://tools/catalog',async uri=>resource(uri,toolCatalog.map(({name,provider,description})=>({name,provider,description,...(provider==='hafsql_rest'?{enabled:restEnabled()}:provider==='hafsql_sql'&&name!=='hafsql_sql_status'?{enabled:sqlEnabled()}:{})}))));
 server.resource('openrpc-summary','hive://schema/openrpc',async uri=>{const all=await methods();const allowed=all.filter(m=>isReadMethod(m.name));const counts:Record<string,number>={};for(const m of allowed){const ns=m.name.split('.')[0];counts[ns]=(counts[ns]||0)+1;}return resource(uri,{source:'official OpenRPC or operator snapshot',total:all.length,allowed:allowed.length,apis:counts});});
 server.resource('method-schema',new ResourceTemplate('hive://method/{name}',{list:undefined}),async(uri,variables)=>{const name=String(variables.name);const found=(await methods()).find(m=>m.name===name&&isReadMethod(m.name));if(!found)throw Error('Unknown or blocked method');return resource(uri,describeMethod(found));});
 server.resource('engine-contracts','hive://engine/contracts',async uri=>resource(uri,{live:false,contracts:engineCatalog}));
 server.resource('hafsql-summary','hive://schema/hafsql',async uri=>{const spec=await hafSpec();return resource(uri,{source:'HAFSQL OpenAPI or operator snapshot',totalPaths:Object.keys(spec.paths).length,endpoints:listHafEndpoints(spec,'',50)});});
}
