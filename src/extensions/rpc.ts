import { readFile } from 'node:fs/promises';
export const NODE='https://api.hive.blog/';
export const ENGINE='https://api.hive-engine.com/rpc/contracts';
export const DOC='https://developers.hive.io';
type Method={name:string;summary?:string;description?:string;paramStructure?:string;params?:unknown;result?:unknown;examples?:unknown[]};
let catalog:Promise<Method[]>|undefined;
let stamps:number[]=[];
export async function request(url:string,payload?:unknown,max=2000000):Promise<string>{
 const now=Date.now();stamps=stamps.filter(t=>now-t<60000);if(stamps.length>=60)throw Error('Rate limit exceeded');stamps.push(now);
 const body=payload===undefined?undefined:JSON.stringify(payload);if(body&&body.length>64000)throw Error('Request too large');
 const res=await fetch(url,{method:body?'POST':'GET',body,headers:body?{'content-type':'application/json'}:undefined,redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!res.ok||!res.body)throw Error('HTTP '+res.status);
 const reader=res.body.getReader(),decoder=new TextDecoder();let size=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('Response too large');text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export async function methods(){
 if(!catalog)catalog=(async()=>{const raw=process.env.HIVE_OPENRPC_PATH?await readFile(process.env.HIVE_OPENRPC_PATH,'utf8'):await request(DOC+'/openrpc.json',undefined,20000000);const data=JSON.parse(raw);if(!Array.isArray(data.methods))throw Error('Invalid catalog');return data.methods.filter((m:Method)=>typeof m?.name==='string') as Method[];})().catch(e=>{catalog=undefined;throw e;});
 return catalog;
}
export function isReadMethod(name:string){
 return /^(condenser_api|database_api|account_history_api|block_api|bridge|rc_api|market_history_api|follow_api|tags_api|reputation_api|transaction_status_api|wallet_bridge_api|witness_api|proposal_api)\.(get_|find_|list_|is_|verify_|lookup_)[a-z0-9_]+$/.test(name)&&!/private|secret|key_for|sign_transaction|broadcast|debug/i.test(name);
}
export async function rpc(url:string,method:string,params:unknown){
 const raw=JSON.parse(await request(url,{jsonrpc:'2.0',id:1,method,params}));if(raw.error)throw Error(JSON.stringify(raw.error).slice(0,1000));if(!Object.prototype.hasOwnProperty.call(raw,'result'))throw Error('Missing RPC result');return raw.result;
}
