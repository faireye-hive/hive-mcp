import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { NODE,rpc } from './rpc';
import { safe,username } from './common';
export function registerAccountTools(server:McpServer){
 server.tool('get_hive_power','Calculate owned and effective HP from vesting shares.',{account:username},({account})=>safe(async()=>{
 const [accounts,props]=await Promise.all([rpc(NODE,'condenser_api.get_accounts',[[account]]),rpc(NODE,'condenser_api.get_dynamic_global_properties',[])]);
 if(!Array.isArray(accounts)||!accounts.length)throw Error('Account not found');
 return {account,...calculateHivePower(accounts[0],props)};
 }));
 server.tool('get_hive_balances','Current HIVE/HBD, savings, pending rewards and power-down fields.',{account:username},({account})=>safe(async()=>{const rows=await rpc(NODE,'condenser_api.get_accounts',[[account]]);if(!Array.isArray(rows)||!rows.length)throw Error('Account not found');const a=rows[0];return {account,hive:a.balance,hbd:a.hbd_balance,savingsHive:a.savings_balance,savingsHbd:a.savings_hbd_balance,rewardHive:a.reward_hive_balance,rewardHbd:a.reward_hbd_balance,rewardVests:a.reward_vesting_balance,vestingShares:a.vesting_shares,vestingWithdrawRate:a.vesting_withdraw_rate,nextVestingWithdrawal:a.next_vesting_withdrawal,toWithdraw:a.to_withdraw,withdrawn:a.withdrawn};}));
 server.tool('get_hive_rc','Resource credits for a Hive account.',{account:username},({account})=>safe(()=>rpc(NODE,'rc_api.find_rc_accounts',{accounts:[account]})));
}
export interface VestingAccount {vesting_shares:string;received_vesting_shares:string;delegated_vesting_shares:string}
export interface VestingProperties {total_vesting_fund_hive:string;total_vesting_shares:string}
function asset(value:unknown,unit:string){
 if(typeof value!=='string'||!new RegExp('^\\d+(?:\\.\\d+)? '+unit+'$').test(value)) throw Error('Invalid '+unit+' asset');
 const n=Number(value.split(' ')[0]);if(!Number.isFinite(n)||n<0)throw Error('Invalid '+unit+' amount');return n;
}
export function calculateHivePower(a:VestingAccount,p:VestingProperties){
 const fund=asset(p.total_vesting_fund_hive,'HIVE'), total=asset(p.total_vesting_shares,'VESTS');
 if(total<=0) throw Error('Invalid total vesting shares');
 const owned=asset(a.vesting_shares,'VESTS'),received=asset(a.received_vesting_shares,'VESTS'),delegated=asset(a.delegated_vesting_shares,'VESTS');
 const ratio=fund/total;
 return {ownedHivePower:owned*ratio,effectiveHivePower:(owned+received-delegated)*ratio};
}
