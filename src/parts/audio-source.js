import {sourcePosition,listenerRelative} from './spatial.js';
export function audioSourceSettings({distance,azimuth,elevation,range,wall,volume,yaw=0,pitch=0,directivity=0,heading=0}){
 if(![distance,azimuth,elevation,range,volume,yaw,pitch,directivity,heading].every(Number.isFinite)||range<=0)throw Error('Configuración acústica inválida');
 const d=Math.max(1,Math.min(30,distance)),r=Math.min(30,range),gain=d>=r?0:Math.min(.12,Math.max(0,volume)*.12)*Math.min(1,1/d)*Math.max(0,1-(d/r)**3)*(wall?.35:1);
 const angle=(heading-azimuth-180)*Math.PI/180;const directional=1-Math.max(0,Math.min(1,directivity))*(1-Math.cos(angle))/2;
 return {position:listenerRelative(sourcePosition(d,azimuth,elevation),yaw,pitch),gain:gain*directional,cutoff:wall?650:18000};
}
