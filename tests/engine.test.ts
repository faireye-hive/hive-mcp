import { searchContracts,contractTables } from '../src/extensions/engine-catalog';
import { validateQuery,enginePage,engineFindOne,engineContract,summarizeBlock,ENGINE_CHAIN,projectionSchema } from '../src/extensions/engine-query';
import { ENGINE,rpc } from '../src/extensions/rpc';
jest.mock('../src/extensions/rpc',()=>({...jest.requireActual('../src/extensions/rpc'),rpc:jest.fn()}));
const mock=rpc as jest.Mock;
beforeEach(()=>mock.mockReset());

describe('reference catalog',()=>{
 test('indexes tokens and pools',()=>{expect(searchContracts('liquidityPositions')).toEqual([{name:'marketpools',tables:['pools','liquidityPositions','params']}]);expect(searchContracts('')).toHaveLength(25);});
 test('normalizes arrays and objects from deployed metadata',()=>{
  expect(contractTables('tokens',['tokens_balances','tokens_tokens'])).toEqual(['balances','tokens']);
  expect(contractTables('tokens',{tokens_balances:{},tokens_tokens:{}})).toEqual(['balances','tokens']);
 });
});
describe('query validation',()=>{
 test('accepts ordinary filters',()=>expect(()=>validateQuery({symbol:'BEE',$or:[{account:'alice'},{stake:{$gt:'0'}}]})).not.toThrow());
 test.each([{$where:'return true'},{$function:{}},{$regex:'(a+)+$'},{'__proto__.x':1},{constructor:1},JSON.parse('{"__proto__":{"x":1}}')])('rejects unsafe query %p',q=>expect(()=>validateQuery(q)).toThrow());
 test('rejects overlong arrays',()=>expect(()=>validateQuery({symbol:{$in:Array(51).fill('BEE')}})).toThrow());
 test('projection supports only 0 and 1',()=>{expect(projectionSchema.safeParse({symbol:1,metadata:0}).success).toBe(true);expect(projectionSchema.safeParse({symbol:{$slice:2}}).success).toBe(false);});
});
describe('RPC requests',()=>{
 test('passes documented find params and paginates',async()=>{
  mock.mockResolvedValue([{symbol:'BEE'},{symbol:'LEO'}]);
  const page=await enginePage('tokens','tokens',{},2,4,[{index:'symbol',descending:false}],{symbol:1});
  expect(mock).toHaveBeenCalledWith(ENGINE,'find',{contract:'tokens',table:'tokens',query:{},limit:2,offset:4,indexes:[{index:'symbol',descending:false}],project:{symbol:1}});
  expect(page.nextOffset).toBe(6);
 });
 test('short page has no next offset',async()=>{mock.mockResolvedValue([]);expect((await enginePage('tokens','tokens',{},2,0)).nextOffset).toBeNull();});
 test('rejects invalid filter before RPC',async()=>{await expect(enginePage('tokens','tokens',{$where:'x'},2,0)).rejects.toThrow();expect(mock).not.toHaveBeenCalled();});
 test('findOne null is valid',async()=>{mock.mockResolvedValue(null);expect(await engineFindOne('tokens','balances',{account:'alice'})).toBeNull();expect(mock).toHaveBeenCalledWith(ENGINE,'findOne',{contract:'tokens',table:'balances',query:{account:'alice'}});});
 test('getContract uses name param',async()=>{mock.mockResolvedValue({name:'tokens',tables:{}});expect((await engineContract('tokens')).name).toBe('tokens');expect(mock).toHaveBeenCalledWith(ENGINE,'getContract',{name:'tokens'});});
 test('missing contract fails',async()=>{mock.mockResolvedValue(null);await expect(engineContract('unknown')).rejects.toThrow('Contract not found');});
 test('block summary omits transactions by default',()=>{const b={blockNumber:1,transactions:[{}],virtualTransactions:[]};expect(summarizeBlock(b,false)).toEqual({blockNumber:1,transactionCount:1,virtualTransactionCount:0});expect(summarizeBlock(b,true)).toHaveProperty('transactions');expect(ENGINE_CHAIN).toMatch(/\/blockchain$/);});
});
