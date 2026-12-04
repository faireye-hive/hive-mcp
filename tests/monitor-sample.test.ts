import {sample} from '../src/monitoring/sample';
import {specSchema} from '../src/monitoring/model';
import {rpc,NODE} from '../src/extensions/rpc';
import {engineFindOne} from '../src/extensions/engine-query';
jest.mock('../src/extensions/rpc',()=>({NODE:'https://api.hive.blog/',rpc:jest.fn()}));
jest.mock('../src/extensions/engine-query',()=>({engineFindOne:jest.fn()}));
const hive=rpc as jest.Mock,engine=engineFindOne as jest.Mock;
beforeEach(()=>{hive.mockReset();engine.mockReset();});
const spec=(kind:string,target:string)=>specSchema.parse({kind,target});
test('market price and pool reserve fields',async()=>{
 engine.mockResolvedValueOnce({lastPrice:'0.123'}).mockResolvedValueOnce({baseQuantity:'12',quoteQuantity:'20.5'});
 expect(await sample(spec('price','BEE'))).toEqual({type:'metrics',values:{lastPrice:0.123}});
 expect(await sample(spec('pool','SWAP.HIVE:BEE'))).toEqual({type:'metrics',values:{baseQuantity:12,quoteQuantity:20.5}});
 expect(engine.mock.calls).toEqual([['market','metrics',{symbol:'BEE'}],['marketpools','pools',{tokenPair:'SWAP.HIVE:BEE'}]]);
});
test('reject missing market values instead of treating as zero',async()=>{engine.mockResolvedValue({});await expect(sample(spec('price','BEE'))).rejects.toThrow();});
test('mention notifications use identity and omit unrelated event data',async()=>{
 hive.mockResolvedValue([{id:1,type:'vote'},{id:2,type:'mention',msg:'hello',url:'@bob/post'}]);
 const s=await sample(spec('mentions','alice'));expect(s).toMatchObject({type:'items',items:[{id:expect.any(String)},{data:{type:'mention',message:'hello'}}]});
 expect(hive).toHaveBeenCalledWith(NODE,'bridge.account_notifications',{account:'alice',limit:50});
});
test('native transfer history excludes memos and non-transfer data',async()=>{
 hive.mockResolvedValue([[1,{op:['vote',{}],trx_id:'a'}],[2,{op:['transfer',{from:'bob',to:'alice',amount:'2.000 HIVE',memo:'secret'}],trx_id:'b'}]]);
 const s=await sample(spec('transfers','alice'));expect(JSON.stringify(s)).not.toContain('secret');expect(s).toMatchObject({type:'items',items:[{data:{amount:'2.000 HIVE',direction:'incoming'}},{id:expect.any(String)}]});
});
test('Snaps reads latest container then replies',async()=>{
 hive.mockResolvedValueOnce([{author:'peak.snaps',permlink:'old',created:'2026-01-01'},{author:'peak.snaps',permlink:'new',created:'2026-01-02'}]).mockResolvedValueOnce([{author:'alice',permlink:'snap',created:'2026-01-02'}]);
 expect(await sample(spec('snaps','peak.snaps'))).toMatchObject({type:'items',items:[{data:{author:'alice',container:'new'}}]});
 expect(hive.mock.calls[1]).toEqual([NODE,'condenser_api.get_content_replies',['peak.snaps','new']]);
});
