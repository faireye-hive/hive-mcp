// Read-only compatibility layer for the seven inherited tools.
// All requests share the bounded RPC transport and failover policy.
import { NODE,rpc } from '../extensions/rpc';
type AccountHistory=[number,{timestamp:string;op:[string,unknown];trx_id:string}];
type Delegation={delegator:string;delegatee:string;vesting_shares:unknown;min_delegation_time:string};
type Post={author:string;permlink:string;title:string;created:string;net_votes:number;pending_payout_value:string};
const categories=new Set(['active','cashout','children','comments','created','hot','promoted','trending','votes','blog','feed']);
async function rows<T>(method:string,params:unknown):Promise<T[]>{
 const value=await rpc(NODE,'condenser_api.'+method,params);
 if(!Array.isArray(value))throw Error('Unexpected array result: '+method);
 return value as T[];
}
const database={
 getAccounts:(names:string[])=>rows<Record<string,unknown>>('get_accounts',[names]),
 getAccountHistory:(account:string,from:number,limit:number,_filter?:unknown)=>rows<AccountHistory>('get_account_history',[account,from,limit]),
 getVestingDelegations:(account:string,from:string,limit:number)=>rows<Delegation>('get_vesting_delegations',[account,from,limit]),
 call:(method:string,params:unknown)=>{if(method!=='get_content')throw Error('Unsupported compatibility method');return rpc(NODE,'condenser_api.get_content',params);},
 getDiscussions:(category:string,query:{tag:string;limit:number})=>{if(!categories.has(category))throw Error('Unsupported discussion category');return rows<Post>('get_discussions_by_'+category,[query]);},
 getDynamicGlobalProperties:()=>rpc(NODE,'condenser_api.get_dynamic_global_properties',[]),
 getChainProperties:()=>rpc(NODE,'condenser_api.get_chain_properties',[]),
 getCurrentMedianHistoryPrice:()=>rpc(NODE,'condenser_api.get_current_median_history_price',[])
};
export default {database};
