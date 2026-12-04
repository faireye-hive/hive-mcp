const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const r=spawnSync('npm',['pack','--dry-run','--json','--ignore-scripts'],{encoding:'utf8'});
if(r.status!==0)throw Error('npm pack dry run failed');
const [pack]=JSON.parse(r.stdout);
const files=new Set(pack.files.map(f=>f.path));
for(const name of ['package.json','README.md','LICENSE','dist/index.js','scripts/start-http.cjs','scripts/review-draft.cjs','scripts/audit-dependencies.cjs','docs/http.md'])assert.ok(files.has(name),'Missing '+name);
for(const f of files)assert.ok(!/^(src\/|tests\/|\.env|node_modules\/)|(?:^|\/)monitor\.(json|lock)$|dist\/tools\/(transaction|crypto|messaging|content-creation)\./.test(f),'Unexpected package file: '+f);
console.log(JSON.stringify({version:pack.version,files:files.size,bytes:pack.size,private:require('../package.json').private}));
