export function safetyCheck({paused,orientationAvailable}){return {status:paused?'paused':orientationAvailable?'orientation-only':'manual',physicalObstacleDetection:false};}
// Fail closed before attempting cleanup. A failed cleanup never skips the others.
export class SessionStop{
 #core;#permissions;#tasks;#failed=[];#running=false;
 constructor(core,permissions,tasks){this.#core=core;this.#permissions=permissions;this.#tasks=Object.entries(tasks);}
 stop(){if(this.#running)return this.#failed.slice();this.#running=true;this.#permissions.lock();this.#core.set('paused',true);this.#failed=[];for(const [name,fn] of this.#tasks){try{fn();}catch{this.#failed.push(name);}}this.#running=false;return this.#failed.slice();}
 resume(){if(this.#running||this.#failed.length)return false;this.#permissions.unlock();this.#core.set('paused',false);return true;}
}
