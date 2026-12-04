import { z } from 'zod';
import { ENGINE,rpc } from './rpc';
export const ENGINE_CHAIN='https://api.hive-engine.com/rpc/blockchain';
export const contractName=z.string().min(1).max(64).regex(/^[A-Za-z0-9_]+$/);
export const tableName=z.string().min(1).max(100).regex(/^[A-Za-z0-9_.]+$/);
export const fieldName=z.string().min(1).max(100).regex(/^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*$/);
export const querySchema=z.record(z.string(),z.unknown()).default({});
export const projectionSchema=z.record(fieldName,z.union([z.literal(0),z.literal(1)])).optional();
export const indexesSchema=z.array(z.object({index:fieldName,descending:z.boolean()})).max(3).default([]);
export const pageLimit=z.number().int().min(1).max(100).default(20);
export const pageOffset=z.number().int().min(0).max(100000).default(0);
const operators=new Set(['$eq','$ne','$gt','$gte','$lt','$lte','$in','$nin','$exists','$and','$or','$not','$nor']);
const forbidden=new Set(['__proto__','constructor','prototype']);
export function validateQuery(query:unknown){
 let nodes=0;
 function visit(v:unknown,depth:number){
  if(++nodes>500||depth>8)throw Error('Query too complex');
  if(v===null||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return;
  if(typeof v==='string'){if(v.length>2000)throw Error('Query string too long');return;}
  if(Array.isArray(v)){if(v.length>50)throw Error('Query array too long');v.forEach(x=>visit(x,depth+1));return;}
  if(!v||typeof v!=='object')throw Error('Invalid query value');
  for(const [key,value] of Object.entries(v)){
   if(key.split('.').some(p=>forbidden.has(p))||key.startsWith('$')&&!operators.has(key)||!key.startsWith('$')&&!fieldName.safeParse(key).success)throw Error('Unsupported query key: '+key);
   visit(value,depth+1);
  }
 }
 if(!query||typeof query!=='object'||Array.isArray(query))throw Error('Query must be an object');
 visit(query,0);
}
export function validateFields(fields:string[]){
 if(fields.some(k=>k.split('.').some(p=>forbidden.has(p))))throw Error('Unsafe field');
}
export async function engineFind(contract:string,table:string,query:object,limit:number,offset=0,indexes:{index:string;descending:boolean}[]=[],project?:Record<string,0|1>){
 validateQuery(query);validateFields([...indexes.map(i=>i.index),...Object.keys(project||{})]);
 return rpc(ENGINE,'find',{contract,table,query,limit,offset,indexes,...(project?{project}:{})});
}
export async function engineFindOne(contract:string,table:string,query:object,project?:Record<string,0|1>){
 validateQuery(query);validateFields(Object.keys(project||{}));
 return rpc(ENGINE,'findOne',{contract,table,query,...(project?{project}:{})});
}
export async function enginePage(contract:string,table:string,query:object,limit:number,offset:number,indexes:{index:string;descending:boolean}[]=[],project?:Record<string,0|1>){
 const rows=await engineFind(contract,table,query,limit,offset,indexes,project);
 if(!Array.isArray(rows))throw Error('Unexpected find response');
 return {contract,table,offset,limit,returned:rows.length,nextOffset:rows.length===limit?offset+rows.length:null,rows};
}
export async function engineContract(name:string){
 const result=await rpc(ENGINE,'getContract',{name});
 if(!result||typeof result!=='object'||Array.isArray(result))throw Error('Contract not found: '+name);
 return result;
}
export function summarizeBlock(block:any,includeTransactions:boolean){
 if(block===null)return null;
 if(!block||typeof block!=='object')throw Error('Unexpected block response');
 const {transactions,virtualTransactions,...metadata}=block;
 return {...metadata,transactionCount:Array.isArray(transactions)?transactions.length:0,virtualTransactionCount:Array.isArray(virtualTransactions)?virtualTransactions.length:0,...(includeTransactions?{transactions,virtualTransactions}:{})};
}
