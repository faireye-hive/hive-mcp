import { isReadMethod } from '../src/extensions/rpc';
import { compactReplies } from '../src/extensions';
describe('dynamic RPC policy',()=>{
 test('allows known read methods',()=>{expect(isReadMethod('condenser_api.get_accounts')).toBe(true);expect(isReadMethod('bridge.get_account_posts')).toBe(true);});
 test('denies mutations and debug methods',()=>{for(const m of ['condenser_api.broadcast_transaction','network_broadcast_api.broadcast_transaction','debug_node_api.get_json_schema','chain_api.push_transaction','network_node_api.add_node','wallet_bridge_api.get_private_key'])expect(isReadMethod(m)).toBe(false);});
 test('ranks replies by votes or date and caps output',()=>{const rows=[{author:'a',created:'2026-01-01',net_votes:5,body:'x'.repeat(2000)},{author:'b',created:'2026-01-02',net_votes:1}];expect(compactReplies(rows,'votes',1)[0].body.length).toBe(1000);expect(compactReplies(rows,'latest',1)[0].author).toBe('b');});
});
