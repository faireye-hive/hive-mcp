import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { successText,errorResponse } from '../utils/response';
import { NODE,DOC,request,methods,isReadMethod,rpc } from './rpc';
import { findMethods,describeMethod,validateRpcParams } from './openrpc-schema';
import { safe,limit } from './common';
export function registerOpenRpcTools(server:McpServer){
 server.tool('list_methods','Search the official Hive OpenRPC read-only catalog.',{query:z.string().max(200).default(''),api:z.string().max(80).optional(),limit},({query,api,limit})=>safe(async()=> findMethods(await methods(),query,api,limit)));
 server.tool('get_method_schema','Get official RPC parameters and example.',{method:z.string().max(160)},({method})=>safe(async()=>{const found=(await methods()).find(m=>m.name===method&&isReadMethod(m.name));if(!found)throw Error('Unknown or blocked method');return describeMethod(found);}));
 server.tool('hive_rpc_call','Call a catalogued read-only Hive method.',{method:z.string().max(160),params:z.union([z.array(z.unknown()),z.record(z.string(),z.unknown())]).optional()},({method,params})=>safe(async()=>{const found=(await methods()).find(m=>m.name===method);if(!found||!isReadMethod(method))throw Error('Unknown or blocked method');const actual=validateRpcParams(found,params);return rpc(NODE,method,actual);}));
 server.tool('fetch_doc_page','Read official Hive developer docs.',{path:z.string().max(400)},async({path})=>{try{if(!path.startsWith('/')||path.startsWith('//')||path.includes('\\'))throw Error('Expected relative documentation path');const url=new URL(path,DOC);if(url.origin!==DOC)throw Error('Blocked host');const html=await request(url.href);return successText(html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,20000));}catch(e){return errorResponse(String(e));}});
}
