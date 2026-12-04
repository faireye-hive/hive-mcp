import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {registerTools,registerPrompts} from './tools';
import {registerExtensions} from './extensions';
import type {Monitor} from './monitoring/monitor';
export function createMcp(monitor?:Monitor){
 const server=new McpServer({name:'hive-mcp',version:'1.0.0-rc.1'});
 registerTools(server);registerPrompts(server);registerExtensions(server,monitor);
 return server;
}
