const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport}=require('@modelcontextprotocol/sdk/client/stdio.js');
test('MCP starts, registers expected tools and denies write tools',{timeout:30000},async()=>{
 const client=new Client({name:'hive-mcp-test',version:'0.2.0'},{capabilities:{}});
 const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(__dirname,'../../dist/index.js')],env:{HIVE_OPENRPC_PATH:path.resolve(__dirname,'../fixtures/openrpc.json')}});
 try{
  await client.connect(transport);
  const {tools}=await client.listTools();
  const names=tools.map(t=>t.name);
  const expected=['get_account_info','get_account_history','get_vesting_delegations','get_post_content','get_posts_by_tag','get_posts_by_user','get_chain_properties','list_methods','get_method_schema','hive_rpc_call','fetch_doc_page','get_hive_power','get_engine_tokens','get_engine_balances','get_token_price','get_liquidity_pools','get_liquidity_positions','get_latest_replies','get_latest_snaps'];
  assert.deepEqual(names.sort(),expected.sort());
  for(const name of ['send_token','create_post','create_comment','vote_on_post','sign_message'])assert.ok(!names.includes(name));
  const {prompts}=await client.listPrompts();
  assert.ok(prompts.some(p=>p.name==='analyze-account'));
  const catalog=await client.callTool({name:'list_methods',arguments:{query:'account',limit:10}});
  assert.equal(catalog.isError,undefined);
  assert.equal(JSON.parse(catalog.content[0].text)[0].name,'condenser_api.get_accounts');
  const blocked=await client.callTool({name:'hive_rpc_call',arguments:{method:'network_broadcast_api.broadcast_transaction',params:{}}});
  assert.equal(blocked.isError,true);
  const invalid=await client.callTool({name:'hive_rpc_call',arguments:{method:'condenser_api.get_accounts',params:{}}});
  assert.equal(invalid.isError,true);
 }finally{await client.close();}
});
