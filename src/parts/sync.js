// VortexLink Foundation — sync
import {clamp} from './util.js';
export function driftAction(local,remote){const d=remote-local;if(Math.abs(d)>.5)return {seek:remote,rate:1};return {seek:null,rate:clamp(1+d*.1,.97,1.03)};}
