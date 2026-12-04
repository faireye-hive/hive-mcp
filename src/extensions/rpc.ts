import { readFile } from 'node:fs/promises';
import { ReadRouter,RpcFailure,rpcCandidates } from './router';
export const NODE='https://api.hive.blog/';
export const ENGINE='https://api.hive-engine.com/rpc/contracts';
export const DOC='https://developers.hive.io';
type Method={name:string;summary?:string;description?:string;paramStructure?:string;params?:unknown;result?:unknown;examples?:unknown[]};
let catalog:Promise<Method[]>|undefined;
let catalogExpires=0;
let stamps:number[]=[];
let active=0;
export function transportStatus(){return {active,requestsLastMinute:stamps.filter(t=>Date.now()-t<60000).length,maxConcurrent:4,maxPerMinute:60};}
export async function request(url:string,payload?:unknown,max=2000000):Promise<string>{
 const now=Date.now();stamps=stamps.filter(t=>now-t<60000);if(stamps.length>=60)throw new RpcFailure('Rate limit exceeded','terminal');if(active>=4)throw new RpcFailure('HTTP concurrency limit exceeded','terminal');
 const body=payload===undefined?undefined:JSON.stringify(payload);if(body&&Buffer.byteLength(body)>64000)throw new RpcFailure('Request too large','terminal');
 active++;stamps.push(now);
 try{
 let res:globalThis.Response;
 try{res=await fetch(url,{method:body?'POST':'GET',body,headers:body?{'content-type':'application/json'}:undefined,redirect:'error',signal:AbortSignal.timeout(7000)});}catch(e){throw new RpcFailure('Network failure: '+(e instanceof Error?e.message:'request failed'),'retry');}
 if(!res.ok||!res.body){await res.body?.cancel().catch(()=>{});throw new RpcFailure('HTTP '+res.status,res.status===429||res.status>=500||res.status===408?'retry':'terminal');}
 const reader=res.body.getReader(),decoder=new TextDecoder();let size=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw new RpcFailure('Response too large','terminal');text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}
 catch(e){if(e instanceof RpcFailure)throw e;throw new RpcFailure('Response stream failed','retry');}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 }finally{active--;}
}
export async function methods(){
 if(!catalog||Date.now()>=catalogExpires){catalogExpires=Date.now()+300000;catalog=(async()=>{const raw=process.env.HIVE_OPENRPC_PATH?await readFile(process.env.HIVE_OPENRPC_PATH,'utf8'):await request(DOC+'/openrpc.json',undefined,20000000);if(raw.length>20000000)throw Error('OpenRPC catalog too large');const data=JSON.parse(raw);if(!Array.isArray(data.methods))throw Error('Invalid catalog');return data.methods.filter((m:Method)=>typeof m?.name==='string') as Method[];})().catch(e=>{catalog=undefined;throw e;});}
 return catalog;
}
export function isReadMethod(name:string){
 return /^(condenser_api|database_api|account_history_api|block_api|bridge|rc_api|market_history_api|follow_api|tags_api|reputation_api|transaction_status_api|wallet_bridge_api|witness_api|proposal_api)\.(get_|find_|list_|is_|verify_|lookup_)[a-z0-9_]+$/.test(name)&&!/private|secret|key_for|sign_transaction|broadcast|debug/i.test(name);
}
async function rpcOnce(url:string,method:string,params:unknown){
 let raw:any;
 try{raw=JSON.parse(await request(url,{jsonrpc:'2.0',id:1,method,params}));}catch(e){if(e instanceof SyntaxError)throw new RpcFailure('Invalid JSON-RPC response','retry');
  // A public, unauthenticated RPC provider can refuse a request. Do not retry that host or alter credentials; allow the router to choose an independently operated configured public alternative.
  if(e instanceof RpcFailure&&e.message==='HTTP 403')throw new RpcFailure('HTTP 403 (provider refused request)','retry');throw e;}
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||(raw.id!==undefined&&raw.id!==1)||(raw.jsonrpc!==undefined&&raw.jsonrpc!=='2.0')||(Object.prototype.hasOwnProperty.call(raw,'result')&&Object.prototype.hasOwnProperty.call(raw,'error')))throw new RpcFailure('Invalid RPC response','retry');
 if(raw.error){const code=raw.error.code;const message=JSON.stringify(raw.error).slice(0,1000);throw new RpcFailure(message,code===-32601?'unsupported':code===-32603?'retry':'terminal');}
 if(!Object.prototype.hasOwnProperty.call(raw,'result'))throw new RpcFailure('Missing RPC result','retry');return raw.result;
}
const router=new ReadRouter(rpcOnce,Date.now,4000000,process.env.HIVE_MCP_CACHE==='0'?0:10000);
export function rpcStatus(){return router.status();}
export async function rpc(url:string,method:string,params:unknown){
 const candidates=rpcCandidates(url,method);
 // Unknown calls are rejected; the generic tool also validates against OpenRPC.
 if(!candidates.length)throw new RpcFailure('Unknown or blocked read RPC method','terminal');
 return router.read(candidates,method,params);
}
