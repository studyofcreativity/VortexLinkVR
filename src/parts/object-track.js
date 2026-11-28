import {keyframe} from './motion-depth.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const points=[];for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++)points.push([x/4,y/4]);
function check(data,w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<16||h<16||w*h>320*180||data.length!==w*h*4)throw Error('Fotograma inválido');}
function patch(data,w,h,r,out){let i=0;for(const [x,y] of points){const u=clamp(Math.round((r.x+x*r.rx)*(w-1)),0,w-1),v=clamp(Math.round((r.y+y*r.ry)*(h-1)),0,h-1),p=(v*w+u)*4;out[i++]=data[p];out[i++]=data[p+1];out[i++]=data[p+2];}return out;}
export function createTracker(data,w,h,region){check(data,w,h);const r=keyframe(0,region);const template=patch(data,w,h,r,new Uint8Array(points.length*3));let contrast=0;for(let c=0;c<3;c++){let lo=255,hi=0;for(let i=c;i<template.length;i+=3){lo=Math.min(lo,template[i]);hi=Math.max(hi,template[i]);}contrast+=hi-lo;}if(contrast<48)throw Error('Selecciona una región con bordes y detalles visibles');return {w,h,template,initial:r,region:r};}
export function advanceTracker(tracker,data,w,h,t){check(data,w,h);if(w!==tracker.w||h!==tracker.h)throw Error('Dimensiones cambiaron');const r=tracker.region,p=tracker.initial,tmp=new Uint8Array(points.length*3);let best=null,second=null;
 const score=(x,y,s)=>{const c={x,y,rx:clamp(r.rx*s,.02,.5),ry:clamp(r.ry*s,.02,.5),depth:r.depth};if(x<0||x>1||y<0||y>1)return null;patch(data,w,h,c,tmp);let d=0;for(let i=0;i<tmp.length;i++)d+=Math.abs(tmp[i]-tracker.template[i]);return {region:c,error:d/tmp.length/255};};
 const candidates=[];for(const s of [.78,.9,1,1.12,1.27,1.43])for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){const c=score(r.x+x*.02,r.y+y*.02,s);if(c)candidates.push(c);}candidates.sort((a,b)=>a.error-b.error);best=candidates[0];if(!best)return {ok:false,reason:'Sin coincidencia'};
 const base=best.region,scale=base.rx/r.rx;for(const s of [.94,1,1.06])for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const c=score(base.x+x*.005,base.y+y*.005,scale*s);if(c&&c.error<best.error)best=c;}
 second=candidates.find(c=>Math.hypot(c.region.x-best.region.x,c.region.y-best.region.y)>Math.max(.055,Math.min(best.region.rx,best.region.ry)*.7));
 if(best.error>.16||(second&&second.error-best.error<.008))return {ok:false,reason:best.error>.16?'Objeto perdido o escena distinta':'Coincidencia ambigua',error:best.error};
 // Scale is a relative visual cue, not measured distance. Keep the chosen depth if disabled by caller.
 const b=best.region,relative=Math.sqrt(b.rx*b.ry/(p.rx*p.ry)),depth=clamp(p.depth+Math.log2(relative)*.16,0,1),next=keyframe(t,{...b,depth});tracker.region=next;return {ok:true,key:next,confidence:1-best.error};
}
