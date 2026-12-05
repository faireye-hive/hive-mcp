const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport}=require('@modelcontextprotocol/sdk/client/stdio.js');
test('MCP starts, registers expected tools and denies write tools',{timeout:30000},async()=>{
 const client=new Client({name:'hive-mcp-test',version:'0.9.0'},{capabilities:{}});
 const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(__dirname,'../../dist/index.js')],env:{HIVE_OPENRPC_PATH:path.resolve(__dirname,'../fixtures/openrpc.json'),HAFSQL_OPENAPI_PATH:path.resolve(__dirname,'../fixtures/hafsql-openapi.json'),HAFSQL_REST_ENABLED:'1',HAFSQL_SQL_ENABLED:'0',HIVE_MCP_MONITOR:'0',HIVE_MCP_DRAFTS:'0'}});
 try{
  await client.connect(transport);
  const {tools}=await client.listTools();
  const names=tools.map(t=>t.name);
  const expected=['get_account_info','get_account_history','get_vesting_delegations','get_post_content','get_posts_by_tag','get_posts_by_user','get_chain_properties','list_methods','get_method_schema','hive_rpc_call','fetch_doc_page','get_hive_power','get_engine_tokens','get_engine_balances','get_token_price','get_liquidity_pools','get_liquidity_positions','get_latest_replies','get_latest_snaps','engine_list_contracts','engine_get_contract','engine_list_tables','engine_find','engine_find_one','engine_get_transaction','engine_get_block','engine_get_latest_block','engine_get_block_by_hive','engine_get_status','get_engine_order_book','get_engine_trades','get_engine_delegations','get_engine_pending_unstakes','get_engine_pending_undelegations','get_engine_nft_collections','get_engine_nft_instances','get_hive_profile','get_hive_followers','get_hive_following','get_hive_community','list_hive_communities','get_community_subscribers','get_hive_subscriptions','get_community_posts','get_hive_account_posts','get_hive_notifications','get_hive_discussion','get_snaps_page','get_hive_balances','get_hive_rc','hafsql_list_endpoints','hafsql_get_endpoint','hafsql_rest_get','hafsql_sql_status','hafsql_list_tables','hafsql_describe_table','hafsql_query_table','get_provider_status','get_query_route','search_tools','suggest_tools','get_write_policy','prepare_hive_vote','prepare_hive_comment','prepare_hive_post','prepare_hive_transfer','watch_token_price','watch_new_posts','watch_mentions','watch_transfers','watch_liquidity_pool','watch_snaps','list_watchers','remove_watcher','get_watch_events','get_monitor_status'];
  assert.deepEqual(names.sort(),expected.sort());
  for(const name of ['send_token','create_post','create_comment','vote_on_post','sign_message'])assert.ok(!names.includes(name));
  const {prompts}=await client.listPrompts();
  assert.ok(prompts.some(p=>p.name==='analyze-account'));
  const catalog=await client.callTool({name:'list_methods',arguments:{query:'account',limit:10}});
  assert.equal(catalog.isError,undefined);
  assert.equal(JSON.parse(catalog.content[0].text)[0].name,'condenser_api.get_accounts');
  const contracts=await client.callTool({name:'engine_list_contracts',arguments:{query:'marketpools'}});
  assert.equal(contracts.isError,undefined);
  assert.ok(JSON.parse(contracts.content[0].text).contracts.some(c=>c.name==='marketpools'));
  const unsafe=await client.callTool({name:'engine_find',arguments:{contract:'tokens',table:'balances',query:{$where:'return true'}}});
  assert.equal(unsafe.isError,true);
  const status=await client.callTool({name:'hafsql_sql_status',arguments:{}});
  assert.equal(status.isError,undefined);
  assert.equal(JSON.parse(status.content[0].text).enabled,false);
  const haf=await client.callTool({name:'hafsql_list_endpoints',arguments:{query:'account'}});
  assert.equal(haf.isError,undefined);
  assert.equal(haf._meta['hive-mcp/trust'],'untrusted-data');
  assert.equal(JSON.parse(haf.content[0].text)[0].path,'/accounts/{account}');
  const route=await client.callTool({name:'get_query_route',arguments:{topic:'engine_tokens'}});
  assert.equal(route.isError,undefined);
  assert.equal(JSON.parse(route.content[0].text).provider,'hive_engine');
  const providers=await client.callTool({name:'get_provider_status',arguments:{}});
  assert.equal(providers.isError,undefined);
  assert.equal(JSON.parse(providers.content[0].text).configured.hafsqlSql,false);
  const suggested=await client.callTool({name:'suggest_tools',arguments:{query:'qual meu Hive Power'}});
  assert.equal(suggested.isError,undefined);
  assert.equal(JSON.parse(suggested.content[0].text).matches[0].name,'get_hive_power');
  const resources=await client.listResources();
  assert.ok(resources.resources.some(x=>x.uri==='hive://schema/openrpc'));
  const templates=await client.listResourceTemplates();
  assert.ok(templates.resourceTemplates.some(x=>x.uriTemplate==='hive://method/{name}'));
  const summary=await client.readResource({uri:'hive://schema/openrpc'});
  assert.ok(JSON.parse(summary.contents[0].text).allowed>0);
  const methodResource=await client.readResource({uri:'hive://method/condenser_api.get_accounts'});
  assert.equal(JSON.parse(methodResource.contents[0].text).name,'condenser_api.get_accounts');
  await assert.rejects(()=>client.readResource({uri:'hive://method/network_broadcast_api.broadcast_transaction'}));
  const policy=await client.callTool({name:'get_write_policy',arguments:{}});
  assert.equal(JSON.parse(policy.content[0].text).enabled,false);
  const draft=await client.callTool({name:'prepare_hive_vote',arguments:{author:'alice',permlink:'test',weight:1000}});
  assert.equal(draft.isError,true);
  const monitor=await client.callTool({name:'get_monitor_status',arguments:{}});
  assert.equal(JSON.parse(monitor.content[0].text).enabled,false);
  const watcher=await client.callTool({name:'watch_token_price',arguments:{symbol:'BEE'}});
  assert.equal(watcher.isError,true);
  const blocked=await client.callTool({name:'hive_rpc_call',arguments:{method:'network_broadcast_api.broadcast_transaction',params:{}}});
  assert.equal(blocked.isError,true);
  const invalid=await client.callTool({name:'hive_rpc_call',arguments:{method:'condenser_api.get_accounts',params:{}}});
  assert.equal(invalid.isError,true);
 }finally{await client.close();}
});

