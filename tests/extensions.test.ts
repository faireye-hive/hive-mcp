import { isReadMethod,request,rpc } from '../src/extensions/rpc';
import { compactReplies } from '../src/extensions/social';
import { calculateHivePower } from '../src/extensions/accounts';
import { safe,formatResult } from '../src/extensions/common';
import { successJson } from '../src/utils/response';

describe('read-only policy',()=>{
 test.each(['condenser_api.get_accounts','bridge.get_account_posts','rc_api.find_rc_accounts'])('allows %s',m=>expect(isReadMethod(m)).toBe(true));
 test.each(['condenser_api.broadcast_transaction','network_broadcast_api.broadcast_transaction','debug_node_api.get_json_schema','chain_api.push_transaction','network_node_api.add_node','wallet_bridge_api.get_private_key','unknown_api.get_data'])('blocks %s',m=>expect(isReadMethod(m)).toBe(false));
});
describe('Hive Power',()=>{
 const account={vesting_shares:'1000.000000 VESTS',received_vesting_shares:'200.000000 VESTS',delegated_vesting_shares:'100.000000 VESTS'};
 const props={total_vesting_fund_hive:'100.000 HIVE',total_vesting_shares:'10000.000000 VESTS'};
 test('calculates owned and effective HP',()=>expect(calculateHivePower(account,props)).toEqual({ownedHivePower:10,effectiveHivePower:11}));
 test('rejects zero ratio denominator',()=>expect(()=>calculateHivePower(account,{...props,total_vesting_shares:'0.000000 VESTS'})).toThrow());
 test('rejects wrong asset units',()=>expect(()=>calculateHivePower(account,{...props,total_vesting_fund_hive:'100.000 HBD'})).toThrow());
});
describe('reply selection',()=>{
 const rows=[{author:'alice',permlink:'a',created:'2026-01-01',net_votes:5,body:'x'.repeat(2000)},{author:'bob',permlink:'b',created:'2026-01-02',net_votes:1}];
 test('ranks votes and bounds bodies',()=>expect(compactReplies(rows,'votes',1)[0].body.length).toBe(1000));
 test('ranks newest first without mutating input',()=>{expect(compactReplies(rows,'latest',1)[0].author).toBe('bob');expect(rows[0].author).toBe('alice');});
 test('drops malformed rows',()=>expect(compactReplies([null,{},...rows],'latest',5)).toHaveLength(2));
 test('rejects invalid limits',()=>expect(()=>compactReplies(rows,'latest',0)).toThrow());
});
describe('response bounds',()=>{
 test('keeps oversized results valid JSON, including escaped text',()=>{const result=successJson({body:'"\\\n'.repeat(30000)});expect(result.content[0].text.length).toBeLessThanOrEqual(24000);expect(JSON.parse(result.content[0].text).truncated).toBe(true);});
 test('returns structured error for absent results',()=>expect(formatResult(undefined).isError).toBe(true));
 test('captures rejected requests',async()=>expect((await safe(async()=>{throw Error('offline')})).isError).toBe(true));
});

describe('mocked HTTP transport',()=>{
 afterEach(()=>jest.restoreAllMocks());
 test('uses POST and refuses redirects',async()=>{
  const mock=jest.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({jsonrpc:'2.0',id:1,result:[{name:'alice'}]})));
  expect(await rpc('https://api.hive.blog/','condenser_api.get_accounts',[['alice']])).toEqual([{name:'alice'}]);
  expect(mock).toHaveBeenCalledWith('https://api.hive.blog/',expect.objectContaining({method:'POST',redirect:'error'}));
 });
 test('rejects oversized responses',async()=>{
  jest.spyOn(globalThis,'fetch').mockResolvedValue(new Response('x'.repeat(100)));
  await expect(request('https://developers.hive.io/',undefined,10)).rejects.toThrow('Response too large');
 });
 test('propagates JSON-RPC errors',async()=>{
  jest.spyOn(globalThis,'fetch').mockImplementation(async()=>new Response(JSON.stringify({error:{code:-32601,message:'Method not found'}})));
  await expect(rpc('https://api.hive.blog/','condenser_api.get_nonexistent_test_method',[])).rejects.toThrow('Method not found');
 });
});

test('public RPC refusal uses configured alternate without retrying denied endpoint',async()=>{
 const spy=jest.spyOn(globalThis,'fetch').mockResolvedValueOnce(new Response('',{status:403})).mockImplementation(async()=>new Response(JSON.stringify({jsonrpc:'2.0',id:1,result:[{symbol:'BEE'}]})));
 try{const result=await rpc('https://api.hive-engine.com/rpc/contracts','find',{contract:'tokens',table:'tokens',query:{symbol:'BEE'},limit:1});expect(result).toEqual([{symbol:'BEE'}]);expect(spy.mock.calls.map(c=>c[0])).toEqual(['https://api.hive-engine.com/rpc/contracts','https://api.primersion.com/contracts']);}finally{spy.mockRestore();}
});

test('invalid RPC envelope is not accepted or cached',async()=>{const spy=jest.spyOn(globalThis,'fetch').mockImplementation(async()=>new Response(JSON.stringify({jsonrpc:'2.0',id:999,result:{unexpected:true}})));try{await expect(rpc('https://api.hive-engine.com/rpc/blockchain','getBlockInfo',{blockNumber:123456})).rejects.toThrow('Invalid RPC response');}finally{spy.mockRestore();}});
