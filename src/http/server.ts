import {createServer,IncomingMessage,ServerResponse} from 'node:http';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {createMcp} from '../server';
import type {Monitor} from '../monitoring/monitor';
import {HttpConfig,authorized} from './config';
const MAX_BODY=65536;
function reply(res:ServerResponse,status:number,message:string){
 if(res.headersSent||res.destroyed)return;
 res.writeHead(status,{'content-type':'application/json','cache-control':'no-store','connection':'close'});
 res.end(JSON.stringify({error:message}));
}
class BodyError extends Error{constructor(public status:number,message:string){super(message);}}
async function readBody(req:IncomingMessage){
 const length=req.headers['content-length'];
 if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY))throw new BodyError(413,'Request too large');
 const chunks:Buffer[]=[];let size=0;
 const deadline=setTimeout(()=>req.destroy(),10000);
 deadline.unref();
 try{
 // Destroy the connection for streamed bodies that cross the cap; never buffer beyond it.
 for await(const chunk of req){const b=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=b.length;if(size>MAX_BODY)throw new BodyError(413,'Request too large');chunks.push(b);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new BodyError(400,'Invalid JSON');}
 }finally{clearTimeout(deadline);}
}
export function createHttpServer(config:HttpConfig,monitor?:Monitor){
 let active=0;let stamps:number[]=[];
 const http=createServer({maxHeaderSize:8192,requestTimeout:15000,keepAliveTimeout:5000},(req,res)=>{
  res.setHeader('cache-control','no-store');res.setHeader('x-content-type-options','nosniff');
  res.setHeader('referrer-policy','no-referrer');
  const sensitive=new Set(['host','authorization','content-type','content-length','transfer-encoding','mcp-session-id','origin']);
  const seen=new Set<string>();
  for(let i=0;i<req.rawHeaders.length;i+=2){const k=req.rawHeaders[i].toLowerCase();if(sensitive.has(k)){if(seen.has(k)){req.resume();reply(res,400,'Duplicate security-sensitive header');return;}seen.add(k);}}
  if(!config.hosts.has((req.headers.host||'').toLowerCase())){req.resume();reply(res,403,'Invalid Host');return;}
  // No browser/CORS access; server-to-server clients only. Prevent DNS rebinding and CSRF.
  if(req.headers.origin!==undefined){req.resume();reply(res,403,'Origin not allowed');return;}
  if(req.url==='/healthz'&&req.method==='GET'){res.writeHead(200,{'content-type':'application/json'});res.end('{"status":"ok"}');return;}
  if(req.url!=='/mcp'){req.resume();reply(res,404,'Not found');return;}
  if(!authorized(req.headers.authorization,config)){req.resume();res.setHeader('www-authenticate','Bearer');reply(res,401,'Unauthorized');return;}
  if(req.method!=='POST'){req.resume();res.setHeader('allow','POST');reply(res,405,'Only POST supported (stateless)');return;}
  if(req.headers['mcp-session-id']!==undefined){req.resume();reply(res,400,'Sessions not supported');return;}
  if(!/^application\/json(?:\s*;.*)?$/i.test(req.headers['content-type']||'')||req.headers['content-encoding']!==undefined){req.resume();reply(res,415,'Expected uncompressed application/json');return;}
  const now=Date.now();stamps=stamps.filter(t=>now-t<60000);
  if(stamps.length>=120||active>=8){req.resume();res.setHeader('retry-after','5');reply(res,429,'HTTP limit exceeded');return;}
  stamps.push(now);active++;
  void (async()=>{
   let server:ReturnType<typeof createMcp>|undefined;let released=false;
   const release=()=>{if(released)return;released=true;active--;};
   const closeMcp=()=>{if(server)void server.close().catch(()=>{});};
   // Per-request SDK instance: no session state or response mixing.
   res.once('close',closeMcp);
   try{
    const body=await readBody(req);
    if(!body||typeof body!=='object'||Array.isArray(body)){reply(res,400,'Expected one JSON-RPC object');return;}
    if(res.destroyed)return;
    server=createMcp(monitor);
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
    await server.connect(transport);
    if(res.destroyed){await server.close();return;}
    await transport.handleRequest(req,res,body);
   }catch(e){if(e instanceof BodyError)reply(res,e.status,e.message);else reply(res,500,'MCP request failed');}
   finally{release();closeMcp();}
  })();
 });
 http.maxConnections=64;http.maxRequestsPerSocket=100;
 http.headersTimeout=10000;
 http.setTimeout(45000);
 http.on('timeout',socket=>socket.destroy());
 return http;
}
