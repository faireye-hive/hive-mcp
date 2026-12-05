// Explicit live test against the documented public read-only role. TLS default; plaintext only with explicit public-only local opt-in.
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport}=require('@modelcontextprotocol/sdk/client/stdio.js');
const {spawnSync}=require('node:child_process');
const {sqlConnectionEnv}=require('../dist/extensions/hafsql-db.js');
const path=require('node:path');
const assert=require('node:assert/strict');
const checks=[];
const client=new Client({name:'hafsql-live-validation',version:'1'},{capabilities:{}});
const env={HIVE_MCP_MONITOR:'0',HIVE_MCP_DRAFTS:'0',HAFSQL_SQL_ENABLED:'1',HAFSQL_SQL_ALLOW_INSECURE:process.env.HAFSQL_SQL_ALLOW_INSECURE==='1'?'1':'0',HAFSQL_SQL_PASSWORD:process.env.HAFSQL_SQL_PASSWORD||'',HIVE_MCP_TRANSPORT:'stdio',...(process.env.HAFSQL_SSLROOTCERT?{HAFSQL_SSLROOTCERT:process.env.HAFSQL_SSLROOTCERT}:{})};
const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(__dirname,'../dist/index.js')],env});
const clean=e=>String(e.message||e).split(env.HAFSQL_SQL_PASSWORD||'\0').join('[redacted]').replace(/[\r\n]/g,' ').slice(0,300);
async function check(name,fn){try{const v=await fn();checks.push({name,ok:true});return v;}catch(e){checks.push({name,ok:false,error:clean(e)});return null;}}
async function tool(name,args){const r=await client.callTool({name,arguments:args},undefined,{timeout:40000});if(r.isError)throw Error(r.content[0].text);const x=JSON.parse(r.content[0].text);if(x?.truncated)throw Error('Truncated result');return x;}
(async()=>{
 if(!env.HAFSQL_SQL_PASSWORD)throw Error('Set HAFSQL_SQL_PASSWORD to the documented public role password');
 const tls=await check(env.HAFSQL_SQL_ALLOW_INSECURE==='1'?'explicit_plaintext_readonly':'tls_readonly',()=>{
  const p=spawnSync('psql',['-X','-w','-q','-A','-t','-v','ON_ERROR_STOP=1','-h','hafsql-sql.mahdiyari.info','-p','5432','-U','hafsql_public','-d','haf_block_log','-c',"SELECT current_setting('transaction_read_only'), ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()"],{env:sqlConnectionEnv({...process.env,...env}),encoding:'utf8',timeout:15000});
  if(p.status!==0)throw Error(p.stderr||p.error||'psql unavailable');
  assert.equal(p.stdout.trim(),env.HAFSQL_SQL_ALLOW_INSECURE==='1'?'on|f':'on|t');return true;
 });
 if(!tls)return;
 await client.connect(transport);
 await check('hafsql_sql_status',async()=>{const x=await tool('hafsql_sql_status',{});assert.equal(x.enabled,true);return x;});
 const tables=await check('hafsql_list_tables',async()=>{const x=await tool('hafsql_list_tables',{});assert.ok(Array.isArray(x)&&x.length);return x;});
 if(!tables)return;
 const candidate=tables.find(t=>t.table_name==='accounts')||tables.find(t=>t.table_name==='account');
 if(!candidate){checks.push({name:'account_table_discovery',ok:false,error:'No accounts/account table advertised'});console.log('SQL_TABLE_NAMES '+JSON.stringify(tables.map(t=>t.table_name)));return;}
 const cols=await check('hafsql_describe_table',async()=>{const x=await tool('hafsql_describe_table',{table:candidate.table_name});assert.ok(Array.isArray(x)&&x.length);return x;});
 if(!cols)return;
 const field=cols.find(c=>['name','account','username'].includes(c.column_name));
 if(!field){checks.push({name:'account_column_discovery',ok:false,error:'No account-name column advertised'});return;}
 await check('hafsql_query_table',async()=>{const x=await tool('hafsql_query_table',{table:candidate.table_name,columns:[field.column_name],filters:[{column:field.column_name,op:'eq',value:'peak.snaps'}],limit:1});assert.ok(Array.isArray(x)&&x.length===1&&x[0][field.column_name]==='peak.snaps');return x;});
})().catch(e=>checks.push({name:'setup',ok:false,error:clean(e)})).finally(async()=>{await client.close().catch(()=>{});for(const c of checks)console.log('SQL_CHECK '+JSON.stringify(c));console.log('SQL_SUMMARY '+JSON.stringify({passed:checks.filter(c=>c.ok).length,failed:checks.filter(c=>!c.ok).length,total:checks.length}));if(checks.length!==5||checks.some(c=>!c.ok))process.exitCode=1;});
