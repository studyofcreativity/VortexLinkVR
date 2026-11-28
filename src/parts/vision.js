// VortexLink Foundation — vision

export function project(o,eye=0,yaw=0,pitch=0){const c=Math.cos(yaw),s=Math.sin(yaw);const x=o.x;const xr=x*c-o.z*s,z0=x*s+o.z*c;const p=Math.cos(pitch),q=Math.sin(pitch);const yr=o.y*p-z0*q,z=o.y*q+z0*p;if(z<=.35)return null;return {x:(xr-eye)/z,y:yr/z,r:o.r/z,z};}
