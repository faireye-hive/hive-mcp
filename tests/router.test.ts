import { ReadRouter,RpcFailure,rpcCandidates,HIVE_NODES,ENGINE_CONTRACTS,ENGINE_BLOCKCHAIN } from '../src/extensions/router';
import { boundedJson } from '../src/utils/response';
import { queryRoute } from '../src/extensions/providers';

describe('read router',()=>{
 test('only one call on success, cache hit returns independent data',async()=>{
  const call=jest.fn().mockResolvedValue({value:1});const r=new ReadRouter(call);
  const a=await r.read(HIVE_NODES,'method',{});(a as any).value=2;
  expect(await r.read(HIVE_NODES,'method',{})).toEqual({value:1});
  expect(call).toHaveBeenCalledTimes(1);expect(r.status().cache.hits).toBe(1);
 });
 test('coalesces identical concurrent requests',async()=>{
  const call=jest.fn().mockResolvedValue([1]);const r=new ReadRouter(call);
  await Promise.all([r.read(HIVE_NODES,'method',{}),r.read(HIVE_NODES,'method',{})]);
  expect(call).toHaveBeenCalledTimes(1);expect(r.status().cache.coalesced).toBe(1);
 });
 test('expires cached values',async()=>{
  let now=100;const call=jest.fn().mockResolvedValue(1);const r=new ReadRouter(call,()=>now,1000,10);
  await r.read(HIVE_NODES,'method',{});now=111;await r.read(HIVE_NODES,'method',{});expect(call).toHaveBeenCalledTimes(2);
 });
 test('fallback is sequential and remembers unsupported method per node',async()=>{
  const call=jest.fn().mockRejectedValueOnce(new RpcFailure('not found','unsupported')).mockResolvedValue(1);
  const r=new ReadRouter(call,()=>100,1000,0);
  await r.read(HIVE_NODES,'m',{});await r.read(HIVE_NODES,'m',{});expect(call.mock.calls.map(c=>c[0])).toEqual([HIVE_NODES[0],HIVE_NODES[1],HIVE_NODES[1]]);
  expect(r.status().fallbacks).toBe(1);
 });
 test('no fallback for invalid parameters or local limits',async()=>{
  const call=jest.fn().mockRejectedValue(new RpcFailure('bad params','terminal'));const r=new ReadRouter(call);
  await expect(r.read(HIVE_NODES,'m',{})).rejects.toThrow('bad params');expect(call).toHaveBeenCalledTimes(1);
 });
 test('network failure cools node and uses compatible alternate',async()=>{
  const call=jest.fn().mockRejectedValueOnce(new RpcFailure('timeout','retry')).mockResolvedValue(1);
  const r=new ReadRouter(call,()=>100,1000,0);await r.read(ENGINE_CONTRACTS,'find',{});await r.read(ENGINE_CONTRACTS,'find',{});expect(call.mock.calls.map(c=>c[0])).toEqual([ENGINE_CONTRACTS[0],ENGINE_CONTRACTS[1],ENGINE_CONTRACTS[1]]);
 });
 test('never routes writes or across protocols',()=>{
  expect(rpcCandidates(HIVE_NODES[0],'network_broadcast_api.broadcast_transaction')).toEqual([]);
  expect(rpcCandidates(ENGINE_CONTRACTS[0],'find')).toEqual(ENGINE_CONTRACTS);
  expect(rpcCandidates(ENGINE_BLOCKCHAIN[0],'getStatus')).toEqual(ENGINE_BLOCKCHAIN);
  expect(rpcCandidates(HIVE_NODES[0],'bridge.account_notifications')).toEqual(HIVE_NODES);
  expect(rpcCandidates('https://example.com/','find')).toEqual([]);
 });
 test('cache obeys byte limit',async()=>{const r=new ReadRouter(async()=> 'x'.repeat(1000),Date.now,200);await r.read(HIVE_NODES,'m',{});expect(r.status().cache.entries).toBe(0);});
});
describe('response and provider routing',()=>{
 test('keeps structured rows and repairs page cursor',()=>{
  const rows=Array.from({length:10},(_,i)=>({id:i,body:'a'.repeat(600)}));
  const text=boundedJson({rows,offset:20,returned:10,nextOffset:30},2000);
  const p=JSON.parse(text);expect(text.length).toBeLessThanOrEqual(2000);expect(p.truncated).toBe(true);expect(p.rows.length).toBeGreaterThan(0);expect(p.nextOffset).toBe(20+p.rows.length);
 });
 test('uses compact JSON before truncation',()=>{const data=Array.from({length:60},()=>({x:'abc',y:1}));expect(JSON.parse(boundedJson(data,2000))).toEqual(data);});
 test('provider choice keeps layers separate',()=>{expect(queryRoute('engine_tokens',true).provider).toBe('hive_engine');expect(queryRoute('indexed_history',false)).toMatchObject({provider:'hafsql_rest',alternative:null});expect(queryRoute('sql_table',false)).toMatchObject({enabled:false,tools:[]});});
});

test('oversized first row does not advertise a non-advancing cursor',()=>{const p=JSON.parse(boundedJson({rows:[{body:'x'.repeat(5000)}],offset:0,returned:1,nextOffset:1},2000));expect(p).toMatchObject({pageBlocked:true,returned:0,nextOffset:null});});
