import { isReadMethod } from './rpc';
import { rank } from './discovery';
export type RpcMethod={name:string;summary?:string;description?:string;paramStructure?:string;params?:unknown;result?:unknown;examples?:unknown[]};
type Descriptor={name?:string;required?:boolean;schema?:Record<string,unknown>};
export function describeMethod(m:RpcMethod){return {name:m.name,summary:(m.summary||'').slice(0,300),description:(m.description||'').slice(0,1500),paramStructure:m.paramStructure||null,params:m.params||[],result:m.result||null,examples:m.examples?.slice(0,1)||[]};}
export function findMethods(all:RpcMethod[],query:string,api:string|undefined,limit:number){
 const filtered=all.filter(m=>isReadMethod(m.name)&&(!api||m.name.startsWith(api+'.')));
 return rank(filtered,query,m=>[m.name,m.summary,m.description].join(' '),limit).map(({item:m})=>({name:m.name,summary:(m.summary||m.description||'').slice(0,180)}));
}
function checkValue(value:unknown,schema:Record<string,unknown>|undefined,name:string){
 if(!schema||typeof schema!=='object'||schema.$ref||schema.oneOf||schema.anyOf||schema.allOf)return;
 const t=schema.type;
 const ok=t==='string'?typeof value==='string':t==='integer'?typeof value==='number'&&Number.isInteger(value):t==='number'?typeof value==='number'&&Number.isFinite(value):t==='boolean'?typeof value==='boolean':t==='array'?Array.isArray(value):t==='object'?!!value&&typeof value==='object'&&!Array.isArray(value):t==='null'?value===null:true;
 if(!ok)throw Error('Wrong parameter type: '+name);
 if(Array.isArray(schema.enum)&&!schema.enum.includes(value))throw Error('Invalid parameter enum: '+name);
}
export function validateRpcParams(method:RpcMethod,params:unknown){
 const positional=method.paramStructure==='by-position'||(!method.paramStructure&&method.name.startsWith('condenser_api.'));
 const actual=params??(positional?[]:{});
 if(positional&&!Array.isArray(actual)||method.paramStructure==='by-name'&&Array.isArray(actual))throw Error('Wrong parameter structure');
 if(!actual||typeof actual!=='object')throw Error('Expected JSON array or object');
 const descriptors=Array.isArray(method.params)?method.params as Descriptor[]:[];
 // Descriptors are inferred from examples; only validate explicitly declared fields.
 if(Array.isArray(actual)){
  for(const [i,d] of descriptors.entries()){if(actual[i]===undefined&&d.required===true)throw Error('Missing parameter: '+(d.name||i));if(actual[i]!==undefined)checkValue(actual[i],d.schema,d.name||String(i));}
 }else{
  const obj=actual as Record<string,unknown>;
  for(const d of descriptors){if(!d.name)continue;const present=Object.prototype.hasOwnProperty.call(obj,d.name);if(!present&&d.required===true)throw Error('Missing parameter: '+d.name);if(present)checkValue(obj[d.name],d.schema,d.name);}
 }
 return actual;
}
