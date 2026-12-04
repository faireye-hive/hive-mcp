import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { NODE,rpc } from './rpc';
import { safe,username,limit } from './common';
export function registerSocialTools(server:McpServer){
 server.tool('get_latest_replies','Get direct replies, newest or highest vote count first.',{author:username,permlink:z.string().min(1).max(256),sort:z.enum(['latest','votes']).default('latest'),limit},({author,permlink,sort,limit})=>safe(async()=>compactReplies(await rpc(NODE,'condenser_api.get_content_replies',[author,permlink]),sort,limit)));
 server.tool('get_latest_snaps','Find latest peak.snaps container and direct replies.',{sort:z.enum(['latest','votes']).default('latest'),limit},({sort,limit})=>safe(async()=>{const posts=await rpc(NODE,'bridge.get_account_posts',{account:'peak.snaps',sort:'posts',limit:5});if(!Array.isArray(posts))throw Error('Unexpected account posts result');const post=[...posts].filter((p:any)=>p.author==='peak.snaps'&&typeof p.permlink==='string').sort((a,b)=>String(b.created).localeCompare(String(a.created)))[0];if(!post)throw Error('No snaps container found');const replies=await rpc(NODE,'condenser_api.get_content_replies',[post.author,post.permlink]);const selected=compactReplies(replies,sort,limit);return {author:post.author,permlink:post.permlink,totalDirectReplies:replies.length,returned:selected.length,replies:selected};}));
}
export function compactReplies(replies:unknown,sort:'latest'|'votes',limit:number){
 if(!Array.isArray(replies))throw Error('Unexpected replies result');
 if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid reply limit');
 const rows=replies.filter(r=>r&&typeof r==='object'&&typeof r.author==='string'&&typeof r.permlink==='string');
 const votes=(r:any)=>Number.isFinite(Number(r.net_votes))?Number(r.net_votes):0;
 const latest=(a:any,b:any)=>String(b.created||'').localeCompare(String(a.created||''));
 return [...rows].sort((a,b)=>sort==='votes'?votes(b)-votes(a)||latest(a,b):latest(a,b)).slice(0,limit).map(r=>({author:r.author,permlink:r.permlink,created:r.created,votes:votes(r),body:String(r.body||'').slice(0,1000)}));
}
