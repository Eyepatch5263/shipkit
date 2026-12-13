import{randomBytes}from'node:crypto';
export type HookEvent={id:string;method:string;receivedAt:string;headers:Record<string,string>;body:string};
export type HookSession={expiresAt:number;events:HookEvent[];windowStart:number;windowCount:number};
type Store=Map<string,HookSession>;const root=globalThis as typeof globalThis&{__shipkitHooks?:Store};const store=root.__shipkitHooks??(root.__shipkitHooks=new Map());
export function createHook(){for(const[id,s]of store)if(s.expiresAt<Date.now())store.delete(id);const id=randomBytes(24).toString('hex');const expiresAt=Date.now()+10*60_000;store.set(id,{expiresAt,events:[],windowStart:Date.now(),windowCount:0});return{id,expiresAt};}
export function getHook(id:string){const s=store.get(id);if(s&&s.expiresAt<Date.now()){store.delete(id);return undefined;}return s;}
export function addHookEvent(id:string,event:Omit<HookEvent,'id'>){const s=getHook(id);if(!s)return{ok:false,reason:'expired'};const now=Date.now();if(now-s.windowStart>=60_000){s.windowStart=now;s.windowCount=0;}if(s.windowCount>=30)return{ok:false,reason:'rate'};if(s.events.length>=25)s.events.shift();s.windowCount++;s.events.push({id:randomBytes(8).toString('hex'),...event});return{ok:true};}
export function clearHookEvents(id:string){const s=getHook(id);if(!s)return false;s.events.length=0;return true;}
