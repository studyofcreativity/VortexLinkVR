// VortexLink Foundation — online
import {WORLDS} from './worlds.js';
export function validateRoomMessage(m){return !!m&&m.type==='world'&&typeof m.sender==='string'&&/^[a-f0-9-]{36}$/.test(m.sender)&&Object.hasOwn(WORLDS,m.world)&&Object.keys(m).every(k=>['type','sender','world'].includes(k));}
// This is an unauthenticated same-origin demo, not a private or remote server.
export function validRoomName(name){return typeof name==='string'&&/^[a-zA-Z0-9_-]{3,24}$/.test(name);}
const uid=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s);
export function validDemoPacket(m){if(!m||!uid(m.sender)||m.v!==1)return false;const keys=Object.keys(m);if(m.type==='hello')return keys.length===3&&keys.every(k=>['v','type','sender'].includes(k));return m.type==='state'&&keys.length===6&&keys.every(k=>['v','type','sender','world','clock','author'].includes(k))&&Object.hasOwn(WORLDS,m.world)&&Number.isSafeInteger(m.clock)&&m.clock>=0&&m.clock<1e9&&uid(m.author);}
export class DemoRoom{
 #channel=null;#sender;#state;#onWorld;#onStatus;#make;#active;
 constructor({sender,onWorld,onStatus=()=>{},makeChannel=n=>new BroadcastChannel(n),isAllowed=()=>true}){if(!uid(sender))throw Error('ID inválido');this.#sender=sender;this.#onWorld=onWorld;this.#onStatus=onStatus;this.#make=makeChannel;this.#active=isAllowed;}
 join(name,world){this.leave();if(!validRoomName(name)||!Object.hasOwn(WORLDS,world)||!this.#active())throw Error('Sala no disponible');const ch=this.#make('vortex-demo-'+name);this.#channel=ch;this.#state={world,clock:0,author:this.#sender};ch.onmessage=e=>{if(ch!==this.#channel||!this.#active()||!validDemoPacket(e.data)||e.data.sender===this.#sender)return;const m=e.data;if(m.type==='hello'){if(this.#state.clock===0)this.#state={...this.#state,clock:1};this.#send();return;}const a=this.#state;if(m.clock>a.clock||(m.clock===a.clock&&m.author>a.author)){this.#state={world:m.world,clock:m.clock,author:m.author};this.#onWorld(m.world);this.#onStatus('Mundo sincronizado entre pestañas.');}};ch.postMessage({v:1,type:'hello',sender:this.#sender});}
 #send(){this.#channel?.postMessage({v:1,type:'state',sender:this.#sender,...this.#state});}
 publish(world){if(!this.#channel||!this.#active()||!Object.hasOwn(WORLDS,world)||this.#state.clock>=999999998)return false;this.#state={world,clock:Math.max(1,this.#state.clock)+1,author:this.#sender};this.#send();return true;}
 leave(){if(this.#channel){this.#channel.onmessage=null;this.#channel.close();this.#channel=null;}this.#state=null;}
 get joined(){return this.#channel!==null;}
}
