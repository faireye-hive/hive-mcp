import {normalize,searchTools,toolCatalog,relevance} from '../src/extensions/discovery';
import {findMethods,validateRpcParams} from '../src/extensions/openrpc-schema';
import {listHafEndpoints} from '../src/extensions/hafsql-rest';
import haf from './fixtures/hafsql-openapi.json';
describe('local bilingual tool retrieval',()=>{
 test('normalizes accents and punctuation',()=>expect(normalize('Cotação de HIVE_ENGINE')).toBe('cotacao de hive engine'));
 test('indexes every tool exactly once',()=>{expect(toolCatalog).toHaveLength(76);expect(new Set(toolCatalog.map(x=>x.name)).size).toBe(76);});
 test.each([['qual meu Hive Power','get_hive_power'],['saldo do token BEE','get_engine_balances'],['cotação do token','get_token_price'],['snaps mais votados','get_snaps_page']])('ranks %s', (q,name)=>expect(searchTools(q,undefined,3,false)[0]?.name).toBe(name));
 test('respects provider and SQL configuration',()=>{expect(searchTools('saldo','hive_engine',10,false).every(x=>x.provider==='hive_engine')).toBe(true);expect(searchTools('postgres tabela',undefined,20,false).some(x=>x.name==='hafsql_query_table')).toBe(false);expect(searchTools('postgres tabela',undefined,20,true).some(x=>x.name==='hafsql_query_table')).toBe(true);});
 test('returns no result for unmatched text',()=>expect(searchTools('zzzxxyyqq',undefined,3,false)).toEqual([]));
 test('recognizes bilingual synonyms',()=>expect(relevance('saldo','balance')).toBeGreaterThan(0));
});
describe('RPC schema checks',()=>{
 const method={name:'condenser_api.get_accounts',paramStructure:'by-position',params:[{name:'accounts',required:true,schema:{type:'array'}}]};
 test('accepts positional parameters',()=>expect(validateRpcParams(method,[['alice']])).toEqual([['alice']]));
 test('rejects missing and wrong type',()=>{expect(()=>validateRpcParams(method,[])).toThrow('Missing');expect(()=>validateRpcParams(method,['alice'])).toThrow('Wrong parameter type');expect(()=>validateRpcParams(method,{})).toThrow('Wrong parameter structure');});
 test('validates named parameters',()=>{const m={name:'database_api.find_accounts',paramStructure:'by-name',params:[{name:'accounts',required:true,schema:{type:'array'}}]};expect(validateRpcParams(m,{accounts:['alice']})).toEqual({accounts:['alice']});expect(()=>validateRpcParams(m,{})).toThrow('Missing');});
 test('filters write methods from search',()=>expect(findMethods([method,{name:'network_broadcast_api.broadcast_transaction'}],'',undefined,10).map(x=>x.name)).toEqual([method.name]));
 test('searches HAFSQL in Portuguese',()=>expect(listHafEndpoints(haf,'conta',10)[0]?.path).toBe('/accounts/{account}'));
});

test('draft suggestions obey permissions',()=>{expect(searchTools('preparar transferencia',undefined,20,false).some(x=>x.name==='prepare_hive_transfer')).toBe(false);expect(searchTools('preparar transferencia',undefined,20,false,['transfer']).some(x=>x.name==='prepare_hive_transfer')).toBe(true);});

test('monitor recommendations respect operator opt-in',()=>{expect(searchTools('monitorar preço token BEE',undefined,20,false).some(x=>x.name==='watch_token_price')).toBe(false);expect(searchTools('monitorar preço token BEE',undefined,3,false,[],true)[0]?.name).toBe('watch_token_price');});

test('REST discovery recommendations require opt-in',()=>{expect(searchTools('hafsql','hafsql_rest',10,false)).toEqual([]);expect(searchTools('hafsql','hafsql_rest',10,false,[],false,true).length).toBeGreaterThan(0);});
