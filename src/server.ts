import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {registerTools,registerPrompts} from './tools';
import {registerExtensions} from './extensions';
import type {Monitor} from './monitoring/monitor';
export function createMcp(monitor?:Monitor){
 const server=new McpServer({name:'hive-mcp',version:'0.9.0'});
 registerTools(server);registerPrompts(server);registerExtensions(server,monitor);
 return server;
}
