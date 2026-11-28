import {WORLDS} from './worlds.js';
import {validateAvatar} from './avatar.js';
export const SYSTEMS=Object.freeze(['Core','Vision','Sound','Depth','Stereo','Physics','Motion','Hands','Avatar','Hardware','Sync','Online','Connect','Worlds','Creator','Access','Fortress','Guardian','ZeroLoss','Bridge']);
const defaults=()=>({world:'space',mode:'mono',intensity:.35,head:0,pitch:0,avatar:Object.freeze({color:'#85b9c6',style:'glove'}),hands:true,paused:false,ballZ:4,brightness:1});
const num=(v,min,max)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Valor fuera de rango');return v;};
function validate(k,v){switch(k){case 'world':if(typeof v==='string'&&Object.hasOwn(WORLDS,v))return v;break;case 'mode':if(['mono','stereo'].includes(v))return v;break;case 'head':return num(v,-Math.PI,Math.PI);case 'pitch':return num(v,-Math.PI/2,Math.PI/2);case 'intensity':case 'brightness':return num(v,0,1);case 'ballZ':return num(v,1.4,9);case 'paused':case 'hands':if(typeof v==='boolean')return v;break;case 'avatar':if(v&&typeof v==='object')return Object.freeze(validateAvatar(v.style,v.color));break;}throw Error('Estado inválido o desconocido: '+k);}
export class Core extends EventTarget{
 #state=Object.freeze(defaults());#revision=0;
 get state(){return this.#state;}get revision(){return this.#revision;}
 set(key,value){return this.update({[key]:value});}
 update(patch){if(!patch||Object.getPrototypeOf(patch)!==Object.prototype)throw Error('Cambio inválido');const next={...this.#state};const keys=[];for(const [k,v] of Object.entries(patch)){const val=validate(k,v);if(k==='avatar'?val.color!==next.avatar.color||val.style!==next.avatar.style:val!==next[k]){next[k]=val;keys.push(k);}}if(!keys.length)return false;this.#state=Object.freeze(next);this.#revision++;const e=new Event('change');Object.defineProperty(e,'detail',{value:Object.freeze({revision:this.#revision,keys:Object.freeze(keys),state:this.#state})});this.dispatchEvent(e);return true;}
 snapshot(){return {...this.#state,avatar:{...this.#state.avatar}};}
}
