import {createDraft,verifyDraft,readDraftPolicy,rejectKeyEnvironment,digest,operationFor} from '../src/security/drafts';
const policy=readDraftPolicy({HIVE_MCP_DRAFTS:'1',HIVE_MCP_DRAFT_ACCOUNT:'alice',HIVE_MCP_DRAFT_OPERATIONS:'vote,comment,post,transfer',HIVE_MCP_TRANSFER_MAX:'5.000',HIVE_MCP_TRANSFER_RECIPIENTS:'bob'});
const now=1700000000000;
const vote={author:'bob',permlink:'test-post',weight:5000};
describe('draft permissions and integrity',()=>{
 test('disabled by default',()=>expect(()=>createDraft('vote',vote,readDraftPolicy({}),now)).toThrow('not permitted'));
 test('refuses private keys without leaking values',()=>{expect(()=>rejectKeyEnvironment({HIVE_ACTIVE_KEY:'DO_NOT_LOG'})).toThrow('Private Hive credentials');});
 test('requires explicit transfer limit and recipients',()=>expect(()=>readDraftPolicy({HIVE_MCP_DRAFTS:'1',HIVE_MCP_DRAFT_ACCOUNT:'alice',HIVE_MCP_DRAFT_OPERATIONS:'transfer'})).toThrow());
 test('vote has configured actor and no approval',()=>{const d=createDraft('vote',vote,policy,now);expect(d).toMatchObject({signed:false,broadcast:false,requiresExternalApproval:true,payload:{account:'alice',authority:'posting',operations:[['vote',{voter:'alice',...vote}]]}});expect(verifyDraft(d,policy,now)).toEqual(d.payload);});
 test('rejects injected actor and approval',()=>{expect(()=>createDraft('vote',{...vote,voter:'evil'},policy,now)).toThrow();expect(()=>createDraft('vote',{...vote,approved:true},policy,now)).toThrow();});
 test('rejects expired and future drafts',()=>{const d=createDraft('vote',vote,policy,now);expect(()=>verifyDraft(d,policy,now+300000)).toThrow('expired');expect(()=>verifyDraft(d,policy,now-1)).toThrow();});
 test('rejects changed contents and rehashed out-of-policy operation',()=>{const d=createDraft('vote',vote,policy,now);const p={...d.payload,operations:[['vote',{...vote,voter:'evil'}]]};expect(()=>verifyDraft({...d,payload:p},policy,now)).toThrow();expect(()=>verifyDraft({...d,payload:p,sha256:digest(p)},policy,now)).toThrow('Unexpected operation');});
 test('transfer exact amount and required authority',()=>{const d=createDraft('transfer',{to:'bob',amount:'5.000',currency:'HBD'},policy,now);expect(d.payload.authority).toBe('active');expect(d.payload.operations[0][1]).toMatchObject({from:'alice',to:'bob',amount:'5.000 HBD'});expect(verifyDraft(d,policy,now)).toEqual(d.payload);});
 test.each([{to:'bob',amount:'5.001',currency:'HIVE'},{to:'eve',amount:'1.000',currency:'HIVE'},{to:'bob',amount:'0.000',currency:'HIVE'},{to:'bob',amount:'1e2',currency:'HIVE'},{to:'bob',amount:'1.000',currency:'BEE'},{to:'bob',amount:'1.000',currency:'HIVE',memo:'#encrypted'}])('rejects invalid transfer %p',p=>expect(()=>createDraft('transfer',p,policy,now)).toThrow());
 test('post and comment revalidate',()=>{for(const d of [createDraft('post',{permlink:'hello',title:'Hello',body:'World',tags:['hive']},policy,now),createDraft('comment',{parentAuthor:'bob',parentPermlink:'hello',permlink:'reply',body:'Hi'},policy,now)])expect(verifyDraft(d,policy,now)).toEqual(d.payload);});
 test('different local policy rejects draft',()=>{const d=createDraft('vote',vote,policy,now);expect(()=>verifyDraft(d,{...policy,allowed:[]},now)).toThrow('not permitted');});
});
