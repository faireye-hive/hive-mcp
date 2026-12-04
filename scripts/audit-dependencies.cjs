const {spawnSync}=require('node:child_process');
for(const [label,args] of [['runtime',['audit','--omit=dev','--json']],['all',['audit','--json']]]){
 const r=spawnSync('npm',args,{encoding:'utf8',maxBuffer:8*1024*1024});
 console.log('DEPENDENCY AUDIT '+label);
 try{
  const data=JSON.parse(r.stdout);
  if(!data.metadata?.vulnerabilities){console.error('Audit unavailable:',data.error?.summary||'missing metadata');process.exitCode=2;continue;}
  console.log(JSON.stringify(data.metadata.vulnerabilities));
  for(const [name,v] of Object.entries(data.vulnerabilities||{}))console.log(JSON.stringify({name,severity:v.severity,isDirect:v.isDirect,range:v.range,fixAvailable:v.fixAvailable}));
  if(label==='runtime'&&(data.metadata.vulnerabilities.high||data.metadata.vulnerabilities.critical))process.exitCode=1;
 }catch{console.error('Audit unavailable: '+String(r.stderr||r.error||'').slice(0,500));process.exitCode=2;}
}
