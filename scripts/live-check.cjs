// Explicit, bounded public read-only integration checks. No writes, drafts, or watchers.
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport}=require('@modelcontextprotocol/sdk/client/stdio.js');
const path=require('node:path');
const assert=require('node:assert/strict');
const client=new Client({name:'hive-live-validation',version:'1'},{capabilities:{}});
const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(__dirname,'../dist/index.js')],env:{HIVE_MCP_MONITOR:'0',HIVE_MCP_DRAFTS:'0',HAFSQL_SQL_ENABLED:'0',HAFSQL_REST_ENABLED:'1',HIVE_MCP_TRANSPORT:'stdio',HIVE_OPENRPC_PATH:'',HAFSQL_OPENAPI_PATH:''}});
const checks=[];
async function call(name,args){
 const r=await client.callTool({name,arguments:args},undefined,{timeout:30000});
 if(r.isError)throw Error(String(r.content?.[0]?.text||'Tool error').slice(0,160));
 const value=JSON.parse(r.content[0].text);
 if(value?.truncated)throw Error('Unexpected truncated result');
 return value;
}
async function check(name,args,validate){
 const started=Date.now();
 try{const data=await call(name,args);assert.ok(validate(data),'Unexpected result shape');checks.push({name,ok:true,ms:Date.now()-started});return data;}
 catch(e){checks.push({name,ok:false,ms:Date.now()-started,error:String(e.message||e).replace(/[\r\n]/g,' ').slice(0,160)});return null;}
}
const array=Array.isArray,object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
(async()=>{
 await client.connect(transport);
 assert.equal((await client.listTools()).tools.length,76);
 const account='peak.snaps';
 await check('get_hive_balances',{account},x=>x.account===account&&typeof x.hive==='string');
 await check('get_hive_power',{account},x=>Number.isFinite(x.ownedHivePower)&&Number.isFinite(x.effectiveHivePower));
 await check('get_hive_rc',{account},x=>array(x.rc_accounts)&&x.rc_accounts.length>0);
 await check('get_hive_profile',{account},x=>object(x)&&x.name===account);
 await check('get_hive_followers',{account,limit:2},array);
 await check('get_account_history',{username:account,limit:2},x=>array(x.operations));
 const posts=await check('get_hive_account_posts',{account,sort:'posts',limit:1},x=>array(x)&&x.length>0&&typeof x[0].permlink==='string');
 if(posts?.[0])await check('get_latest_replies',{author:posts[0].author,permlink:posts[0].permlink,limit:2},array);
 await check('get_snaps_page',{limit:2},x=>x.author===account&&array(x.replies)&&typeof x.total==='number');
 await check('get_engine_tokens',{symbol:'BEE',limit:1},x=>array(x)&&x.some(r=>r.symbol==='BEE'));
 await check('get_engine_balances',{account:'hive-engine',symbol:'BEE',limit:1},array);
 await check('get_token_price',{symbol:'BEE'},x=>array(x)&&x.length>0&&x[0].lastPrice!==undefined);
 await check('get_liquidity_pools',{limit:1},x=>array(x)&&x.length>0&&typeof x[0].tokenPair==='string');
 await check('engine_list_tables',{name:'tokens'},x=>array(x.tables)&&x.tables.includes('balances'));
 await check('engine_get_latest_block',{},x=>object(x)&&Number.isInteger(x.blockNumber));
 await check('engine_find',{contract:'tokens',table:'tokens',query:{symbol:'BEE'},limit:1,project:{symbol:1}},x=>array(x.rows)&&x.rows[0]?.symbol==='BEE');
 await check('list_methods',{query:'get_accounts',limit:5},x=>array(x)&&x.some(m=>m.name==='condenser_api.get_accounts'));
 const endpoints=await check('hafsql_list_endpoints',{query:'account',limit:20},x=>array(x)&&x.length>0);
 if(endpoints?.[0]){
  const candidate=endpoints.find(e=>e.path==='/accounts/{username}/follow-counts')||endpoints.find(e=>/^\/(?:hafsql\/)?(?:account|accounts)\/\{(?:account|username|name)\}\/?$/.test(e.path));
  const chosen=candidate||endpoints[0];
  const schema=await check('hafsql_get_endpoint',{path:chosen.path},x=>array(x.parameters));
  console.log('HAFSQL_DISCOVERY '+JSON.stringify({paths:endpoints.map(e=>e.path),chosen:chosen.path}));
  if(candidate&&schema&&schema.parameters.every(p=>p.in==='path'&&['account','username','name'].includes(p.name)||p.in==='query'&&!p.required)){
   const params=Object.fromEntries(schema.parameters.filter(p=>p.in==='path').map(p=>[p.name,account]));
   await check('hafsql_rest_get',{path:candidate.path,params},x=>object(x)||array(x));
  }else {console.log('HAFSQL_GET_SKIPPED no narrowly scoped documented account route');checks.push({name:'hafsql_rest_get',ok:false,error:'No supported narrow documented route'});}
 }
 await check('get_account_info',{username:account},x=>x.name===account);
 await check('get_vesting_delegations',{username:account,limit:2},x=>array(x.delegations));
 await check('get_chain_properties',{},x=>object(x.dynamic_properties)&&object(x.chain_properties));
 await check('get_hive_following',{account,limit:2},array);
 await check('get_hive_subscriptions',{account},array);
 await check('get_hive_notifications',{account,limit:2},x=>array(x.notifications));
 await check('get_latest_snaps',{limit:2},x=>array(x.replies));
 if(posts?.[0]){
  const {author,permlink}=posts[0];
  await check('get_post_content',{author,permlink},x=>x.author===author);
 }
 await check('get_liquidity_positions',{account:'hive-engine',limit:2},array);
 await check('engine_get_contract',{name:'tokens'},x=>array(x.tables)&&x.tables.includes('balances'));
 await check('engine_find_one',{contract:'tokens',table:'tokens',query:{symbol:'BEE'},project:{symbol:1}},x=>x?.symbol==='BEE');
 await check('get_engine_order_book',{symbol:'BEE',side:'buy',limit:2},x=>array(x.rows));
 await check('get_engine_trades',{symbol:'BEE',limit:2},x=>array(x.rows));
 await check('get_engine_delegations',{account:'hive-engine',limit:2},x=>array(x.rows));
 await check('get_engine_pending_unstakes',{account:'hive-engine',limit:2},x=>array(x.rows));
 await check('get_engine_pending_undelegations',{account:'hive-engine',limit:2},x=>array(x.rows));
 const nfts=await check('get_engine_nft_collections',{limit:1},x=>array(x.rows));
 if(nfts?.rows[0]?.symbol)await check('get_engine_nft_instances',{symbol:nfts.rows[0].symbol,limit:1},x=>array(x.rows));
 await check('get_method_schema',{method:'condenser_api.get_accounts'},x=>x.name==='condenser_api.get_accounts');
 await check('hive_rpc_call',{method:'condenser_api.get_accounts',params:[[account]]},x=>array(x)&&x[0]?.name===account);
 await check('get_provider_status',{},x=>object(x.rpc)&&object(x.transport));
})().catch(e=>{checks.push({name:'integration_setup',ok:false,error:String(e.message||e).slice(0,160)});}).finally(async()=>{
 await client.close().catch(()=>{});
 for(const c of checks)console.log('LIVE_CHECK '+JSON.stringify(c));
 console.log('LIVE_SUMMARY '+JSON.stringify({passed:checks.filter(c=>c.ok).length,failed:checks.filter(c=>!c.ok).length,total:checks.length}));
 if(!checks.length||checks.some(c=>!c.ok))process.exitCode=1;
});
