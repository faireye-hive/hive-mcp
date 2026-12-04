// Standalone, read-only verification. No approval receipt, wallet access or broadcast.
const fs=require('node:fs');
const {readDraftPolicy,rejectKeyEnvironment,verifyDraft}=require('../dist/security/drafts.js');
try{
 rejectKeyEnvironment();
 const file=process.argv[2];if(!file||process.argv.length!==3)throw Error('Usage: npm run review:draft -- draft.json');
 const info=fs.statSync(file);if(!info.isFile()||info.size>65536)throw Error('Invalid or oversized draft file');
 const draft=JSON.parse(fs.readFileSync(file,'utf8'));
 const payload=verifyDraft(draft,readDraftPolicy());
 // Escape non-ASCII/control characters so bidi overrides cannot hide details.
 console.log(JSON.stringify(payload,null,2).replace(/[^\x20-\x7e\n]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')));
 console.log('Verified structure and local policy only. NOT approved, signed or broadcast.');
}catch(e){console.error(e instanceof Error?e.message:'Review failed');process.exitCode=1;}
