import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerOpenRpcTools } from './openrpc';
import { registerEngineTools } from './engine';
import { registerSocialTools } from './social';
import { registerAccountTools } from './accounts';
import { registerHafsqlTools } from './hafsql';
import { registerProviderTools } from './providers';
export { compactReplies } from './social';
export function registerExtensions(server:McpServer){
 registerOpenRpcTools(server);
 registerEngineTools(server);
 registerSocialTools(server);
 registerAccountTools(server);
 registerHafsqlTools(server);
 registerProviderTools(server);
}
