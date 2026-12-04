import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readDraftPolicy,createDraft,voteInput,commentInput,postInput,transferInput,Kind } from '../security/drafts';
import { responseBudget,successJson,errorResponse } from '../utils/response';
import { safe } from './common';
export function registerDraftTools(server:McpServer){
 // Parse configuration once from operator environment, never from model arguments.
 const policy=readDraftPolicy();
 const draft=async(kind:Kind,args:unknown)=>{
  try{
   const result=createDraft(kind,args,policy);
   if(JSON.stringify(result,null,2).length>responseBudget())return errorResponse('Draft exceeds response budget; shorten content or increase operator budget. Never sign a truncated draft.');
   return successJson(result);
  }catch(e){return errorResponse(e instanceof Error?e.message:String(e));}
 };
 server.tool('get_write_policy','Report operator-configured draft permissions. Signing and broadcasting are always external and disabled in MCP.',{},()=>safe(async()=>({...policy,signing:false,broadcast:false,approval:'external_only'})));
 server.tool('prepare_hive_vote','Prepare unsigned vote draft only; no vote is sent.',voteInput.shape,args=>draft('vote',args));
 server.tool('prepare_hive_comment','Prepare unsigned reply draft only; no comment is published.',commentInput.shape,args=>draft('comment',args));
 server.tool('prepare_hive_post','Prepare unsigned post draft only; no post is published.',postInput.shape,args=>draft('post',args));
 server.tool('prepare_hive_transfer','Prepare unsigned HIVE/HBD transfer draft only, subject to operator recipient and amount restrictions.',transferInput.shape,args=>draft('transfer',args));
}
