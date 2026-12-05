import { readFile } from 'node:fs/promises';
import { request } from './rpc';
import { rank } from './discovery';
const BASE='https://rpc.mahdiyari.info/hafsql';
type Param={name:string;in:string;required?:boolean;schema?:{type?:string;enum?:unknown[]}};
type Op={summary?:string;description?:string;parameters?:Param[]};
type Spec={paths:Record<string,{get?:Op;parameters?:Param[]}>;components?:{parameters?:Record<string,Param>;schemas?:Record<string,unknown>}};
let cache:Promise<Spec>|undefined;
let expires=0;
export function restEnabled(env:NodeJS.ProcessEnv=process.env){return env.HAFSQL_REST_ENABLED==='1';}
export async function hafSpec(){
 if(!restEnabled())throw Error('HAFSQL REST disabled: operator must set HAFSQL_REST_ENABLED=1');
 if(!cache||Date.now()>=expires){expires=Date.now()+300000;cache=(async()=>{const raw=process.env.HAFSQL_OPENAPI_PATH?await readFile(process.env.HAFSQL_OPENAPI_PATH,'utf8'):await request(BASE+'/openapi.json',undefined,10000000);if(raw.length>10000000)throw Error('OpenAPI too large');const spec=JSON.parse(raw);if(!spec.paths||typeof spec.paths!=='object'||Array.isArray(spec.paths))throw Error('Invalid HAFSQL OpenAPI');return spec as Spec;})().catch(e=>{cache=undefined;throw e;});}
 return cache;
}
function safePath(path:string){return /^\/[A-Za-z0-9_{}\-/]+$/.test(path)&&!path.includes('//')&&!path.includes('..');}
function parameters(spec:Spec,path:string){
 const item=spec.paths[path];if(!item?.get||!safePath(path))throw Error('Unknown or non-GET HAFSQL endpoint');
 const merged=new Map<string,Param>();
 for(const p of [...(item.parameters||[]),...(item.get.parameters||[])]){if(!p.name||!['path','query'].includes(p.in))throw Error('Unsupported or unresolved OpenAPI parameter');merged.set(p.in+':'+p.name,p);}
 return [...merged.values()];
}
export function listHafEndpoints(spec:Spec,query:string,limit:number){
 const candidates=Object.entries(spec.paths).filter(([path,item])=>safePath(path)&&item.get);
 return rank(candidates,query,([path,item])=>[path,item.get?.summary,item.get?.description].join(' '),limit).map(({item:[path,item]})=>({path,summary:(item.get?.summary||'').slice(0,180)}));
}
export function hafEndpoint(spec:Spec,path:string){return {path,summary:spec.paths[path]?.get?.summary,parameters:parameters(spec,path)};}
export function hafUrl(spec:Spec,path:string,args:Record<string,string|number|boolean>){
 const params=parameters(spec,path);let resolved=path;const query=new URLSearchParams();
 for(const key of Object.keys(args)){if(!params.some(p=>p.name===key))throw Error('Unknown parameter: '+key);}
 for(const p of params){
  const provided=Object.prototype.hasOwnProperty.call(args,p.name)?args[p.name]:undefined;const v=provided===undefined&&p.in==='query'&&p.schema?.type==='integer'&&/^(limit|page_size|page-size|count|per_page)$/i.test(p.name)?20:provided;if(v===undefined){if(p.required||p.in==='path')throw Error('Missing parameter: '+p.name);continue;}
  if(p.schema?.enum&&!p.schema.enum.includes(v))throw Error('Invalid enum: '+p.name);
  const type=p.schema?.type;if(type&&!['integer','number','boolean','string'].includes(type))throw Error('Unsupported parameter type: '+p.name);if(type==='integer'&&!(typeof v==='number'&&Number.isInteger(v))||type==='number'&&typeof v!=='number'||type==='boolean'&&typeof v!=='boolean'||type==='string'&&typeof v!=='string')throw Error('Wrong parameter type: '+p.name);
  if(/^(limit|page_size|page-size|count|per_page)$/i.test(p.name)&&(!Number.isInteger(Number(v))||Number(v)<1||Number(v)>100))throw Error('Page size must be 1–100');
  if(String(v).length>500)throw Error('Parameter too long');
  if(p.in==='path'){if(!/^[A-Za-z0-9_@.-]+$/.test(String(v))||['.','..'].includes(String(v)))throw Error('Unsafe path value');resolved=resolved.replace('{'+p.name+'}',encodeURIComponent(String(v)));}
  else query.set(p.name,String(v));
 }
 if(!/^\/[A-Za-z0-9_@.%\-/]+$/.test(resolved)||resolved.includes('//')||resolved.includes('..')||resolved.includes('{')||resolved.includes('}'))throw Error('Unresolved or unsafe path');
 const suffix=query.toString();
 // Some published descriptions include the /hafsql prefix in paths.
 const url=BASE+(resolved.startsWith('/hafsql/')?resolved.slice(7):resolved)+(suffix?'?'+suffix:'');
 return url;
}
export async function hafGet(path:string,args:Record<string,string|number|boolean>){return JSON.parse(await request(hafUrl(await hafSpec(),path,args),undefined,1000000));}
