import {warpDepth} from './cinema.js';
const fields=['x','y','rx','ry','depth'];
export function keyframe(t,region){
 if(!Number.isFinite(t)||t<0||t>86400||!region||!fields.every(k=>Number.isFinite(region[k])))throw Error('Fotograma clave inválido');
 if(region.x<0||region.x>1||region.y<0||region.y>1||region.rx<.02||region.rx>.5||region.ry<.02||region.ry>.5||region.depth<0||region.depth>1)throw Error('Región fuera de límites');
 return Object.freeze({t,...Object.fromEntries(fields.map(k=>[k,region[k]]))});
}
export function insertKey(frames,t,region){const f=keyframe(t,region);const next=frames.filter(k=>Math.abs(k.t-t)>.001);if(next.length>=64)throw Error('Máximo 64 claves por pista');return [...next,f].sort((a,b)=>a.t-b.t);}
export function sampleTrack(frames,t){
 if(!Number.isFinite(t)||!frames.length||t<frames[0].t||t>frames.at(-1).t)return null;
 const i=frames.findIndex(k=>k.t>=t);if(i===0||frames[i].t===t)return frames[i];const a=frames[i-1],b=frames[i],f=(t-a.t)/(b.t-a.t);return keyframe(t,Object.fromEntries(fields.map(k=>[k,a[k]+(b[k]-a[k])*f])));
}
export function previewDimensions(w,h){if(!Number.isFinite(w)||!Number.isFinite(h)||w<2||h<2)throw Error('Video inválido');const s=Math.min(1,320/w,180/h);return [Math.max(2,Math.round(w*s)),Math.max(2,Math.round(h*s))];}
export function depthAt(tracks,t,w,h,zero=.5,exportMode=false){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w*h>(exportMode?1280*720:320*180)||!Number.isFinite(zero)||zero<0||zero>1||tracks.length>4)throw Error('Mapa temporal inválido');
 const base=Math.round(zero*255),out=new Uint8Array(w*h).fill(base);const regions=tracks.map(f=>sampleTrack(f,t)).filter(Boolean).sort((a,b)=>a.depth-b.depth);
 for(const r of regions){const x0=Math.max(0,Math.floor((r.x-r.rx)*w)),x1=Math.min(w-1,Math.ceil((r.x+r.rx)*w)),y0=Math.max(0,Math.floor((r.y-r.ry)*h)),y1=Math.min(h-1,Math.ceil((r.y+r.ry)*h));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const d=Math.hypot(((x+.5)/w-r.x)/r.rx,((y+.5)/h-r.y)/r.ry);if(d>=1)continue;const f=Math.min(1,(1-d)*5);const i=y*w+x;out[i]=Math.round(out[i]+(r.depth*255-out[i])*f);}}
 return {depth:out,regions:regions.length};
}
export function renderTemporal(rgba,tracks,t,w,h,opts={}){const {depth,regions}=depthAt(tracks,t,w,h,opts.zero??.5,opts.exportMode===true);if(!regions||opts.strength===0)return {left:rgba.slice(),right:rgba.slice(),regions,fallback:false};const a=warpDepth(rgba,depth,w,h,{...opts,eye:1}),b=warpDepth(rgba,depth,w,h,{...opts,eye:-1});const fallback=a.fallback||b.fallback;return {left:fallback?rgba.slice():a.pixels,right:fallback?rgba.slice():b.pixels,regions,fallback};}
