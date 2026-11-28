export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const finite=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
export const clone=x=>JSON.parse(JSON.stringify(x));
