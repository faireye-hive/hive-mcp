// Local bilingual retrieval: no model, embeddings, or network requests.
export type ToolEntry={name:string;provider:string;description:string;aliases:string};
const groups:Record<string,string[]>={
 'balance':['saldo','saldos','balance','balances','carteira','wallet'],
 'power':['hp','hive power','poder hive','vesting','vests'],
 'stake':['stake','staked','staking','apostado','bloqueado','delegacao','delegation'],
 'price':['preco','cotacao','price','quote','valor'],
 'token':['token','tokens','hive engine','hive-engine'],
 'pool':['pool','pools','liquidez','liquidity','diesel'],
 'post':['post','posts','publicacao','publicacoes','artigo','blog'],
 'reply':['reply','replies','comentario','comentarios','resposta','respostas'],
 'follower':['follower','followers','seguidor','seguidores'],
 'community':['community','communities','comunidade','comunidades'],
 'history':['historico','history','operacoes','transactions','transacoes'],
 'notification':['notificacao','notificacoes','notification','notifications'],
 'account':['conta','account','usuario','user','perfil','profile'],
 'order':['ordem','ordens','order','orders','order book'],
 'trade':['trade','trades','negociacao','negociacoes'],
 'block':['bloco','blocos','block','blocks'],
 'savings':['savings','poupanca','economias'],
 'reward':['recompensa','recompensas','reward','rewards'],
 'search':['buscar','busca','pesquisar','search','find'],
 'method':['metodo','metodos','method','methods'],
 'table':['tabela','tabelas','table','tables'],
 'contract':['contrato','contratos','contract','contracts'],
 'status':['status','saude','health','latencia','latency']
};
export function normalize(s:string){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[_./-]+/g,' ').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();}
const stop=new Set('a o as os de da do das dos e em no na nos nas um uma meu minha me qual quais quanto quantos como quero ver consultar saber mostrar para por com the a an of for to my is are what how get show tell please'.split(' '));
function words(s:string){return normalize(s).split(' ').filter(x=>x&&!stop.has(x));}
function contains(text:string,phrase:string){return (' '+text+' ').includes(' '+phrase+' ');}
export function relevance(query:string,text:string){
 const q=normalize(query),h=normalize(text);if(!q)return 1;
 let score=contains(h,q)?12:0;
 const seen=new Set<string>();
 for(const w of words(q)){if(seen.has(w))continue;seen.add(w);if(contains(h,w))score+=4;}
 for(const [key,aliases] of Object.entries(groups)){
  if(aliases.some(a=>contains(q,normalize(a)))&&[key,...aliases].some(a=>contains(h,normalize(a))))score+=5;
 }
 return score;
}
export function rank<T>(items:readonly T[],query:string,text:(item:T)=>string,limit:number){
 return items.map((item,i)=>({item,score:relevance(query,text(item)),i})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,limit).map(({item,score})=>({item,score}));
}
const entries:ToolEntry[]=[];
function add(provider:string,rows:readonly (readonly [string,string,string])[]){for(const [name,description,aliases] of rows)entries.push({name,provider,description,aliases});}
add('hive_rpc',[
 ['get_account_info','Detailed public account information','conta usuario perfil authorities'],
 ['get_account_history','Recent account operations','historico operacoes transacoes transferencia'],
 ['get_vesting_delegations','Outgoing vesting delegations','delegacao hp hive power'],
 ['get_post_content','Read a specific post','ler artigo publicacao'],
 ['get_posts_by_tag','Posts by tag and ranking','tag trending hot criado'],
 ['get_posts_by_user','User blog or feed','feed amigos posts'],
 ['get_chain_properties','Blockchain global properties','propriedades blockchain'],
 ['get_hive_power','Owned and effective Hive Power','hp saldo hive power vesting'],
 ['get_hive_balances','HIVE HBD balances, savings and rewards','saldo hive hbd poupanca recompensas power down'],
 ['get_hive_rc','Resource credits','rc creditos recursos'],
 ['get_latest_replies','Recent direct replies','comentarios respostas'],
 ['get_latest_snaps','Recent peak.snaps direct replies','snaps microblog'],
 ['get_snaps_page','Paginated snaps sorted by latest or votes','snaps microblog mais votados recentes'],
 ['get_hive_profile','Public social profile','perfil usuario conta'],
 ['get_hive_followers','Followers of an account','seguidores'],
 ['get_hive_following','Accounts followed','seguindo following'],
 ['get_hive_community','Community details','comunidade'],
 ['list_hive_communities','Search communities','buscar comunidades'],
 ['get_community_subscribers','Community subscribers','inscritos membros'],
 ['get_hive_subscriptions','Account community subscriptions','inscricoes comunidades'],
 ['get_community_posts','Ranked community posts','publicacoes comunidade trending'],
 ['get_hive_account_posts','Account posts feed comments replies','feed amigos posts comentarios'],
 ['get_hive_notifications','Recent account notifications','notificacoes mencoes'],
 ['get_hive_discussion','Discussion thread','conversa thread comentarios'],
 ['list_methods','Search official RPC methods','metodos api openrpc'],
 ['get_method_schema','Method parameter schema','parametros metodo'],
 ['hive_rpc_call','Generic catalogued read RPC','consulta generica rpc'],
 ['fetch_doc_page','Read developer documentation','documentacao hive']
]);
add('hive_engine',[
 ['get_engine_tokens','Token definitions','tokens hive engine simbolo'],
 ['get_engine_balances','Token balances and stake','saldo token stake hive engine'],
 ['get_token_price','Token market price metrics','preco cotacao token bee leo'],
 ['get_liquidity_pools','Liquidity pools','liquidez diesel pool'],
 ['get_liquidity_positions','Account liquidity positions','posicao liquidez pool conta'],
 ['engine_list_contracts','Reference contracts catalog','contratos hive engine'],
 ['engine_get_contract','Deployed contract metadata','contrato'],
 ['engine_list_tables','Contract tables','tabelas contrato'],
 ['engine_find','Generic table page','buscar registros tabela'],
 ['engine_find_one','One table record','registro tabela'],
 ['engine_get_transaction','Sidechain transaction','transacao hive engine'],
 ['engine_get_block','Sidechain block','bloco hive engine'],
 ['engine_get_latest_block','Latest sidechain block','ultimo bloco'],
 ['engine_get_block_by_hive','Block by Hive reference','bloco referencia hive'],
 ['engine_get_status','Sidechain node status','status node hive engine'],
 ['get_engine_order_book','Buy and sell orders','ordens compra venda'],
 ['get_engine_trades','Recent market trades','negociacoes historico preco'],
 ['get_engine_delegations','Token delegations','delegacao tokens'],
 ['get_engine_pending_unstakes','Pending unstakes','unstake pendente'],
 ['get_engine_pending_undelegations','Pending undelegations','undelegacao pendente'],
 ['get_engine_nft_collections','NFT collections','colecoes nft'],
 ['get_engine_nft_instances','Owned NFT instances','nft inventario']
]);
add('hafsql_rest',[
 ['hafsql_list_endpoints','Discover indexed REST endpoints','hafsql historico indexado api'],
 ['hafsql_get_endpoint','REST endpoint parameters','hafsql parametros'],
 ['hafsql_rest_get','Read documented REST endpoint','hafsql historico indexado']
]);
add('hafsql_sql',[
 ['hafsql_sql_status','SQL configuration status','postgres banco dados status'],
 ['hafsql_list_tables','List SQL tables','postgres tabelas'],
 ['hafsql_describe_table','Describe table columns','postgres colunas schema'],
 ['hafsql_query_table','Filtered SQL records','postgres consulta historico banco dados']
]);
add('local',[
 ['get_query_route','Provider route by category','roteamento provedor'],
 ['get_provider_status','Provider and cache metrics','status cache latencia'],
 ['search_tools','Search tools in Portuguese and English','buscar ferramentas'],
 ['suggest_tools','Recommend relevant tools for a request','intencao selecionar ferramenta']
]);
add('local',[
 ['get_write_policy','Operator draft permission status; no execution','permissoes seguranca assinatura'],
 ['prepare_hive_vote','Prepare unsigned vote; external approval required','preparar voto votar rascunho'],
 ['prepare_hive_comment','Prepare unsigned comment; external approval required','preparar comentario resposta rascunho'],
 ['prepare_hive_post','Prepare unsigned post; external approval required','preparar publicar artigo rascunho'],
 ['prepare_hive_transfer','Prepare unsigned HIVE HBD transfer; external approval required','preparar transferencia enviar hive hbd rascunho']
]);
add('local',[["watch_token_price","Monitor token last traded price in SWAP.HIVE","monitorar acompanhar preco cotacao token"],["watch_new_posts","Monitor new public posts of an account","monitorar acompanhar novas publicacoes"],["watch_mentions","Monitor public mention notifications","monitorar acompanhar mencoes"],["watch_transfers","Monitor public native HIVE/HBD transfers","monitorar acompanhar transferencias"],["watch_liquidity_pool","Monitor pool reserve percentage changes","monitorar acompanhar pool liquidez"],["watch_snaps","Monitor new direct Snaps replies","monitorar acompanhar snaps"],["list_watchers","List local configured watchers","listar monitoramentos"],["remove_watcher","Remove local watcher","remover monitoramento"],["get_watch_events","Read local event queue by sequence cursor","eventos alertas monitoramento"],["get_monitor_status","Read local monitoring status","status monitoramento"]]);
export const toolCatalog:readonly ToolEntry[]=entries;
export function searchTools(query:string,provider:string|undefined,limit:number,sqlEnabled:boolean,draftAllowed:readonly string[]=[],monitorEnabled=false,restEnabled=false){
 const normalized=normalize(query);
 const engine=/\b(hive engine|swap hive|bee|leo|token|tokens|nft|pool|pools)\b/.test(normalized);
 const hivePower=/\b(hp|hive power|vesting|vests)\b/.test(normalized);
 const haf=/\b(hafsql|postgres|sql|indexado|indexed)\b/.test(normalized);
 return entries.filter(e=>(restEnabled||e.provider!=='hafsql_rest')&&(monitorEnabled||!e.name.startsWith('watch_')&&!['list_watchers','remove_watcher','get_watch_events'].includes(e.name))&&(!e.name.startsWith('prepare_hive_')||draftAllowed.includes(e.name.slice('prepare_hive_'.length)))&&(!provider||e.provider===provider)&&(sqlEnabled||e.provider!=='hafsql_sql'||e.name==='hafsql_sql_status')).map((e,i)=>{
  let score=relevance(query,e.name+' '+e.description+' '+e.aliases);
  if(score&&engine&&e.provider==='hive_engine')score+=12;
  if(score&&engine&&/\b(saldo|saldos|balance|balances|stake)\b/.test(normalized)&&e.name==='get_engine_balances')score+=20;
  if(score&&engine&&/\b(preco|cotacao|price|quote)\b/.test(normalized)&&e.name==='get_token_price')score+=20;
  if(score&&hivePower&&!engine&&e.name==='get_hive_power')score+=25;
  if(score&&haf&&e.provider.startsWith('hafsql'))score+=12;
  if(normalized.includes('snaps')&&e.name==='get_snaps_page')score+=20;
  if(score&&monitorEnabled&&/\b(monitorar|monitoramento|acompanhar|watch|monitor|alerta|alertas)\b/.test(normalized)&&e.name.startsWith('watch_'))score+=50;
  return {name:e.name,provider:e.provider,description:e.description,score,i};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,limit).map(({i,...x})=>x);
}
