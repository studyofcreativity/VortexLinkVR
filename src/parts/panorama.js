// Equirectangular mapping: camera forward is -Z; longitude wraps at ±180°.
export function panoramaUV(x,y,aspect,yaw,pitch,fov,span=360){
 if(![x,y,aspect,yaw,pitch,fov].every(Number.isFinite)||aspect<=0||fov<30||fov>100||![180,360].includes(span))throw Error('Parámetros de panorama inválidos');
 const t=Math.tan(fov*Math.PI/360),a=x*aspect*t,b=y*t,c=Math.cos(pitch),s=Math.sin(pitch),p=b*c+s,z=b*s-c,cy=Math.cos(yaw),sy=Math.sin(yaw),xx=a*cy-z*sy,zz=a*sy+z*cy;
 const lon=Math.atan2(xx,-zz),lat=Math.atan2(p,Math.hypot(xx,zz)),u=lon/(span*Math.PI/180)+.5;
 return {u:span===360?((u%1)+1)%1:u,v:.5-lat/Math.PI,visible:span===360||u>=0&&u<=1};
}
export function panoramaSettings(yaw,pitch,fov,span){if(![yaw,pitch,fov].every(Number.isFinite)||![180,360].includes(span))throw Error('Configuración inválida');return {yaw:((yaw+180)%360+360)%360-180,pitch:Math.max(-85,Math.min(85,pitch)),fov:Math.max(30,Math.min(100,fov)),span};}
