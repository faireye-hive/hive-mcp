import {randomUUID} from 'node:crypto';
import {Event,Payload,Sample,Spec,State,Watcher,specSchema} from './model';
import {Store} from './store';
export class Monitor{
 private state:State;private busy=false;private stopped=false;private timer?:NodeJS.Timeout;private storageError?:string;
 constructor(private readonly store:Store,private readonly fetchSample:(spec:Spec)=>Promise<Sample>,private readonly now=Date.now){this.state=store.load();}
 private commit(s:State){try{this.store.save(s);this.state=s;}catch(e){this.storageError='Monitoring state write failed; restart after checking disk';this.stopTimer();throw e;}}
 private check(){if(this.stopped||this.storageError)throw Error(this.storageError||'Monitoring stopped');}
 create(input:Spec){
  this.check();const spec=specSchema.parse(input);const prior=this.state.watchers.find(w=>JSON.stringify(w.spec)===JSON.stringify(spec));if(prior)return {...prior,deduplicated:true};
  if(this.state.watchers.length>=20)throw Error('Maximum 20 watchers');
  const s=structuredClone(this.state),w:Watcher={id:randomUUID(),spec,createdAt:this.now(),nextAt:this.now(),failures:0};s.watchers.push(w);this.commit(s);return w;
 }
 list(){return this.state.watchers.map(({seen,window,baseline,...w})=>({...w,initialized:seen!==undefined||baseline!==undefined}));}
 remove(id:string){this.check();const s=structuredClone(this.state);const n=s.watchers.length;s.watchers=s.watchers.filter(w=>w.id!==id);if(n===s.watchers.length)return {removed:false};this.commit(s);return {removed:true,id};}
 events(after:number,limit:number){
  const oldest=this.state.events[0]?.seq??this.state.nextSeq;
  const rows=this.state.events.filter(e=>e.seq>after).slice(0,limit);
  return {oldestSeq:oldest,latestSeq:this.state.nextSeq-1,dropped:this.state.dropped,historyGap:after<oldest-1,rows,nextSeq:rows.at(-1)?.seq??after,hasMore:rows.length>0&&rows.at(-1)!.seq<this.state.nextSeq-1};
 }
 status(){return {enabled:true,running:!!this.timer&&!this.stopped,busy:this.busy,watchers:this.state.watchers.length,queuedEvents:this.state.events.length,droppedEvents:this.state.dropped,storageError:this.storageError??null};}
 private emit(s:State,w:Watcher,type:Event['type'],data:Payload,at:number){
  s.events.push({seq:s.nextSeq++,watcherId:w.id,kind:w.spec.kind,target:w.spec.target,type,data,at});
  if(s.events.length>200){s.events.shift();s.dropped++;}
 }
 private apply(s:State,w:Watcher,sample:Sample,at:number){
  if(sample.type==='metrics'){
   const old=w.baseline;const values=sample.values;
   if(!Object.keys(values).length||Object.values(values).some(v=>!Number.isFinite(v)||v<0))throw Error('Invalid metric sample');
   if(old&&'threshold' in w.spec){
    const threshold=w.spec.threshold;
    const changed=Object.entries(values).some(([k,v])=>old[k]!==undefined&&(old[k]===0?v!==0:Math.abs(v-old[k])/old[k]*100>=threshold));
    if(changed){const data:Payload={thresholdPercent:w.spec.threshold};for(const [k,v] of Object.entries(values)){data[k]=v;if(old[k]!==undefined)data['previous_'+k]=old[k];}this.emit(s,w,'change',data,at);w.baseline=values;}
   }else w.baseline=values;
  }else{
   const items=[...new Map(sample.items.map(i=>[i.id,i])).values()].slice(0,500);
   const old=new Set(w.seen||[]),ids=items.map(i=>i.id);
   if(w.seen!==undefined){
    if(sample.windowFull&&w.window?.length&&ids.length&&!ids.some(id=>w.window!.includes(id)))this.emit(s,w,'possible_gap',{reason:'No overlap with previous bounded window; some events may be missing'},at);
    for(const item of items)if(!old.has(item.id)&&item.data)this.emit(s,w,'new',item.data,at);
   }
   w.window=ids;w.seen=[...new Set([...ids,...(w.seen||[])])].slice(0,1000);
  }
 }
 async tick(){
  if(this.busy||this.stopped||this.storageError)return;
  const next=this.state.watchers.filter(w=>w.nextAt<=this.now()).sort((a,b)=>a.nextAt-b.nextAt)[0];if(!next)return;
  this.busy=true;
  try{
   let sample:Sample|undefined;let failed=false;
   try{sample=await this.fetchSample(next.spec);}catch{failed=true;}
   if(this.stopped)return;
   const s=structuredClone(this.state),w=s.watchers.find(w=>w.id===next.id);if(!w)return;
   const at=this.now();
   if(!sample)failed=true;
   if(!failed&&sample){try{this.apply(s,w,sample,at);}catch{failed=true;}}
   if(failed){
    // Discard partially applied events/baselines on malformed samples.
    const retry=structuredClone(this.state),rw=retry.watchers.find(x=>x.id===next.id)!;
    rw.failures=Math.min(rw.failures+1,100);rw.error='Provider unavailable or invalid response';rw.lastAt=at;rw.nextAt=at+Math.min(86400000,rw.spec.interval*1000*2**Math.min(rw.failures,6));this.commit(retry);
   }else{w.failures=0;delete w.error;w.lastAt=at;w.nextAt=at+w.spec.interval*1000;this.commit(s);}
  }finally{this.busy=false;}
 }
 start(){this.check();if(this.timer)return;this.timer=setInterval(()=>{void this.tick().catch(()=>{});},5000);this.timer.unref();}
 private stopTimer(){if(this.timer)clearInterval(this.timer);this.timer=undefined;}
 close(){if(this.stopped)return;this.stopped=true;this.stopTimer();this.store.close();}
}
