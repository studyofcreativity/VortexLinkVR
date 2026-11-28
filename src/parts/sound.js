// VortexLink Foundation — sound
import {clamp,finite} from './util.js';
export function spatialGain(distance,range,wall=false){const d=Math.max(0,finite(distance)),r=Math.max(.1,finite(range,1));return d>=r?0:clamp(1/(1+d)*(1-d/r)*(wall?.35:1),0,1);}
