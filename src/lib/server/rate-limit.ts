const windows=new Map<string,{start:number;count:number}>();
export function rateLimit(key:string,limit=20,windowMs=60_000){const now=Date.now();const current=windows.get(key);if(!current||now-current.start>=windowMs){windows.set(key,{start:now,count:1});return{allowed:true,remaining:limit-1};}if(current.count>=limit)return{allowed:false,remaining:0};current.count+=1;return{allowed:true,remaining:limit-current.count};}
export function requestKey(headers:Headers){const forwarded=headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();return forwarded||headers.get('x-real-ip')||'unknown';}
