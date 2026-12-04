// Sequential read-only routing. Never race or broadcast requests to all providers.
export const HIVE_NODES=['https://api.hive.blog/','https://api.deathwing.me/','https://api.openhive.network/'] as const;
export const ENGINE_CONTRACTS=['https://api.hive-engine.com/rpc/contracts','https://api.primersion.com/contracts'] as const;
export const ENGINE_BLOCKCHAIN=['https://api.hive-engine.com/rpc/blockchain'] as const;
export class RpcFailure extends Error {
 constructor(message:string,public readonly kind:'retry'|'unsupported'|'terminal'){super(message);}
}
type CacheEntry={text:string;expires:number;bytes:number};
type Health={attempts:number;successes:number;failures:number;unsupported:number;latencyMs:number|null;cooldownUntil:number};
type Caller=(url:string,method:string,params:unknown)=>Promise<unknown>;
export class ReadRouter {
 private cache=new Map<string,CacheEntry>();
 private pending=new Map<string,Promise<string>>();
 private health=new Map<string,Health>();
 private unsupported=new Map<string,number>();
 private bytes=0;
 private hits=0;private misses=0;private coalesced=0;private fallbacks=0;
 constructor(private readonly call:Caller,private readonly now=Date.now,private readonly maxBytes=4_000_000,private readonly ttl=10_000){}
 private stats(url:string){
  let h=this.health.get(url);if(!h){h={attempts:0,successes:0,failures:0,unsupported:0,latencyMs:null,cooldownUntil:0};this.health.set(url,h);}return h;
 }
 private key(urls:readonly string[],method:string,params:unknown){return JSON.stringify([urls[0],method,params]);}
 private remove(key:string){const e=this.cache.get(key);if(e){this.bytes-=e.bytes;this.cache.delete(key);}}
 private store(key:string,text:string){
  const bytes=Buffer.byteLength(key)+Buffer.byteLength(text);if(bytes>this.maxBytes||this.ttl<=0)return;
  this.remove(key);this.cache.set(key,{text,expires:this.now()+this.ttl,bytes});this.bytes+=bytes;
  while(this.bytes>this.maxBytes||this.cache.size>128){const first=this.cache.keys().next().value;if(first===undefined)break;this.remove(first);}
 }
 async read(urls:readonly string[],method:string,params:unknown){
  const key=this.key(urls,method,params);
  if(Buffer.byteLength(key)>64000)throw new RpcFailure('Request too large','terminal');
  const e=this.cache.get(key);
  if(e&&e.expires>this.now()){this.hits++;this.cache.delete(key);this.cache.set(key,e);return JSON.parse(e.text);}
  this.remove(key);const existing=this.pending.get(key);if(existing){this.coalesced++;return JSON.parse(await existing);}
  if(this.pending.size>=32)throw new RpcFailure('RPC concurrency limit exceeded','terminal');
  this.misses++;
  const job=this.execute(urls,method,params).then(value=>{const text=JSON.stringify(value);if(text===undefined)throw new RpcFailure('Missing RPC result','terminal');this.store(key,text);return text;}).finally(()=>this.pending.delete(key));
  this.pending.set(key,job);return JSON.parse(await job);
 }
 private async execute(urls:readonly string[],method:string,params:unknown){
  const now=this.now();
  for(const [key,until] of this.unsupported)if(until<=now)this.unsupported.delete(key);
  const candidates=urls.filter(u=>(this.unsupported.get(u+'|'+method)||0)<=now);
  const available=candidates.filter(u=>this.stats(u).cooldownUntil<=now);
  if(!available.length)throw new RpcFailure('No eligible RPC node; retry after cooldown','terminal');
  // Prefer previous success/latency without probing healthy alternatives.
  const ordered=[...available].sort((a,b)=>{
   const x=this.stats(a),y=this.stats(b);
   return (x.latencyMs??500)-(y.latencyMs??500);
  });
  let last:unknown;
  for(const [i,url] of ordered.slice(0,3).entries()){
   if(i)this.fallbacks++;
   const h=this.stats(url);h.attempts++;const start=this.now();
   try{const data=await this.call(url,method,params);h.successes++;const elapsed=Math.max(0,this.now()-start);h.latencyMs=h.latencyMs===null?elapsed:Math.round(h.latencyMs*.7+elapsed*.3);h.cooldownUntil=0;return data;}
   catch(err){last=err;h.failures++;if(!(err instanceof RpcFailure)||err.kind==='terminal')throw err;
    if(err.kind==='unsupported'){h.unsupported++;if(this.unsupported.size>=512)this.unsupported.delete(this.unsupported.keys().next().value!);this.unsupported.set(url+'|'+method,this.now()+300000);}
    else h.cooldownUntil=this.now()+15000;
   }
  }
  throw last||new RpcFailure('No compatible RPC node','terminal');
 }
 status(){for(const [key,e] of this.cache)if(e.expires<=this.now())this.remove(key);return {cache:{entries:this.cache.size,bytes:this.bytes,maxBytes:this.maxBytes,ttlMs:this.ttl,hits:this.hits,misses:this.misses,coalesced:this.coalesced},fallbacks:this.fallbacks,inFlight:this.pending.size,nodes:[...this.health].map(([url,h])=>({url,...h,coolingDown:h.cooldownUntil>this.now()}))};}
}
export function rpcCandidates(url:string,method:string):readonly string[]{
 const hiveRead=/^(condenser_api|database_api|account_history_api|block_api|bridge|rc_api|market_history_api|follow_api|tags_api|reputation_api|transaction_status_api|wallet_bridge_api|witness_api|proposal_api)\.(get_|find_|list_|is_|verify_|lookup_)[a-z0-9_]+$/.test(method)&&!/private|secret|key_for|sign_transaction|broadcast|debug/i.test(method);
 if(url===HIVE_NODES[0]&&(hiveRead||method==='bridge.account_notifications'))return HIVE_NODES;
 if(url===ENGINE_CONTRACTS[0]&&['find','findOne','getContract'].includes(method))return ENGINE_CONTRACTS;
 if(url===ENGINE_BLOCKCHAIN[0]&&['getTransactionInfo','getBlockInfo','getLatestBlockInfo','getBlockInfoByHiveBlock','getStatus'].includes(method))return ENGINE_BLOCKCHAIN;
 return [];
}
