import {readFileSync,statSync} from 'node:fs';
import {createHash,timingSafeEqual} from 'node:crypto';
export type HttpConfig={host:string;port:number;hosts:Set<string>;tokenHash:Buffer};
function hash(value:string){return createHash('sha256').update(value).digest();}
export function httpConfig(env:NodeJS.ProcessEnv=process.env):HttpConfig{
 const host=env.HIVE_MCP_HTTP_HOST||'127.0.0.1';
 if(!['127.0.0.1','0.0.0.0','::1'].includes(host))throw Error('Unsupported HTTP bind address');
 if(host==='0.0.0.0'&&env.HIVE_MCP_HTTP_ALLOW_NONLOCAL!=='1')throw Error('Nonlocal bind requires explicit opt-in and trusted TLS proxy');
 const port=Number(env.HIVE_MCP_HTTP_PORT||3000);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid HTTP port');
 if(env.HIVE_MCP_HTTP_TOKEN&&env.HIVE_MCP_HTTP_TOKEN_FILE)throw Error('Configure one token source only');
 let token=env.HIVE_MCP_HTTP_TOKEN||'';
 if(env.HIVE_MCP_HTTP_TOKEN_FILE){const st=statSync(env.HIVE_MCP_HTTP_TOKEN_FILE);if(!st.isFile()||st.size>1024)throw Error('Invalid token file');token=readFileSync(env.HIVE_MCP_HTTP_TOKEN_FILE,'utf8').trim();}
 if(!/^[A-Za-z0-9_-]{32,256}$/.test(token))throw Error('HTTP requires a random bearer token of 32–256 URL-safe characters');
 // Do not expose financial draft or database capabilities over this single-tenant HTTP boundary.
 if(env.HIVE_MCP_DRAFTS==='1'||env.HAFSQL_SQL_ENABLED==='1')throw Error('HTTP mode forbids draft and PostgreSQL capabilities; use local stdio');
 const hosts=new Set(['localhost:'+port,'127.0.0.1:'+port,'[::1]:'+port]);
 for(const h of (env.HIVE_MCP_HTTP_ALLOWED_HOSTS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)){
  if(!/^(?:[a-z0-9][a-z0-9.-]*|\[::1\])(?::[0-9]{1,5})?$/.test(h))throw Error('Invalid allowed Host value');
  hosts.add(h);
 }
 return {host,port,hosts,tokenHash:hash(token)};
}
export function authorized(header:string|undefined,config:HttpConfig){
 if(!header||!/^Bearer [A-Za-z0-9_-]{32,256}$/.test(header))return false;
 return timingSafeEqual(hash(header.slice(7)),config.tokenHash);
}
