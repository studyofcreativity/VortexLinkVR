export function paintDepth(map,w,h,x,y,r,value){if(!(map instanceof Uint8Array)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||map.length!==w*h||![x,y,r,value].every(Number.isFinite)||r<1||r>100||value<0||value>255)throw Error('Pincel inválido');for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(h-1,Math.ceil(y+r));j++)for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(w-1,Math.ceil(x+r));i++)if((i-x)**2+(j-y)**2<=r*r)map[j*w+i]=Math.round(value);return map;}
// Bounded undo/redo; snapshots are owned by the editor, not shared across files.
export class DepthHistory{
 constructor(map,budget=16*1024*1024){if(!(map instanceof Uint8Array)||!map.length||!Number.isInteger(budget)||budget<map.length)throw Error('Historial inválido');this.current=map.slice();this.past=[];this.future=[];this.max=Math.max(1,Math.min(32,Math.floor(budget/map.length)));}
 checkpoint(){this.past.push(this.current.slice());if(this.past.length>this.max)this.past.shift();this.future=[];}
 undo(){if(!this.past.length)return false;this.future.push(this.current.slice());this.current=this.past.pop();return true;}
 redo(){if(!this.future.length)return false;this.past.push(this.current.slice());this.current=this.future.pop();return true;}
}
export function paintStroke(map,w,h,a,b,r,value){if(!a||!b||![a.x,a.y,b.x,b.y,r].every(Number.isFinite)||r<1||r>100)throw Error('Trazo inválido');const n=Math.min(4096,Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/Math.max(1,r*.5))));for(let i=0;i<=n;i++)paintDepth(map,w,h,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r,value);return map;}
