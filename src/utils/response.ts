// Utilities for formatting consistent responses

// Update the Response interface to include index signature
export interface SuccessResponse {
  [key: string]: unknown;
  content: {
    type: 'text';
    text: string;
    mimeType?: string;
  }[];
  isError?: false;
}

export interface ErrorResponse {
  [key: string]: unknown;
  content: {
    type: 'text';
    text: string;
    mimeType?: string;
  }[];
  isError: true;
}

export type Response = SuccessResponse | ErrorResponse;

// Bound legacy responses too. Keep JSON valid when the payload is too large.
export function responseBudget(){
 const n=Number(process.env.HIVE_MCP_MAX_RESPONSE_CHARS||24000);
 return Number.isInteger(n)&&n>=2000&&n<=24000?n:24000;
}
export function boundedJson(data:unknown,budget=responseBudget()):string {
 const pretty=JSON.stringify(data,null,2);
 if(pretty===undefined)return 'null';
 if(pretty.length<=budget)return pretty;
 const compact=JSON.stringify(data);
 if(compact.length<=budget)return compact;
 // Keep actual rows and a usable cursor rather than a broken JSON excerpt.
 if(Array.isArray(data)) {
  const rows:unknown[]=[];
  for(const row of data){
   const trial=JSON.stringify({truncated:true,originalRows:data.length,rows:[...rows,row]});
   if(trial.length>budget)break;rows.push(row);
  }
  return JSON.stringify({truncated:true,originalRows:data.length,rows});
 }
 if(data&&typeof data==='object'){
  const obj=data as Record<string,unknown>;
  const field=['rows','replies','notifications'].find(k=>Array.isArray(obj[k]));
  if(field){
   const source=obj[field] as unknown[],rows:unknown[]=[];
   const meta={...obj,truncated:true,originalReturned:source.length};
   const envelope=(selected:unknown[])=>({...meta,[field]:selected,returned:selected.length,...(typeof obj.offset==='number'&&selected.length<source.length?{nextOffset:obj.offset+selected.length}:{})});
   if(JSON.stringify(envelope([])).length<=budget){
    for(const row of source){if(JSON.stringify(envelope([...rows,row])).length>budget)break;rows.push(row);}
    if(source.length&&rows.length===0&&typeof obj.offset==='number')return JSON.stringify({truncated:true,pageBlocked:true,originalReturned:source.length,offset:obj.offset,nextOffset:null,returned:0,[field]:[],message:'First row exceeds response budget; reduce fields or increase budget'});
    return JSON.stringify(envelope(rows));
   }
  }
 }
 let preview=compact.slice(0,Math.floor(budget/4));
 while(JSON.stringify({truncated:true,originalChars:compact.length,preview}).length>budget)preview=preview.slice(0,Math.floor(preview.length/2));
 return JSON.stringify({truncated:true,originalChars:compact.length,preview});
}

// Advisory metadata only: clients must enforce safe rendering and permission boundaries.
const untrustedMeta=()=>({'hive-mcp/trust':'untrusted-data','hive-mcp/render':'text-only'});

// Create a successful JSON response
export function successJson(data: unknown): Response {
  return {
    _meta: untrustedMeta(),
    content: [
      {
        type: 'text',
        text: boundedJson(data),
        mimeType: 'application/json',
      },
    ],
  };
}

// Create a successful text response
export function successText(text: string): Response {
  return {
    _meta: untrustedMeta(),
    content: [
      {
        type: 'text',
        text: text.length<=responseBudget()?text:text.slice(0,responseBudget()-20)+'\n[truncated]',
      },
    ],
  };
}

// Create an error response
export function errorResponse(message: string): Response {
  return {
    _meta: untrustedMeta(),
    content: [
      {
        type: 'text',
        text: message.slice(0,responseBudget()),
      },
    ],
    isError: true,
  };
}

// Wrapper to adapt tool handlers to MCP SDK format
export function adaptHandler<T>(
  handler: (params: T) => Promise<Response>
): (params: T) => Promise<Response> {
  return async (params: T): Promise<Response> => {
    return await handler(params);
  };
}

export default {
  successJson,
  successText,
  errorResponse,
  adaptHandler,
};
