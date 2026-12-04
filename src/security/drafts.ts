import { createHash,randomUUID } from 'node:crypto';
import { z } from 'zod';
export const kinds=['vote','comment','post','transfer'] as const;
export type Kind=typeof kinds[number];
const account=z.string().min(3).max(16).refine(a=>a.split('.').every(p=>/^[a-z][a-z0-9-]+[a-z0-9]$/.test(p)),'Invalid Hive account');
const permlink=z.string().min(1).max(255).regex(/^[a-z0-9-]+$/);
const plain=(max:number)=>z.string().min(1).max(max).refine(s=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s),'Invalid control character');
const body=plain(12000);
const amount=z.string().regex(/^(?:0|[1-9]\d{0,9})\.\d{3}$/).refine(s=>BigInt(s.replace('.',''))>BigInt(0),'Amount must be positive');
export const voteInput=z.object({author:account,permlink,weight:z.number().int().min(-10000).max(10000)}).strict();
export const commentInput=z.object({parentAuthor:account,parentPermlink:permlink,permlink,body}).strict();
export const postInput=z.object({permlink,title:plain(255),body,tags:z.array(permlink.max(24)).min(1).max(5)}).strict();
export const transferInput=z.object({to:account,amount,currency:z.enum(['HIVE','HBD']),memo:z.string().max(256).refine(s=>!s.startsWith('#')&&!/[\u0000-\u001f\u007f]/.test(s),'Encrypted or control-character memo not supported').default('')}).strict();
export type DraftPolicy={enabled:boolean;actor?:string;allowed:Kind[];transferMax?:string;recipients:string[]};
export function readDraftPolicy(env:NodeJS.ProcessEnv=process.env):DraftPolicy{
 if(env.HIVE_MCP_DRAFTS!=='1')return {enabled:false,allowed:[],recipients:[]};
 const actor=account.parse(env.HIVE_MCP_DRAFT_ACCOUNT);
 const allowed=[...new Set((env.HIVE_MCP_DRAFT_OPERATIONS||'').split(',').filter(Boolean).map(x=>z.enum(kinds).parse(x.trim())))];
 const transferMax=env.HIVE_MCP_TRANSFER_MAX;
 const recipients=[...new Set((env.HIVE_MCP_TRANSFER_RECIPIENTS||'').split(',').filter(Boolean).map(x=>account.parse(x.trim())))];
 if(allowed.includes('transfer')){amount.parse(transferMax);if(!recipients.length)throw Error('Transfer requires explicit recipient allowlist');}
 return {enabled:true,actor,allowed,transferMax,recipients};
}
export function rejectKeyEnvironment(env:NodeJS.ProcessEnv=process.env){
 const names=['HIVE_POSTING_KEY','HIVE_ACTIVE_KEY','HIVE_MEMO_KEY','HIVE_OWNER_KEY','HIVE_PRIVATE_KEY','HIVE_MASTER_PASSWORD'];
 if(names.some(n=>!!env[n]))throw Error('Private Hive credentials must not be present in the MCP process. Remove key environment variables.');
}
export function operationFor(kind:Kind,input:unknown,policy:DraftPolicy){
 if(!policy.enabled||!policy.actor||!policy.allowed.includes(kind))throw Error('Draft operation not permitted by operator policy');
 const actor=account.parse(policy.actor);
 switch(kind){
  case 'vote':{const p=voteInput.parse(input);return {authority:'posting' as const,operation:['vote',{voter:actor,author:p.author,permlink:p.permlink,weight:p.weight}]};}
  case 'comment':{const p=commentInput.parse(input);return {authority:'posting' as const,operation:['comment',{parent_author:p.parentAuthor,parent_permlink:p.parentPermlink,author:actor,permlink:p.permlink,title:'',body:p.body,json_metadata:'{}'}]};}
  case 'post':{const p=postInput.parse(input);return {authority:'posting' as const,operation:['comment',{parent_author:'',parent_permlink:p.tags[0],author:actor,permlink:p.permlink,title:p.title,body:p.body,json_metadata:JSON.stringify({tags:[...new Set(p.tags)]})}]};}
  case 'transfer':{const p=transferInput.parse(input);const max=amount.parse(policy.transferMax);if(!policy.recipients.includes(p.to))throw Error('Recipient not permitted');if(BigInt(p.amount.replace('.',''))>BigInt(max.replace('.','')))throw Error('Amount exceeds per-draft limit');return {authority:'active' as const,operation:['transfer',{from:actor,to:p.to,amount:p.amount+' '+p.currency,memo:p.memo}]};}
 }
}
// Stable key ordering is used for integrity, not authentication or authorization.
export function canonical(value:unknown):string{
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical((value as Record<string,unknown>)[k])).join(',')+'}';
 const s=JSON.stringify(value);if(s===undefined)throw Error('Non-JSON value');return s;
}
export function digest(value:unknown){return createHash('sha256').update(canonical(value)).digest('hex');}
export function createDraft(kind:Kind,input:unknown,policy:DraftPolicy,now=Date.now()){
 const op=operationFor(kind,input,policy);
 const payload={format:'hive-mcp-draft-v1',id:randomUUID(),chain:'hive-mainnet',kind,account:policy.actor!,authority:op.authority,createdAt:new Date(now).toISOString(),expiresAt:new Date(now+300000).toISOString(),operations:[op.operation]};
 return {status:'draft_only',requiresExternalApproval:true, signed:false,broadcast:false,payload,sha256:digest(payload)};
}
// External clients can revalidate the exact operation against their own trusted policy.
export function verifyDraft(envelope:unknown,policy:DraftPolicy,now=Date.now()){
 const e=z.object({status:z.literal('draft_only'),requiresExternalApproval:z.literal(true),signed:z.literal(false),broadcast:z.literal(false),sha256:z.string().regex(/^[a-f0-9]{64}$/),payload:z.object({format:z.literal('hive-mcp-draft-v1'),id:z.string().uuid(),chain:z.literal('hive-mainnet'),kind:z.enum(kinds),account,authority:z.enum(['posting','active']),createdAt:z.string().datetime(),expiresAt:z.string().datetime(),operations:z.array(z.tuple([z.string(),z.record(z.string(),z.unknown())])).length(1)}).strict()}).strict().parse(envelope);
 const p=e.payload;const start=Date.parse(p.createdAt),end=Date.parse(p.expiresAt);
 if(start>now||end<=now||end-start!==300000)throw Error('Draft expired or invalid timestamp');
 if(p.account!==policy.actor||digest(p)!==e.sha256)throw Error('Draft integrity or account mismatch');
 const [name,o]=p.operations[0];let input:unknown;
 switch(p.kind){
  case 'vote':input={author:o.author,permlink:o.permlink,weight:o.weight};break;
  case 'comment':input={parentAuthor:o.parent_author,parentPermlink:o.parent_permlink,permlink:o.permlink,body:o.body};break;
  case 'post':{const meta=JSON.parse(String(o.json_metadata));input={permlink:o.permlink,title:o.title,body:o.body,tags:meta.tags};break;}
  case 'transfer':{const [a,c]=String(o.amount).split(' ');input={to:o.to,amount:a,currency:c,memo:o.memo};break;}
 }
 const expected=operationFor(p.kind,input,policy);
 if(name!==expected.operation[0]||p.authority!==expected.authority||canonical(p.operations)!==canonical([expected.operation]))throw Error('Unexpected operation payload');
 return p;
}
