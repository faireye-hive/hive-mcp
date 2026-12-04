const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport}=require('@modelcontextprotocol/sdk/client/stdio.js');
test('MCP starts, registers expected tools and denies write tools',{timeout:30000},async()=>{
 const client=new Client({name:'hive-mcp-test',version:'0.4.0'},{capabilities:{}});
 const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(__dirname,'../../dist/index.js')],env:{HIVE_OPENRPC_PATH:path.resolve(__dirname,'../fixtures/openrpc.json'),HAFSQL_OPENAPI_PATH:path.resolve(__dirname,'../fixtures/hafsql-openapi.json'),HAFSQL_SQL_ENABLED:'0'}});
 try{
  await client.connect(transport);
  const {tools}=await client.listTools();
  const names=tools.map(t=>t.name);
  const expected=['get_account_info','get_account_history','get_vesting_delegations','get_post_content','get_posts_by_tag','get_posts_by_user','get_chain_properties','list_methods','get_method_schema','hive_rpc_call','fetch_doc_page','get_hive_power','get_engine_tokens','get_engine_balances','get_token_price','get_liquidity_pools','get_liquidity_positions','get_latest_replies','get_latest_snaps','engine_list_contracts','engine_get_contract','engine_list_tables','engine_find','engine_find_one','engine_get_transaction','engine_get_block','engine_get_latest_block','engine_get_block_by_hive','engine_get_status','get_engine_order_book','get_engine_trades','get_engine_delegations','get_engine_pending_unstakes','get_engine_pending_undelegations','get_engine_nft_collections','get_engine_nft_instances','get_hive_profile','get_hive_followers','get_hive_following','get_hive_community','list_hive_communities','get_community_subscribers','get_hive_subscriptions','get_community_posts','get_hive_account_posts','get_hive_notifications','get_hive_discussion','get_snaps_page','get_hive_balances','get_hive_rc','hafsql_list_endpoints','hafsql_get_endpoint','hafsql_rest_get','hafsql_sql_status','hafsql_list_tables','hafsql_describe_table','hafsql_query_table'];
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
  assert.equal(JSON.parse(haf.content[0].text)[0].path,'/accounts/{account}');
  const blocked=await client.callTool({name:'hive_rpc_call',arguments:{method:'network_broadcast_api.broadcast_transaction',params:{}}});
  assert.equal(blocked.isError,true);
  const invalid=await client.callTool({name:'hive_rpc_call',arguments:{method:'condenser_api.get_accounts',params:{}}});
  assert.equal(invalid.isError,true);
 }finally{await client.close();}
});
