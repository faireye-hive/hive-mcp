#!/usr/bin/env node
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {createMcp} from './server';
import {rejectKeyEnvironment} from './security/drafts';
import {startMonitor} from './extensions/monitoring';
import {httpConfig} from './http/config';
import {createHttpServer} from './http/server';
async function main(){
 rejectKeyEnvironment();
 const mode=process.env.HIVE_MCP_TRANSPORT||'stdio';
 if(mode!=='stdio'&&mode!=='http')throw Error('Unknown MCP transport');
 const config=mode==='http'?httpConfig():undefined;
 const monitor=startMonitor();
 process.once('exit',()=>monitor?.close());
 if(config){
  const http=createHttpServer(config,monitor);
  const stop=()=>{monitor?.close();http.close(()=>process.exit(0));setTimeout(()=>process.exit(1),5000).unref();};
  for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,stop);
  try{await new Promise<void>((resolve,reject)=>{http.once('error',reject);http.listen(config.port,config.host,resolve);});}catch(e){monitor?.close();throw e;}
  process.stderr.write('Hive MCP HTTP listening on '+config.host+':'+config.port+'\n');
 }else{
  const server=createMcp(monitor);
  for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>{monitor?.close();void server.close().finally(()=>process.exit(0));});
  try{await server.connect(new StdioServerTransport());}catch(e){monitor?.close();throw e;}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
