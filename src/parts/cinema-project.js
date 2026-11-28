import {keyframe,renderTemporal} from './motion-depth.js';
export function validateProject(p){
 if(!p||p.format!=='vortex-motion' || p.version!==1 || !Number.isFinite(p.duration)||p.duration<=0||p.duration>86400||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<2||p.height<2||p.width>16384||p.height>16384||!Number.isFinite(p.strength)||p.strength<0||p.strength>.02||!Array.isArray(p.tracks)||p.tracks.length!==4)throw Error('Proyecto MotionDepth no válido');
 const tracks=p.tracks.map(track=>{if(!Array.isArray(track)||track.length>64)throw Error('Pista inválida');let last=-1;return track.map(k=>{const f=keyframe(k?.t,k);if(f.t<=last||f.t>p.duration+.001)throw Error('Claves fuera de orden o duración');last=f.t;return f;});});
 return {format:'vortex-motion',version:1,width:p.width,height:p.height,duration:p.duration,strength:p.strength,tracks};
}
export function matchMedia(p,w,h,duration){if(w!==p.width||h!==p.height||!Number.isFinite(duration)||Math.abs(duration-p.duration)>.15)throw Error('El video no coincide con las dimensiones o duración del proyecto');return true;}
export function exportDimensions(w,h,maxWidth=1280,maxHeight=720){if(![w,h,maxWidth,maxHeight].every(n=>Number.isInteger(n)&&n>=2)||maxWidth>1280||maxHeight>720)throw Error('Dimensiones inválidas');const s=Math.min(1,maxWidth/w,maxHeight/h);return [Math.max(2,Math.floor(w*s/2)*2),Math.max(2,Math.floor(h*s/2)*2)];}
export function packEyes(left,right,w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w*h>1280*720||left.length!==w*h*4||right.length!==left.length)throw Error('Ojos incompatibles');const out=new Uint8Array(left.length*2),stride=w*4;for(let y=0;y<h;y++){out.set(left.subarray(y*stride,(y+1)*stride),y*stride*2);out.set(right.subarray(y*stride,(y+1)*stride),y*stride*2+stride);}return out;}
export function renderSBS(rgba,p,t,w,h){const r=renderTemporal(rgba,p.tracks,t,w,h,{strength:p.strength,exportMode:true});return {pixels:packEyes(r.left,r.right,w,h),fallback:r.fallback,regions:r.regions};}

