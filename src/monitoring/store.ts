import {mkdirSync,openSync,closeSync,readFileSync,writeFileSync,renameSync,unlinkSync,lstatSync,existsSync,fsyncSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {State,stateSchema,emptyState} from './model';
export interface Store {load():State;save(state:State):void;close():void}
export class MemoryStore implements Store{
 private state=emptyState();
 load(){return structuredClone(this.state);}
 save(s:State){this.state=structuredClone(s);}
 close(){}
}
export class FileStore implements Store{
 private dir:string;private lock:string;private file:string;private closed=false;
 private lockFd:number;
 constructor(path:string){
  this.dir=resolve(path);mkdirSync(this.dir,{recursive:true,mode:0o700});
  const st=lstatSync(this.dir);
  if(!st.isDirectory()||st.isSymbolicLink()||(process.platform!=='win32'&&(st.mode&0o077)!==0))throw Error('Monitoring directory must be private (chmod 700), not a symlink');
  this.lock=join(this.dir,'monitor.lock');this.file=join(this.dir,'monitor.json');
  this.lockFd=openSync(this.lock,'wx',0o600);
  try{writeFileSync(this.lockFd,String(process.pid));this.load();}catch(e){this.close();throw e;}
 }
 load():State{
  if(!existsSync(this.file))return emptyState();
  const st=lstatSync(this.file);
  if(!st.isFile()||st.isSymbolicLink()||st.size>4000000||(process.platform!=='win32'&&(st.mode&0o077)!==0))throw Error('Unsafe or oversized monitoring state');
  return stateSchema.parse(JSON.parse(readFileSync(this.file,'utf8')));
 }
 save(s:State){
  if(this.closed)throw Error('Monitoring store closed');
  const data=JSON.stringify(stateSchema.parse(s));if(Buffer.byteLength(data)>4000000)throw Error('Monitoring state exceeds disk budget');
  const temp=join(this.dir,'monitor-'+randomUUID()+'.tmp');
  const fd=openSync(temp,'wx',0o600);
  try{try{writeFileSync(fd,data);fsyncSync(fd);}finally{closeSync(fd);}renameSync(temp,this.file);}
  catch(e){try{unlinkSync(temp);}catch{}throw e;}
 }
 close(){if(this.closed)return;this.closed=true;closeSync(this.lockFd);try{unlinkSync(this.lock);}catch{}}
}