test('opt-in drafts remain unsigned and cannot self-approve',{timeout:30000},async()=>{
 const client=new Client({name:'draft-test',version:'0.9.0'},{capabilities:{}});
 const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(__dirname,'../../dist/index.js')],env:{HIVE_MCP_DRAFTS:'1',HIVE_MCP_DRAFT_ACCOUNT:'alice',HIVE_MCP_DRAFT_OPERATIONS:'vote',HAFSQL_REST_ENABLED:'0',HAFSQL_SQL_ENABLED:'0',HIVE_MCP_MONITOR:'0'}});
 try{
  await client.connect(transport);
  const result=await client.callTool({name:'prepare_hive_vote',arguments:{author:'bob',permlink:'test',weight:1000}});
  assert.equal(result.isError,undefined);
  const d=JSON.parse(result.content[0].text);
  const disabledRest=await client.callTool({name:'hafsql_list_endpoints',arguments:{}});
  assert.equal(disabledRest.isError,true);
  await assert.rejects(()=>client.readResource({uri:'hive://schema/hafsql'}));
  assert.equal(d.signed,false);assert.equal(d.broadcast,false);
  assert.equal(d.requiresExternalApproval,true);
  assert.equal(d.payload.operations[0][1].voter,'alice');
  const denied=await client.callTool({name:'prepare_hive_transfer',arguments:{to:'bob',amount:'1.000',currency:'HIVE'}});
  assert.equal(denied.isError,true);
  const {tools}=await client.listTools();
  assert.ok(!tools.some(x=>/^(approve|sign|broadcast|execute)_/.test(x.name)));
 }finally{await client.close();}
});

test('enabled monitor starts empty and exposes event cursor without network',{timeout:30000},async()=>{
 const fs=require('node:fs'),os=require('node:os');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hive-mcp-monitor-'));
 const client=new Client({name:'monitor-test',version:'0.9.0'},{capabilities:{}});
 const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(__dirname,'../../dist/index.js')],env:{HIVE_MCP_MONITOR:'1',HIVE_MCP_MONITOR_DIR:dir,HAFSQL_SQL_ENABLED:'0',HIVE_MCP_DRAFTS:'0'}});
 try{
  await client.connect(transport);
  const status=await client.callTool({name:'get_monitor_status',arguments:{}});
  assert.equal(JSON.parse(status.content[0].text).enabled,true);
  const watchers=await client.callTool({name:'list_watchers',arguments:{}});
  assert.deepEqual(JSON.parse(watchers.content[0].text),[]);
  const events=await client.callTool({name:'get_watch_events',arguments:{}});
  assert.deepEqual(JSON.parse(events.content[0].text).rows,[]);
 }finally{await client.close();fs.rmSync(dir,{recursive:true,force:true});}
});
