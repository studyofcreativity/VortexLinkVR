export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const finite=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
export const clone=x=>JSON.parse(JSON.stringify(x));


let viewEpoch=0;
export function exitView(stage){viewEpoch++;if(!stage)return;stage.classList.remove?.('vortex-expanded');if(!document.querySelector?.('.vortex-expanded'))document.body?.classList.remove('vortex-view-open');if(document.fullscreenElement===stage)try{Promise.resolve(document.exitFullscreen?.()).catch(()=>{});}catch{}}
export function exitAllViews(){viewEpoch++;for(const el of document.querySelectorAll('.vortex-expanded'))exitView(el);if(document.fullscreenElement)exitView(document.fullscreenElement);}
export async function expandView(stage,report=()=>{}){if(!stage||stage.hidden)return false;if(document.fullscreenElement===stage||stage.classList.contains('vortex-expanded')){exitView(stage);return false;}exitAllViews();const token=viewEpoch;const attempt=stage.requestFullscreen;if(attempt){try{await attempt.call(stage);if(token!==viewEpoch){if(document.fullscreenElement===stage)exitView(stage);return false;}if(document.fullscreenElement===stage)return true;}catch{}}if(stage.hidden||token!==viewEpoch)return false;stage.classList.add('vortex-expanded');document.body.classList.add('vortex-view-open');report('Vista ampliada: tu navegador no admite pantalla completa nativa. Usa Salir para volver.');return true;}

