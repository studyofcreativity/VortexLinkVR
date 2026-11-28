// Relative rotation in screen coordinates; never infers physical translation.
const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const identity=()=>[0,0,0,1];
export function multiply(a,b){const [x,y,z,w]=a,[X,Y,Z,W]=b;return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z];}
export const inverse=q=>[-q[0],-q[1],-q[2],q[3]];
const axis=(i,a)=>{const q=[0,0,0,Math.cos(a/2)];q[i]=Math.sin(a/2);return q;};
export function sensorQuaternion(alpha,beta,gamma,screen=0){if(![alpha,beta,gamma,screen].every(Number.isFinite)||Math.abs(beta)>180||Math.abs(gamma)>90||Math.abs(alpha)>360)throw Error('Orientación incompleta');return multiply(multiply(multiply(axis(2,alpha*rad),axis(0,beta*rad)),axis(1,gamma*rad)),axis(2,-screen*rad));}
export function rotate(q,v){return multiply(multiply(q,[...v,0]),inverse(q)).slice(0,3);}
export function rotationMatrix(q){return [rotate(q,[1,0,0]),rotate(q,[0,1,0]),rotate(q,[0,0,1])].flat();}
export function headAngles(q){const [x,y,z]=rotate(q,[0,0,-1]);return {yaw:Math.atan2(x,-z),pitch:Math.asin(clamp(y,-1,1))};}
export class PoseTracker{constructor(){this.reset();}reset(){this.base=null;this.screen=null;this.last=null;}update(a,b,g,screen,now){if(!Number.isFinite(now)||(this.last!==null&&now<this.last))throw Error('Tiempo inválido');const q=sensorQuaternion(a,b,g,screen);if(this.screen!==screen||!this.base){this.base=q;this.screen=screen;}this.last=now;return multiply(inverse(this.base),q);}fresh(now,maxAge=750){return Number.isFinite(now)&&this.last!==null&&now>=this.last&&now-this.last<=maxAge;}}
export function optics(k1=0,k2=0,center=0){if(![k1,k2,center].every(Number.isFinite))throw Error('Óptica inválida');return {k1:clamp(k1,-.15,.3),k2:clamp(k2,0,.15),center:clamp(center,-.12,.12)};}
export function lensPoint(x,y,eye,profile){if(![x,y].every(Number.isFinite)||![-1,1].includes(eye))throw Error('Punto inválido');const {k1,k2,center}=optics(profile.k1,profile.k2,profile.center),dx=x-eye*center,r=dx*dx+y*y,f=1+k1*r+k2*r*r;return [dx*f,y*f];}
export function panoEyeRegion(width,height,format,index,swap=false){if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||![0,1].includes(index))throw Error('Dimensiones inválidas');const i=swap?1-index:index;if(format==='flat')return [0,0,1,1];if(format==='sbs'&&width%2===0)return [i*.5,0,.5,1];if(format==='tb'&&height%2===0)return [0,i*.5,1,.5];throw Error('Formato de panorama incompatible');}
