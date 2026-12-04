import {mkdtempSync,rmSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Monitor} from '../src/monitoring/monitor';
import {FileStore,MemoryStore} from '../src/monitoring/store';
import {Sample,specSchema} from '../src/monitoring/model';
const price=specSchema.parse({kind:'price',target:'BEE',interval:60,threshold:5});
const posts=specSchema.parse({kind:'posts',target:'alice',interval:60});
const item=(n:number)=>({id:n.toString(16).padStart(64,'0'),data:{title:'post '+n}});
const items=(numbers:number[],full=false):Sample=>({type:'items',items:numbers.map(item),windowFull:full});
const metric=(v:number):Sample=>({type:'metrics',values:{lastPrice:v}});
let time=1000;
beforeEach(()=>{time=1000;});
const now=()=>time;
test('baseline then cumulative threshold; reset baseline after alert',async()=>{
 const fetch=jest.fn().mockResolvedValueOnce(metric(100)).mockResolvedValueOnce(metric(103)).mockResolvedValueOnce(metric(106)).mockResolvedValueOnce(metric(107));
 const m=new Monitor(new MemoryStore(),fetch,now);m.create(price);
 await m.tick();expect(m.events(0,10).rows).toHaveLength(0);
 time+=60000;await m.tick();expect(m.events(0,10).rows).toHaveLength(0);
 time+=60000;await m.tick();expect(m.events(0,10).rows[0].data).toMatchObject({previous_lastPrice:100,lastPrice:106});
 time+=60000;await m.tick();expect(m.events(0,10).rows).toHaveLength(1);m.close();
});
test('deduplicate new posts across polls and restart',async()=>{
 const store=new MemoryStore();const f=jest.fn().mockResolvedValueOnce(items([1,2])).mockResolvedValueOnce(items([3,2])).mockResolvedValueOnce(items([3,2,4]));
 const a=new Monitor(store,f,now);const w=a.create(posts);expect(a.create(posts).id).toBe(w.id);
 await a.tick();time+=60000;await a.tick();expect(a.events(0,10).rows.map(e=>e.data.title)).toEqual(['post 3']);a.close();
 const b=new Monitor(store,f,now);time+=60000;await b.tick();expect(b.events(1,10).rows.map(e=>e.data.title)).toEqual(['post 4']);b.close();
});
test('gap marker when bounded window loses overlap',async()=>{
 const f=jest.fn().mockResolvedValueOnce(items([1,2],true)).mockResolvedValueOnce(items([3,4],true));const m=new Monitor(new MemoryStore(),f,now);m.create(posts);await m.tick();time+=60000;await m.tick();expect(m.events(0,10).rows.map(e=>e.type)).toEqual(['possible_gap','new','new']);m.close();
});
test('bounded queue drops old records and exposes gap/cursor',async()=>{
 const f=jest.fn().mockResolvedValueOnce(items([1])).mockResolvedValueOnce(items(Array.from({length:250},(_,i)=>i+2)));
 const m=new Monitor(new MemoryStore(),f,now);m.create(posts);await m.tick();time+=60000;await m.tick();
 const p=m.events(0,10);expect(p.dropped).toBe(50);expect(p.historyGap).toBe(true);expect(p.oldestSeq).toBe(51);expect(p.nextSeq).toBe(60);expect(p.hasMore).toBe(true);m.close();
});
test('backoff on failure and no busy overlap',async()=>{
 const f=jest.fn().mockRejectedValueOnce(Error('unavailable')).mockResolvedValueOnce(metric(1));
 const m=new Monitor(new MemoryStore(),f,now);m.create(price);await Promise.all([m.tick(),m.tick()]);
 expect(f).toHaveBeenCalledTimes(1);expect(m.list()[0].failures).toBe(1);
 time+=60000;await m.tick();expect(f).toHaveBeenCalledTimes(1);
 time+=60000;await m.tick();expect(m.list()[0].failures).toBe(0);m.close();
});
test('remove while poll in flight does not resurrect watcher',async()=>{
 let resolve!:(s:Sample)=>void;const f=()=>new Promise<Sample>(r=>resolve=r);
 const m=new Monitor(new MemoryStore(),f,now);const w=m.create(price);const pending=m.tick();m.remove(w.id);resolve(metric(1));await pending;expect(m.list()).toEqual([]);m.close();
});
test('private persisted state, single writer and restart',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'hive-watch-'));
 try{
  const store=new FileStore(dir);const m=new Monitor(store,async()=>metric(100),now);const w=m.create(price);await m.tick();
  expect(()=>new FileStore(dir)).toThrow();if(process.platform!=='win32')expect(statSync(join(dir,'monitor.json')).mode&0o077).toBe(0);
  m.close();const b=new Monitor(new FileStore(dir),async()=>metric(110),now);expect(b.list()[0].id).toBe(w.id);
  time+=60000;await b.tick();expect(b.events(0,10).rows[0].data.lastPrice).toBe(110);b.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('corrupt state fails closed',()=>{
 const dir=mkdtempSync(join(tmpdir(),'hive-watch-'));try{writeFileSync(join(dir,'monitor.json'),'bad',{mode:0o600});expect(()=>new FileStore(dir)).toThrow();}finally{rmSync(dir,{recursive:true,force:true});}
});
test('minimum interval and maximum watchers',()=>{
 expect(()=>specSchema.parse({...price,interval:1})).toThrow();
 const m=new Monitor(new MemoryStore(),async()=>metric(1),now);
 for(let i=0;i<20;i++)m.create({...price,target:'TOKEN'+i});
 expect(()=>m.create({...price,target:'EXTRA'})).toThrow('Maximum');m.close();
});
