// VortexLink Foundation — motion
import {clamp,finite} from './util.js';
export function orientation(beta,gamma){return {yaw:clamp(finite(gamma)*Math.PI/180,-.55,.55),pitch:clamp((finite(beta,90)-90)*Math.PI/180,-.35,.35)};}
