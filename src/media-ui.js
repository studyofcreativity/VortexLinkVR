import {seekTime,playbackStats,playbackRate} from './parts/media-tools.js';
const $=id=>document.getElementById(id);
export function setupMediaControls({hasMedia,isPaused,clearMedia}){
 const v=$('media'),allowed=()=>hasMedia()&&!isPaused()&&!document.hidden;
 function update(){if(!allowed()){$('mediaClock').textContent='Sin archivo activo';return;}const s=playbackStats(v);$('mediaClock').textContent=`${s.time} / ${s.duration}${s.total===null?'':` · ${s.dropped??'–'} / ${s.total} fotogramas descartados (según navegador)`}`;}
 function reset(){v.playbackRate=1;v.loop=false;v.muted=false;v.volume=.5;$('mediaRate').value='1';$('mediaLoop').checked=false;$('mediaVolume').value='50';$('mediaMute').checked=false;$('mediaClock').textContent='Sin archivo activo';}
 function seek(delta){if(!allowed())return;try{v.currentTime=seekTime(v.currentTime,v.duration,delta);}catch{}update();}
 document.addEventListener('keydown',e=>{if(!allowed()||!e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target?.tagName)||e.target?.isContentEditable)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(e.key==='ArrowLeft'?-10:10);}});
 $('mediaBack').onclick=()=>seek(-10);$('mediaForward').onclick=()=>seek(10);$('mediaUnload').onclick=clearMedia;
 $('mediaRate').onchange=()=>{if(allowed())try{v.playbackRate=playbackRate($('mediaRate').value);}catch{}};
 $('mediaLoop').onchange=()=>{if(allowed())v.loop=$('mediaLoop').checked;};$('mediaMute').onchange=()=>{if(allowed())v.muted=$('mediaMute').checked;};$('mediaVolume').oninput=()=>{const n=Number($('mediaVolume').value);if(allowed()&&Number.isFinite(n))v.volume=Math.min(1,Math.max(0,n/100));};
 for(const e of ['timeupdate','loadedmetadata','seeked','ended','pause','play'])v.addEventListener(e,update);
 v.addEventListener('ratechange',()=>{if(allowed())$('mediaRate').value=String(v.playbackRate);});v.addEventListener('volumechange',()=>{if(allowed()){$('mediaVolume').value=String(Math.round(v.volume*100));$('mediaMute').checked=v.muted;}});
 return {reset,update};
}
