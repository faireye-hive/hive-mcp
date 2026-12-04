const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StreamableHTTPClientTransport}=require('@modelcontextprotocol/sdk/client/streamableHttp.js');
const {httpConfig}=require('../../dist/http/config.js');
const {createHttpServer}=require('../../dist/http/server.js');
const token=randomBytes(32).toString('hex');
test('HTTP configuration fails closed',()=>{
 assert.throws(()=>httpConfig({}),/token/);
 assert.throws(()=>httpConfig({HIVE_MCP_HTTP_TOKEN:token,HIVE_MCP_HTTP_HOST:'0.0.0.0'}),/opt-in/);
 assert.throws(()=>httpConfig({HIVE_MCP_HTTP_TOKEN:token,HIVE_MCP_DRAFTS:'1'}),/forbids/);
 assert.throws(()=>httpConfig({HIVE_MCP_HTTP_TOKEN:token,HAFSQL_SQL_ENABLED:'1'}),/forbids/);
 assert.throws(()=>httpConfig({HIVE_MCP_HTTP_TOKEN:token,HIVE_MCP_HTTP_PORT:'-1'}),/port/);
});
test('authenticated stateless HTTP, isolation and rejection paths',{timeout:30000},async()=>{
 const config=httpConfig({HIVE_MCP_HTTP_TOKEN:token});
 const server=createHttpServer(config);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=server.address().port;config.hosts.add('127.0.0.1:'+port);
 const url='http://127.0.0.1:'+port;
 const headers={authorization:'Bearer '+token,'content-type':'application/json',accept:'application/json, text/event-stream'};
 const body=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{}});
 const post=(h=headers,b=body)=>fetch(url+'/mcp',{method:'POST',headers:h,body:b});
 const clients=[];
 const rawPost=(h,b=body)=>new Promise((resolve,reject)=>{
  const req=require('node:http').request({hostname:'127.0.0.1',port,path:'/mcp',method:'POST',headers:{...h,'content-length':Buffer.byteLength(b)}},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});
  req.on('error',reject);req.end(b);
 });
 try{
  assert.equal((await fetch(url+'/healthz')).status,200);
  assert.equal((await post({})).status,401);
  assert.equal((await post({...headers,authorization:'Bearer '+randomBytes(32).toString('hex')})).status,401);
  assert.equal(await rawPost({...headers,host:'evil.example'}),403);
  assert.equal(await rawPost({...headers,authorization:['Bearer '+token,'Bearer '+token]}),400);
  assert.equal(await rawPost({...headers,origin:'https://evil.example'}),403);
  assert.equal((await fetch(url+'/mcp',{headers})).status,405);
  assert.equal((await post({...headers,'mcp-session-id':'fake'})).status,400);
  assert.equal((await post(headers,'{')).status,400);
  assert.equal((await post(headers,'[]')).status,400);
  assert.equal((await post({...headers,'content-type':'text/plain'})).status,415);
  assert.equal((await post(headers,JSON.stringify({data:'x'.repeat(66000)}))).status,413);
  for(const name of ['one','two']){
   const c=new Client({name,version:'0.9.0'},{capabilities:{}});
   clients.push(c);
   await c.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp'),{requestInit:{headers:{Authorization:'Bearer '+token}}}));
  }
  const [a,b]=await Promise.all(clients.map(c=>c.listTools()));
  assert.equal(a.tools.length,76);assert.deepEqual(a.tools.map(t=>t.name),b.tools.map(t=>t.name));
  const [x,y]=await Promise.all([clients[0].callTool({name:'suggest_tools',arguments:{query:'qual meu Hive Power'}}),clients[1].callTool({name:'get_monitor_status',arguments:{}})]);
  assert.equal(JSON.parse(x.content[0].text).matches[0].name,'get_hive_power');
  assert.equal(JSON.parse(y.content[0].text).enabled,false);
  const draft=await clients[0].callTool({name:'prepare_hive_vote',arguments:{author:'alice',permlink:'post',weight:1000}});
  assert.equal(draft.isError,true);
 }finally{
  await Promise.allSettled(clients.map(c=>c.close()));
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});
