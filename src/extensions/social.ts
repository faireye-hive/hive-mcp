import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { NODE,rpc } from './rpc';
import { safe,username,limit } from './common';
export function registerSocialTools(server:McpServer){
 server.tool('get_latest_replies','Get direct replies, newest or highest vote count first.',{author:username,permlink:z.string().min(1).max(256),sort:z.enum(['latest','votes']).default('latest'),limit},({author,permlink,sort,limit})=>safe(async()=>compactReplies(await rpc(NODE,'condenser_api.get_content_replies',[author,permlink]),sort,limit)));
 server.tool('get_latest_snaps','Find latest peak.snaps container and direct replies.',{sort:z.enum(['latest','votes']).default('latest'),limit},({sort,limit})=>safe(async()=>{const posts=await rpc(NODE,'bridge.get_account_posts',{account:'peak.snaps',sort:'posts',limit:5});if(!Array.isArray(posts))throw Error('Unexpected account posts result');const post=[...posts].filter((p:any)=>p.author==='peak.snaps'&&typeof p.permlink==='string').sort((a,b)=>String(b.created).localeCompare(String(a.created)))[0];if(!post)throw Error('No snaps container found');const replies=await rpc(NODE,'condenser_api.get_content_replies',[post.author,post.permlink]);const selected=compactReplies(replies,sort,limit);return {author:post.author,permlink:post.permlink,totalDirectReplies:replies.length,returned:selected.length,replies:selected};}));
 server.tool('get_hive_profile','Public Hive profile and social statistics.',{account:username},({account})=>safe(()=>rpc(NODE,'bridge.get_profile',{account})));
 server.tool('get_hive_followers','Page of followers using compatibility RPC; start is an inclusive cursor.',{account:username,start:username.optional(),limit},({account,start,limit})=>safe(()=>rpc(NODE,'condenser_api.get_followers',[account,start||'','blog',limit])));
 server.tool('get_hive_following','Page of followed accounts using compatibility RPC; start is an inclusive cursor.',{account:username,start:username.optional(),limit},({account,start,limit})=>safe(()=>rpc(NODE,'condenser_api.get_following',[account,start||'','blog',limit])));
 server.tool('get_hive_community','Get community information.',{name:community},({name})=>safe(()=>rpc(NODE,'bridge.get_community',{name})));
 server.tool('list_hive_communities','Search communities by name or topic.',{query:z.string().max(100).default(''),last:community.optional(),limit},({query,last,limit})=>safe(()=>rpc(NODE,'bridge.list_communities',{query,last:last||'',limit,sort:'rank'})));
 server.tool('get_community_subscribers','Page community subscribers.',{community,last:username.optional(),limit},({community,last,limit})=>safe(()=>rpc(NODE,'bridge.list_subscribers',{community,last:last||'',limit})));
 server.tool('get_hive_subscriptions','List communities an account subscribes to.',{account:username},({account})=>safe(()=>rpc(NODE,'bridge.list_all_subscriptions',{account})));
 server.tool('get_community_posts','Ranked community posts with a cursor pair.',{community,sort:z.enum(['trending','hot','created']).default('created'),startAuthor:username.optional(),startPermlink:permlink.optional(),limit},({community,sort,startAuthor,startPermlink,limit})=>safe(async()=>compactPosts(await rpc(NODE,'bridge.get_ranked_posts',{tag:community,sort,limit,...cursor(startAuthor,startPermlink)}))));
 server.tool('get_hive_account_posts','Public account posts, feed, comments or replies with a cursor pair.',{account:username,sort:z.enum(['posts','blog','feed','comments','replies','payout']).default('posts'),startAuthor:username.optional(),startPermlink:permlink.optional(),limit},({account,sort,startAuthor,startPermlink,limit})=>safe(async()=>compactPosts(await rpc(NODE,'bridge.get_account_posts',{account,sort,limit,...cursor(startAuthor,startPermlink)}))));
 server.tool('get_hive_notifications','Recent public account notifications; optional type filter applies to the returned recent window.',{account:username,type:z.enum(['reply','mention','vote','follow','reblog','subscribe']).optional(),limit},({account,type,limit})=>safe(async()=>{const rows=await rpc(NODE,'bridge.account_notifications',{account,limit:50});if(!Array.isArray(rows))throw Error('Unexpected notifications');return {scanned:rows.length,notifications:rows.filter(r=>!type||r.type===type).slice(0,limit)};}));
 server.tool('get_hive_discussion','Flattened thread from a post; returns a bounded slice of comments.',{author:username,permlink,offset:z.number().int().min(0).max(10000).default(0),limit},({author,permlink,offset,limit})=>safe(async()=>{const result=await rpc(NODE,'bridge.get_discussion',{author,permlink});if(!result||typeof result!=='object')throw Error('Unexpected discussion');const rows=Object.values(result);return {total:rows.length,offset,rows:compactPosts(rows.slice(offset,offset+limit)),nextOffset:offset+limit<rows.length?offset+limit:null};}));
 server.tool('get_snaps_page','Get a page of direct replies on a peak.snaps container. Specify permlink to keep pages on the same container.',{permlink:permlink.optional(),sort:z.enum(['latest','votes']).default('latest'),offset:z.number().int().min(0).max(10000).default(0),limit:z.number().int().min(1).max(20).default(10)},({permlink,sort,offset,limit})=>safe(async()=>{let chosen=permlink;if(!chosen){const posts=await rpc(NODE,'bridge.get_account_posts',{account:'peak.snaps',sort:'posts',limit:5});if(!Array.isArray(posts))throw Error('Unexpected posts');chosen=posts.filter(p=>p.author==='peak.snaps'&&typeof p.permlink==='string').sort((a,b)=>String(b.created).localeCompare(String(a.created)))[0]?.permlink;}if(!chosen)throw Error('No snaps container found');const rows=await rpc(NODE,'condenser_api.get_content_replies',['peak.snaps',chosen]);const sorted=rankReplies(rows,sort);const replies=sorted.slice(offset,offset+limit).map(r=>replySummary(r,600));return {author:'peak.snaps',permlink:chosen,total:sorted.length,offset,returned:replies.length,nextOffset:offset+limit<sorted.length?offset+limit:null,replies};}));
}
const community=z.string().regex(/^hive-\d+$/);
const permlink=z.string().min(1).max(256);
function cursor(author?:string,permlink?:string){if(!!author!==!!permlink)throw Error('Provide both cursor fields');return author&&permlink?{start_author:author,start_permlink:permlink}:{};}
export function compactPosts(rows:unknown){
 if(!Array.isArray(rows))throw Error('Unexpected posts');
 return rows.filter(r=>r&&typeof r.author==='string'&&typeof r.permlink==='string').map(r=>({author:r.author,permlink:r.permlink,title:String(r.title||'').slice(0,200),created:r.created,parent_author:r.parent_author,parent_permlink:r.parent_permlink,body:String(r.body||'').slice(0,600),votes:r.stats?.total_votes??r.net_votes,payout:r.payout??r.pending_payout_value,community:r.community}));
}
export function compactReplies(replies:unknown,sort:'latest'|'votes',limit:number){
 if(!Array.isArray(replies))throw Error('Unexpected replies result');
 if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid reply limit');
 return rankReplies(replies,sort).slice(0,limit).map(r=>replySummary(r,1000));
}
export function rankReplies(replies:unknown,sort:'latest'|'votes'){
 if(!Array.isArray(replies))throw Error('Unexpected replies result');
 const rows=replies.filter(r=>r&&typeof r==='object'&&typeof r.author==='string'&&typeof r.permlink==='string');
 const votes=(r:any)=>Number.isFinite(Number(r.net_votes))?Number(r.net_votes):0;
 const latest=(a:any,b:any)=>String(b.created||'').localeCompare(String(a.created||''));
 return [...rows].sort((a,b)=>sort==='votes'?votes(b)-votes(a)||latest(a,b):latest(a,b));
}
function replySummary(r:any,max:number){return {author:r.author,permlink:r.permlink,created:r.created,votes:Number.isFinite(Number(r.net_votes))?Number(r.net_votes):0,body:String(r.body||'').slice(0,max)};}

