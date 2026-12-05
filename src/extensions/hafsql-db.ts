import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
const identifier=/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/;
function ident(s:string){if(!identifier.test(s))throw Error('Invalid SQL identifier');return '"'+s+'"';}
export type Filter={column:string;op:'eq'|'gte'|'lte';value:string|number|boolean};
export type Query={table:string;columns:string[];filters:Filter[];orderBy?:string;descending?:boolean;limit:number};
export function buildHafQuery(q:Query){
 if(!q.columns.length||q.columns.length>12||q.filters.length<1||q.filters.length>8||!Number.isInteger(q.limit)||q.limit<1||q.limit>50)throw Error('Require 1–12 columns, 1–8 filters and limit 1–50');
 const vars:Record<string,string>={};const where=q.filters.map((f,i)=>{
  const op={eq:'=',gte:'>=',lte:'<='}[f.op];if(!op)throw Error('Unsupported filter');
  const value=String(f.value);if(value.length>500||value.includes('\0'))throw Error('Invalid filter value');vars['v'+i]=value;
  return ident(f.column)+' '+op+" :'v"+i+"'";
 });
 const sql='SELECT '+q.columns.map(ident).join(', ')+' FROM hafsql.'+ident(q.table)+' WHERE '+where.join(' AND ')+(q.orderBy?' ORDER BY '+ident(q.orderBy)+(q.descending?' DESC':' ASC'):'')+' LIMIT '+q.limit;
 return {sql,vars};
}
export function sqlEnabled(env:NodeJS.ProcessEnv=process.env){return env.HIVE_MCP_TRANSPORT!=='http'&&env.HAFSQL_SQL_ENABLED==='1'&&!!env.HAFSQL_SQL_PASSWORD&&(env.HAFSQL_SQL_ALLOW_INSECURE!=='1'||env.HAFSQL_SQL_PASSWORD==='hafsql_public');}
export function sqlTransportMode(env:NodeJS.ProcessEnv=process.env){return env.HAFSQL_SQL_ALLOW_INSECURE==='1'?'disable':'verify-full';}
export function sqlConnectionEnv(env:NodeJS.ProcessEnv=process.env):NodeJS.ProcessEnv{
 const mode=sqlTransportMode(env);
 if(mode==='disable'&&(!sqlEnabled(env)||env.HAFSQL_SQL_PASSWORD!=='hafsql_public'))throw Error('Plaintext SQL requires explicit local opt-in and the documented public-role password only');
 const ca=env.HAFSQL_SSLROOTCERT||(existsSync('/etc/ssl/certs/ca-certificates.crt')?'/etc/ssl/certs/ca-certificates.crt':undefined);
 return {PATH:env.PATH||'/usr/bin:/bin',PGPASSWORD:env.HAFSQL_SQL_PASSWORD,PGCONNECT_TIMEOUT:'5',PGSSLMODE:mode,PGGSSENCMODE:'disable',PGOPTIONS:'-c default_transaction_read_only=on -c statement_timeout=8000 -c lock_timeout=2000 -c search_path=pg_catalog',...(ca?{PGSSLROOTCERT:ca}:{})};
}
let active=false;let recent:number[]=[];
async function runHafSql(sql:string,vars:Record<string,string>={}):Promise<unknown[]>{
 if(!sqlEnabled())throw Error('SQL disabled or policy rejected: local stdio, explicit opt-in and valid public-role credentials required');
 const now=Date.now();recent=recent.filter(t=>now-t<60000);if(active||recent.length>=10)throw Error('SQL busy or rate limited');recent.push(now);active=true;
 const args=['-X','-w','-q','-A','-t','-v','ON_ERROR_STOP=1','-h','hafsql-sql.mahdiyari.info','-p','5432','-U','hafsql_public','-d','haf_block_log'];
 for(const [k,v] of Object.entries(vars))args.push('-v',k+'='+v);
 const child=spawn('psql',args,{env:sqlConnectionEnv(),stdio:['pipe','pipe','pipe']});
 return new Promise<unknown[]>((resolve,reject)=>{
  let output='',error='',size=0;
  child.stdout.setEncoding('utf8');let stopped=false;
  const timer=setTimeout(()=>{stopped=true;child.kill('SIGKILL');reject(Error('HAFSQL query timed out'));},15000);
  child.on('error',e=>{clearTimeout(timer);reject(e);});
  child.stdout.on('data',(b:string)=>{size+=Buffer.byteLength(b);if(size>1000000){stopped=true;child.kill('SIGKILL');reject(Error('SQL response too large'));}else output+=b;});
  child.stderr.on('data',(b:Buffer)=>{if(error.length<1000)error+=b.toString().slice(0,1000);});
  child.stdin.on('error',()=>{});
  child.on('close',code=>{clearTimeout(timer);if(stopped)return;if(code!==0){reject(Error('HAFSQL query failed: '+error.split(process.env.HAFSQL_SQL_PASSWORD||'\u0000').join('[redacted]').slice(0,1000)));return;}try{const result=JSON.parse(output.trim());if(!Array.isArray(result))throw Error('Unexpected SQL response');resolve(result);}catch(e){reject(e);}});
  child.stdin.end("BEGIN READ ONLY;\nSELECT COALESCE(json_agg(r),'[]'::json) FROM ("+sql+") r;\nROLLBACK;\n");
 }).finally(()=>{active=false;});
}
export async function listHafTables(){
 return runHafSql("SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'hafsql' ORDER BY table_name LIMIT 500");
}
export async function describeHafTable(table:string){
 ident(table);return runHafSql("SELECT column_name,data_type FROM information_schema.columns WHERE table_schema = 'hafsql' AND table_name = :'table' ORDER BY ordinal_position LIMIT 100",{table});
}
export async function queryHafTable(q:Query){
 const {sql,vars}=buildHafQuery(q);const cols=await describeHafTable(q.table);const known=new Set(cols.map((x:any)=>x.column_name));
 for(const c of [...q.columns,...q.filters.map(f=>f.column),...(q.orderBy?[q.orderBy]:[])])if(!known.has(c))throw Error('Unknown column: '+c);
 return runHafSql(sql,vars);
}
