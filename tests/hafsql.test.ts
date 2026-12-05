import { hafUrl,listHafEndpoints,hafSpec,restEnabled } from '../src/extensions/hafsql-rest';
import { buildHafQuery,sqlEnabled,sqlConnectionEnv,sqlTransportMode } from '../src/extensions/hafsql-db';
import { rankReplies,compactPosts } from '../src/extensions/social';
import fixture from './fixtures/hafsql-openapi.json';
const spec=fixture as any;
describe('HAFSQL REST safety',()=>{
 test('discovers GET only',()=>expect(listHafEndpoints(spec,'',20)).toEqual([{path:'/accounts/{account}',summary:'Account example'}]));
 test('builds fixed host GET with path and limit',()=>expect(hafUrl(spec,'/accounts/{account}',{account:'alice.test',limit:10})).toBe('https://rpc.mahdiyari.info/hafsql/accounts/alice.test?limit=10'));
 test('defaults documented limit',()=>expect(hafUrl(spec,'/accounts/{account}',{account:'alice'})).toContain('limit=20'));
 test.each([{account:'../bad'},{account:'alice',limit:1000},{account:'alice',limit:'10'},{account:'alice',other:1},{}])('rejects invalid arguments %p',args=>expect(()=>hafUrl(spec,'/accounts/{account}',args as any)).toThrow());
 test('rejects unknown and write endpoints',()=>{expect(()=>hafUrl(spec,'/write',{})).toThrow();expect(()=>hafUrl(spec,'https://example.com',{})).toThrow();});
});
describe('HAFSQL SQL builder',()=>{
 const base={table:'accounts',columns:['name'],filters:[{column:'name',op:'eq' as const,value:"alice'; DROP TABLE x; --"}],limit:10};
 test('keeps values outside SQL text',()=>{const q=buildHafQuery(base);expect(q.sql).toContain("WHERE \"name\" = :'v0'");expect(q.sql).not.toContain('DROP');expect(q.vars.v0).toContain('DROP');});
 test('rejects injected identifiers',()=>expect(()=>buildHafQuery({...base,table:'accounts; DROP TABLE x'})).toThrow());
 test('rejects unbounded read',()=>expect(()=>buildHafQuery({...base,filters:[]})).toThrow());
 test('rejects oversized limit',()=>expect(()=>buildHafQuery({...base,limit:1000})).toThrow());
 test('requires explicit opt in and password',()=>{const old=process.env.HAFSQL_SQL_ENABLED;try{process.env.HAFSQL_SQL_ENABLED='0';expect(sqlEnabled()).toBe(false);}finally{if(old===undefined)delete process.env.HAFSQL_SQL_ENABLED;else process.env.HAFSQL_SQL_ENABLED=old;}});
});
describe('social compact results',()=>{
 test('ranks all 500 replies before slicing',()=>{const rows=Array.from({length:500},(_,i)=>({author:'alice',permlink:String(i),net_votes:i,created:String(i)}));expect(rankReplies(rows,'votes').slice(10,20)[0].permlink).toBe('489');expect(rows[0].permlink).toBe('0');});
 test('caps post bodies',()=>expect(compactPosts([{author:'alice',permlink:'a',body:'x'.repeat(2000)}])[0].body.length).toBe(600));
});

test('SQL enforces verified TLS, read-only and isolated libpq environment',()=>{const env=sqlConnectionEnv({HAFSQL_SQL_PASSWORD:'public-test',HAFSQL_SSLROOTCERT:'/trusted/ca.pem',PGSSLMODE:'disable',PGSERVICE:'untrusted',PGOPTIONS:'-c default_transaction_read_only=off'});expect(env.PGSSLMODE).toBe('verify-full');expect(env.PGSSLROOTCERT).toBe('/trusted/ca.pem');expect(env.PGGSSENCMODE).toBe('disable');expect(env.PGOPTIONS).toContain('default_transaction_read_only=on');expect(env.PGSERVICE).toBeUndefined();});

test('both HAFSQL providers disabled by default',async()=>{expect(restEnabled({})).toBe(false);expect(sqlEnabled({})).toBe(false);const old=process.env.HAFSQL_REST_ENABLED;const spy=jest.spyOn(globalThis,'fetch');try{process.env.HAFSQL_REST_ENABLED='0';await expect(hafSpec()).rejects.toThrow('REST disabled');expect(spy).not.toHaveBeenCalled();}finally{spy.mockRestore();if(old===undefined)delete process.env.HAFSQL_REST_ENABLED;else process.env.HAFSQL_REST_ENABLED=old;}});
test('plaintext is explicit, public-only and local-only',()=>{const env={HAFSQL_SQL_ENABLED:'1',HAFSQL_SQL_PASSWORD:'hafsql_public',HAFSQL_SQL_ALLOW_INSECURE:'1'};expect(sqlEnabled(env)).toBe(true);expect(sqlConnectionEnv(env).PGSSLMODE).toBe('disable');expect(sqlConnectionEnv(env).PGOPTIONS).toContain('default_transaction_read_only=on');expect(sqlTransportMode({})).toBe('verify-full');expect(sqlEnabled({...env,HAFSQL_SQL_PASSWORD:'private-secret'})).toBe(false);expect(()=>sqlConnectionEnv({...env,HAFSQL_SQL_PASSWORD:'private-secret'})).toThrow();expect(()=>sqlConnectionEnv({...env,HAFSQL_SQL_ENABLED:'0'})).toThrow();expect(sqlEnabled({...env,HIVE_MCP_TRANSPORT:'http'})).toBe(false);expect(()=>sqlConnectionEnv({...env,HIVE_MCP_TRANSPORT:'http'})).toThrow();});