// Optional local FFmpeg exporter; never executed on the web.
async function localCommand(){
const {spawn,execFile}=await import('node:child_process');
const {promisify}=await import('node:util');
const {stat,readFile,mkdtemp,rm,link,realpath}=await import('node:fs/promises');
const {resolve,dirname,extname,join}=await import('node:path');
const {fileURLToPath}=await import('node:url');
const exec=promisify(execFile);
const allowed=new Set(['.mp4','.mov','.mkv','.webm','.m4v','.avi']);
const inputOpts=['-protocol_whitelist','file,pipe','-format_whitelist','mov,matroska,webm,avi'];
async function localFile(path,max){const a=await stat(path);if(!a.isFile()||a.size>max)throw Error('Archivo local inválido o demasiado grande');return realpath(path);}
function start(args){const child=spawn('ffmpeg',args,{windowsHide:true,stdio:['pipe','pipe','pipe']});let err='';child.stderr.on('data',b=>{err=(err+b).slice(-4000)});const done=new Promise((res,rej)=>{child.once('error',rej);child.once('close',code=>code===0?res():rej(Error(`FFmpeg (${code}): ${err}`)));});done.catch(()=>{});child.stdin.on('error',()=>{});return {child,done};}
async function exportVideo(input,projectPath,output,{quality='720',onProgress=()=>{}}={}){
 if(!allowed.has(extname(input).toLowerCase())||extname(output).toLowerCase()!=='.mkv'||!['360','720'].includes(quality))throw Error('Usa un archivo de video local compatible, salida .mkv y calidad 360 o 720');
 const src=await localFile(resolve(input),32*1024**3),prj=await localFile(resolve(projectPath),128*1024),dest=resolve(output);
 try{await stat(dest);throw Error('La salida ya existe; elige otro nombre');}catch(e){if(e.code!=='ENOENT')throw e;}
 const p=validateProject(JSON.parse(await readFile(prj,'utf8')));
 const {stdout}=await exec('ffprobe',['-v','error',...inputOpts,'-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate:format=duration','-of','json',src],{timeout:30000,maxBuffer:1024*1024,windowsHide:true});
 const info=JSON.parse(stdout),v=info.streams?.[0];if(!v)throw Error('Video no encontrado');const duration=Number(info.format.duration);matchMedia(p,v.width,v.height,duration);
 const [a,b]=String(v.avg_frame_rate).split('/').map(Number);const fps=a/b;if(!Number.isFinite(fps)||fps<1||fps>60)throw Error('Se admiten videos de 1 a 60 FPS');
 const [w,h]=exportDimensions(v.width,v.height,quality==='360'?640:1280,quality==='360'?360:720),bytes=w*h*4;
 const dir=await mkdtemp(join(dirname(dest),'.vortex-export-'));const temp=join(dir,'output.mkv');let dec,enc,frames=0,fallback=0,active=0;
 const abort=()=>{dec?.child.kill();enc?.child.kill();};process.once('SIGINT',abort);
 try{
  dec=start(['-nostdin','-v','error',...inputOpts,'-noautorotate','-i',src,'-map','0:v:0','-an','-sn','-dn','-vf',`fps=${a}/${b},scale=${w}:${h}`,'-pix_fmt','rgba','-f','rawvideo','-threads','1','pipe:1']);dec.child.stdin.end();
  enc=start(['-nostdin','-v','error','-f','rawvideo','-pix_fmt','rgba','-s',`${w*2}x${h}`,'-r',`${a}/${b}`,'-i','pipe:0',...inputOpts,'-i',src,'-map','0:v:0','-map','1:a?','-map_metadata','-1','-map_metadata:s','-1','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','copy','-metadata:s:v:0','stereo_mode=left_right','-f','matroska',temp]);enc.child.stdout.resume();
  let frame=Buffer.allocUnsafe(bytes),offset=0;
  for await(const chunk of dec.child.stdout){let pos=0;while(pos<chunk.length){const n=Math.min(bytes-offset,chunk.length-pos);chunk.copy(frame,offset,pos,pos+n);offset+=n;pos+=n;if(offset===bytes){if(frames>Math.ceil(duration*fps)+Math.ceil(fps*2))throw Error('Duración excedida');const r=renderSBS(frame,p,frames/fps,w,h);if(r.fallback)fallback++;if(r.regions)active++;await new Promise((res,rej)=>enc.child.stdin.write(r.pixels,e=>e?rej(e):res()));frames++;offset=0;if(frames%Math.max(1,Math.round(fps))===0)onProgress({frames,seconds:frames/fps,duration});}}}
  await dec.done;if(offset||!frames)throw Error('Decodificación incompleta');enc.child.stdin.end();await enc.done;
  if(Math.abs(frames/fps-duration)>Math.max(.15,2/fps))throw Error('Duración de salida inesperada');
  await link(temp,dest); // publish atomically; never overwrite existing output
  return {frames,active,fallback,width:w*2,height:h,fps,seconds:frames/fps};
 }finally{process.removeListener('SIGINT',abort);abort();await Promise.allSettled([dec?.done,enc?.done]);await rm(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){const [input,project,output,quality='720']=process.argv.slice(2);if(!input||!project||!output){console.error('Uso: node src/parts/cinema-project.js video.mp4 proyecto.json salida.mkv [360|720]');process.exitCode=1;}else try{const r=await exportVideo(input,project,output,{quality,onProgress:p=>console.log(`${p.seconds.toFixed(1)} / ${p.duration.toFixed(1)} s`)});console.log(JSON.stringify(r));}catch(e){console.error(e.message);process.exitCode=1;}}
}
if (typeof process !== 'undefined' && process.versions?.node && process.argv[1]) {
 const {pathToFileURL}=await import('node:url');
 if(pathToFileURL(process.argv[1]).href===import.meta.url) { try { await localCommand(); } catch(e) { console.error(e.message); process.exitCode=1; } }
}
