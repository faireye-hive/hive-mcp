// Reference contract names and tables from hive-engine/hivesmartcontracts-wiki,
// Contract-Action-Index.md. This is a documentation index, not live enumeration.
export const engineCatalog:Readonly<Record<string,readonly string[]>>={
 tokens:['tokens','balances','contractsBalances','params','pendingUnstakes','delegations','pendingUndelegations'],
 market:['buyBook','sellBook','tradesHistory','metrics'],
 nft:['nfts','params','pendingUndelegations'],
 nftmarket:['params'],
 witnesses:['witnesses','approvals','accounts','schedules','params'],
 marketpools:['pools','liquidityPositions','params'],
 distribution:['batches','params','pendingPayments'],
 tokenfunds:['funds','proposals','approvals','accounts','params'],
 claimdrops:['claimdrops','params'],airdrops:['pendingAirdrops','params'],
 burndollar:['params','burnpair'],beedollar:['params'],hivepegged:['withdrawals'],sscstore:['params'],
 packmanager:['packs','types','foils','categories','rarities','teams','managedNfts','params'],
 nftauction:['auctions','params','marketParams'],nftairdrops:['pendingAirdrops','params'],
 mining:['miningPower','pools','tokenPools','nftTokenPools','params'],
 comments:['params','rewardPools','posts','postMetadata','votes','votingPower'],
 botcontroller:['users','markets','params'],crittermanager:['params'],
 resourcemanager:['params','accountControls','moderators'],dice:['params'],marketmaker:[],inflation:[]
};
export function searchContracts(query:string){
 const q=query.toLowerCase().trim();
 return Object.entries(engineCatalog).filter(([name,tables])=>[name,...tables].some(v=>v.toLowerCase().includes(q))).map(([name,tables])=>({name,tables}));
}
export function contractTables(name:string,tables:unknown):string[]{
 const entries=Array.isArray(tables)?tables:tables&&typeof tables==='object'?Object.keys(tables):[];
 return [...new Set(entries.filter((t):t is string=>typeof t==='string').map(t=>t.startsWith(name+'_')?t.slice(name.length+1):t))].sort();
}
