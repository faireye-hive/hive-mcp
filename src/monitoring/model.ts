import {z} from 'zod';
export const kinds=['price','posts','mentions','transfers','pool','snaps'] as const;
const account=z.string().min(3).max(16).regex(/^[a-z0-9.-]+$/);
const symbol=z.string().min(1).max(20).regex(/^[A-Z0-9.]+$/);
const pair=z.string().regex(/^[A-Z0-9.]{1,20}:[A-Z0-9.]{1,20}$/);
export const interval=z.number().int().min(60).max(86400).default(300);
export const threshold=z.number().finite().min(0.01).max(10000).default(5);
export const specSchema=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('price'),target:symbol,interval,threshold}).strict(),
 z.object({kind:z.literal('pool'),target:pair,interval,threshold}).strict(),
 z.object({kind:z.literal('posts'),target:account,interval}).strict(),
 z.object({kind:z.literal('mentions'),target:account,interval}).strict(),
 z.object({kind:z.literal('transfers'),target:account,interval}).strict(),
 z.object({kind:z.literal('snaps'),target:z.literal('peak.snaps'),interval}).strict()
]);
export type Spec=z.infer<typeof specSchema>;
export const idSchema=z.string().uuid();
const time=z.number().int().nonnegative();
const metrics=z.record(z.string().max(32),z.number().finite().nonnegative());
const payload=z.record(z.string().max(40),z.union([z.string().max(600),z.number().finite(),z.boolean()]));
export type Payload=z.infer<typeof payload>;
export type Sample={type:'metrics';values:Record<string,number>}|{type:'items';items:{id:string;data?:Payload}[];windowFull:boolean};
export const watcherSchema=z.object({id:idSchema,spec:specSchema,createdAt:time,nextAt:time,lastAt:time.optional(),failures:z.number().int().min(0).max(100),error:z.string().max(300).optional(),baseline:metrics.optional(),seen:z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(1000).optional(),window:z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(500).optional()}).strict();
export type Watcher=z.infer<typeof watcherSchema>;
export const eventSchema=z.object({seq:z.number().int().positive(),watcherId:idSchema,kind:z.enum(kinds),target:z.string().max(42),at:time,type:z.enum(['change','new','possible_gap']),data:payload}).strict();
export type Event=z.infer<typeof eventSchema>;
export const stateSchema=z.object({version:z.literal(1),nextSeq:z.number().int().positive(),dropped:z.number().int().nonnegative(),watchers:z.array(watcherSchema).max(20),events:z.array(eventSchema).max(200)}).strict().superRefine((s,ctx)=>{
 if(new Set(s.watchers.map(w=>w.id)).size!==s.watchers.length||s.events.some((e,i)=>e.seq>=s.nextSeq||(i>0&&s.events[i-1].seq>=e.seq)))ctx.addIssue({code:'custom',message:'Invalid state sequence'});
});
export type State=z.infer<typeof stateSchema>;
export function emptyState():State{return {version:1,nextSeq:1,dropped:0,watchers:[],events:[]};}
