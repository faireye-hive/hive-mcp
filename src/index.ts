#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerTools, registerPrompts } from './tools';
import { registerExtensions } from './extensions';
async function main(){
 const server=new McpServer({name:'hive-mcp',version:'0.3.0'});
 registerTools(server);registerPrompts(server);registerExtensions(server);
 await server.connect(new StdioServerTransport());
}
main().catch(e=>{console.error(e);process.exitCode=1;});
