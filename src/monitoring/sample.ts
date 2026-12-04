import {createHash} from 'node:crypto';
import {NODE,rpc} from '../extensions/rpc';
import {engineFindOne} from '../extensions/engine-query';
import {Sample,Spec,Payload} from './model';
function rows(value:unknown):any[]{if(!Array.isArray(value))throw Error('Unexpected monitoring result');return value;}
function str(x:unknown,max=200){return typeof x==='string'?x.slice(0,max):'';}
function key(...parts:unknown[]){return createHash('sha256').update(JSON.stringify(parts)).digest('hex');}
function quantity(x:unknown){if(typeof x!=='number'&&(typeof x!=='string'||!/^\d+(?:\.\d+)?$/.test(x)))throw Error('Missing or invalid market quantity');const n=Number(x);if(!Number.isFinite(n)||n<0)throw Error('Invalid market quantity');return n;}
function postItem(p:any,root?:string){if(!p||typeof p.author!=='string'||!p.author||typeof p.permlink!=='string'||!p.permlink)throw Error('Invalid post identity');return {id:key('post',p.author,p.permlink),data:{author:str(p.author,16),permlink:str(p.permlink,255),created:str(p.created,40),title:str(p.title,200),...(root?{container:root}:{})}};}
export async function sample(spec:Spec):Promise<Sample>{
 switch(spec.kind){
  case 'price':{const m=await engineFindOne('market','metrics',{symbol:spec.target});if(!m)throw Error('Token market not found');return {type:'metrics',values:{lastPrice:quantity(m.lastPrice)}};}
  case 'pool':{const p=await engineFindOne('marketpools','pools',{tokenPair:spec.target});if(!p)throw Error('Pool not found');return {type:'metrics',values:{baseQuantity:quantity(p.baseQuantity),quoteQuantity:quantity(p.quoteQuantity)}};}
  case 'posts':{const a=rows(await rpc(NODE,'bridge.get_account_posts',{account:spec.target,sort:'posts',limit:50}));return {type:'items',items:a.slice(0,50).map(p=>postItem(p)),windowFull:a.length>=50};}
  case 'mentions':{
   const a=rows(await rpc(NODE,'bridge.account_notifications',{account:spec.target,limit:50}));
   return {type:'items',windowFull:a.length>=50,items:a.slice(0,50).map(n=>{
    if(!n||typeof n.type!=='string'||(typeof n.id!=='number'&&typeof n.id!=='string'))throw Error('Notification identity unavailable');
    return {id:key('notification',String(n.id)),...(n.type==='mention'?{data:{type:'mention',date:str(n.date||n.created,40),url:str(n.url,255),message:str(n.msg||n.message,200)}}:{})};
   })};
  }
  case 'transfers':{
   const a=rows(await rpc(NODE,'condenser_api.get_account_history',[spec.target,-1,100]));
   return {type:'items',windowFull:a.length>=100,items:a.slice(-101).reverse().map(row=>{
    if(!Array.isArray(row)||!Number.isSafeInteger(row[0])||!Array.isArray(row[1]?.op))throw Error('Invalid history identity');
    const [type,o]=row[1].op;const data:Payload|undefined=type==='transfer'&&o&&(o.from===spec.target||o.to===spec.target)?{from:str(o.from,16),to:str(o.to,16),amount:str(o.amount,80),transactionId:str(row[1].trx_id,80),timestamp:str(row[1].timestamp,40),direction:o.from===spec.target?'outgoing':'incoming'}:undefined;
    return {id:key('history',row[0],row[1].trx_id),...(data?{data}:{})};
   })};
  }
  case 'snaps':{
   const posts=rows(await rpc(NODE,'bridge.get_account_posts',{account:'peak.snaps',sort:'posts',limit:5}));
   const root=posts.filter(p=>p?.author==='peak.snaps'&&typeof p.permlink==='string').sort((a,b)=>String(b.created).localeCompare(String(a.created)))[0];
   if(!root)throw Error('Snaps container unavailable');
   const a=rows(await rpc(NODE,'condenser_api.get_content_replies',['peak.snaps',root.permlink]));
   const latest=[...a].sort((a,b)=>String(b?.created).localeCompare(String(a?.created))).slice(0,500);
   return {type:'items',windowFull:a.length>=500,items:latest.map(p=>postItem(p,str(root.permlink,255)))};
  }
 }
}
