import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerOpenRpcTools } from './openrpc';
import { registerEngineTools } from './engine';
import { registerSocialTools } from './social';
import { registerAccountTools } from './accounts';
import { registerHafsqlTools } from './hafsql';
import { registerProviderTools } from './providers';
import { registerDiscoveryTools } from './discovery-tools';
import { registerDraftTools } from './draft-tools';
import { registerMonitoringTools } from './monitoring';
import type {Monitor} from '../monitoring/monitor';
export { compactReplies } from './social';
export function registerExtensions(server:McpServer,monitor?:Monitor){
 registerOpenRpcTools(server);
 registerEngineTools(server);
 registerSocialTools(server);
 registerAccountTools(server);
 registerHafsqlTools(server);
 registerProviderTools(server);
 registerDiscoveryTools(server);
 registerDraftTools(server);
 registerMonitoringTools(server,monitor);
}
