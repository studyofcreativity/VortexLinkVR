// VortexLink Foundation — hardware
import {clamp,finite} from './util.js';
export function gamepadState(p){if(!p)return {connected:false,x:0,y:0};return {connected:true,x:clamp(finite(p.axes?.[0]),-1,1),y:clamp(finite(p.axes?.[1]),-1,1)};}
