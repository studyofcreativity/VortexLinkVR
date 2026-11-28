// VortexLink Foundation — stereo
import {clamp,finite} from './util.js';
export function eyes(mode,intensity){const half=.032*clamp(finite(intensity),0,1);return mode==='stereo'?[-half,half]:[0];}
