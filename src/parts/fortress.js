const NAMES=Object.freeze(['orientation','local-media','demo-room','local-photo','local-audio']);
export function allowedOutput(data,output){return data?.scope==='public'&&['preview','export','local-demo'].includes(output);}
export class Permissions extends EventTarget{
 #p=new Map();#epoch=0;#locked=false;
 get locked(){return this.#locked;}
 grant(name){if(this.#locked||!NAMES.includes(name))return false;if(!this.#p.has(name)){this.#p.set(name,++this.#epoch);this.dispatchEvent(new Event('change'));}return true;}
 has(n){return !this.#locked&&this.#p.has(n);}
 lease(n){return this.has(n)?this.#p.get(n):null;}
 valid(n,lease){return lease!==null&&this.has(n)&&this.#p.get(n)===lease;}
 revoke(n){if(this.#p.delete(n)){this.#epoch++;this.dispatchEvent(new Event('change'));}}
 clear(){this.#p.clear();this.#epoch++;this.dispatchEvent(new Event('change'));}
 lock(){this.#locked=true;this.clear();}
 unlock(){this.#locked=false;this.dispatchEvent(new Event('change'));}
 snapshot(){return Object.freeze(Object.fromEntries(NAMES.map(n=>[n,this.has(n)])));}
}
