// VortexLink Foundation — physics
import {clamp,finite} from './util.js';
export function stepBall(z,dt,paused=false){return paused?z:Math.max(1.4,z-clamp(finite(dt),0,.1)*2);}
