import { z } from 'zod';
import { successJson,errorResponse } from '../utils/response';

export const MAX_RESPONSE_CHARS = 24000;
export function formatResult(data:unknown){
 const encoded=JSON.stringify(data);
 if(encoded===undefined) return errorResponse('No result returned');
 if(encoded.length<=MAX_RESPONSE_CHARS) return successJson(data);
 // Preserve valid JSON; the preview is explicitly incomplete, never a full result.
 return successJson({truncated:true,originalChars:encoded.length,preview:encoded.slice(0,Math.floor(MAX_RESPONSE_CHARS/4))});
}
export async function safe(fn:()=>Promise<unknown>){
 try{return formatResult(await fn());}catch(e){return errorResponse(e instanceof Error?e.message:String(e));}
}
export const username=z.string().min(3).max(16).regex(/^[a-z0-9.-]+$/);
export const symbol=z.string().min(1).max(20).regex(/^[A-Z0-9.]+$/);
export const limit=z.number().int().min(1).max(50).default(20);
export const offset=z.number().int().min(0).max(100000).default(0);
