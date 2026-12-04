#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerTools, registerPrompts } from './tools';
async function main(){
 const server=new McpServer({name:'hive-mcp',version:'0.1.0'});
 registerTools(server);registerPrompts(server);
 await server.connect(new StdioServerTransport());
}
main().catch(e=>{console.error(e);process.exitCode=1;});
