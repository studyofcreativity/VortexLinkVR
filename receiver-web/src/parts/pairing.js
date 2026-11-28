// Manual one-to-one WebRTC signaling. Only negotiated one-way video is allowed.
const MAX=65536, SDP_MAX=60000, PREFIX='VL2.';
const fail=message=>{throw new Error(message);};
function normalSDP(s){return s.replace(/^\uFEFF/,'').replace(/\r\n|\r|\n/g,'\n').replace(/\n+$/,'')+'\n';}
function readJSON(raw){
 let s=raw.trim().replace(/^\uFEFF/,'').trim();
 if(/^```(?:json|text)?\s*\n/i.test(s)&&/\n```$/.test(s))s=s.replace(/^```(?:json|text)?\s*\n/i,'').replace(/\n```$/,'').trim();
 // Some messaging apps wrap an otherwise unescaped JSON object in quotes.
 if(s.startsWith('“{')&&s.endsWith('}”'))s=s.slice(1,-1);
 for(let i=0;i<3;i++){let value;try{value=JSON.parse(s);}catch{if(i===0&&s.startsWith('"{')&&s.endsWith('}"')){s=s.slice(1,-1);continue;}fail('Código JSON ilegible o incompleto. Copia el código entero o importa el archivo original.');}if(typeof value!=='string')return value;s=value.trim();}
 fail('Demasiadas capas de texto en el código');
}
export function parseDescription(raw,expected){
 if(typeof raw!=='string'||raw.length>MAX)fail('Código vacío, inválido o demasiado largo');
 const d=readJSON(raw);
 if(!d||typeof d!=='object'||Array.isArray(d))fail('El código no contiene una descripción WebRTC');
 if(d.type!==expected)fail(expected==='offer'?'Se necesita la OFERTA del PC, no la respuesta.':'Se necesita la RESPUESTA del celular, no la oferta.');
 if(typeof d.sdp!=='string'||d.sdp.length>SDP_MAX)fail('El código no contiene SDP válido o supera el límite');
 const sdp=normalSDP(d.sdp), lines=sdp.split('\n');
 if(lines[0]!=='v=0')fail('Falta el encabezado SDP v=0; código incompleto');
 if(lines.some(l=>/^o=.*#{3,}/.test(l)))fail('El identificador SDP fue ocultado o modificado. Genera una oferta nueva y usa Copiar o el archivo original.');
 const media=lines.filter(l=>/^m=/.test(l));
 if(media.length!==1||!/^m=video[ \t]+/i.test(media[0]||''))fail('Este puente admite exactamente una pista de video, sin audio ni canales de datos');
 const fields=media[0].trim().split(/\s+/);
 if(fields[1]==='0')fail('El receptor rechazó la pista de video (puerto SDP 0). Prueba Chrome o Edge actualizado en ambos dispositivos.');
 const fingerprint=lines.some(l=>{const m=l.match(/^a=fingerprint:[ \t]*(sha-256|sha-384|sha-512)[ \t]+([0-9a-f:]+)[ \t]*$/i);if(!m)return false;const len={'sha-256':32,'sha-384':48,'sha-512':64}[m[1].toLowerCase()];return m[2].split(':').length===len&&m[2].split(':').every(x=>/^[0-9a-f]{2}$/i.test(x));});
 if(!fingerprint)fail('Falta una huella DTLS válida (SHA-256/384/512). No se permite una conexión sin identidad criptográfica.');
 return {type:d.type,sdp:sdp.replace(/\n/g,'\r\n')};
}
export function validateDirection(description,kind){
 const d=parseDescription(typeof description==='string'?description:JSON.stringify(description),kind);
 const lines=d.sdp.split('\r\n'), start=lines.findIndex(l=>l.startsWith('m='));
 const directions=ls=>ls.map(l=>l.match(/^a=(sendonly|recvonly|sendrecv|inactive)[ \t]*$/)).filter(Boolean).map(m=>m[1]);
 const session=directions(lines.slice(0,start)), media=directions(lines.slice(start));
 if(session.length>1||media.length>1)fail('El SDP contiene direcciones de video contradictorias');
 if((media[0]||session[0]||'sendrecv')!==(kind==='offer'?'sendonly':'recvonly'))fail('Dirección de video no autorizada: solo se admite PC → celular');
 return d;
}
export async function pairCode(offer,answer){const o=parseDescription(offer,'offer'),a=parseDescription(answer,'answer');const bytes=new TextEncoder().encode(JSON.stringify([o.sdp,a.sdp]));const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));return Array.from(hash.slice(0,8),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase().match(/.{4}/g).join('-');}
export function captureAllowed(surface){return surface==='window'||surface==='browser';}
function toB64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function fromB64(s){if(!/^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)fail('Código comprimido dañado o incompleto');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}
// Bounded LZSS: no browser-specific CompressionStream dependency. 4 KiB window,
// 3–18 byte matches, groups of 8 tokens. Header = raw length + CRC32.
function crc32(bytes){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
function compress(bytes){
 const out=[0,0,0,0,0,0,0,0], index=new Map();let pos=0;
 const key=i=>(bytes[i]<<16)|(bytes[i+1]<<8)|bytes[i+2];
 function remember(i){if(i+2>=bytes.length)return;const k=key(i),a=index.get(k)||[];a.push(i);while(a.length>48||i-a[0]>4096)a.shift();index.set(k,a);}
 while(pos<bytes.length){const flagIndex=out.length;out.push(0);let flags=0;
  for(let bit=0;bit<8&&pos<bytes.length;bit++){
   let len=0,dist=0;const candidates=pos+2<bytes.length?(index.get(key(pos))||[]):[];
   for(let j=candidates.length-1;j>=0;j--){const p=candidates[j],d=pos-p;if(d>4096)break;let l=0;while(l<18&&pos+l<bytes.length&&bytes[p+l]===bytes[pos+l])l++;if(l>len&&l>=3){len=l;dist=d;if(l===18)break;}}
   if(len>=3){flags|=1<<bit;const n=dist-1;out.push(n>>4,((n&15)<<4)|(len-3));for(let k=0;k<len;k++)remember(pos+k);pos+=len;}
   else {out.push(bytes[pos]);remember(pos++);}
  }out[flagIndex]=flags;
 }
 const packed=Uint8Array.from(out),v=new DataView(packed.buffer);v.setUint32(0,bytes.length);v.setUint32(4,crc32(bytes));return packed;
}
function decompress(packed){
 if(packed.length<9)fail('Código VL2 incompleto');const v=new DataView(packed.buffer,packed.byteOffset,packed.byteLength),n=v.getUint32(0),crc=v.getUint32(4);
 if(!n||n>MAX)fail('Código descomprimido demasiado largo');const out=new Uint8Array(n);let i=8,p=0;
 while(p<n){if(i>=packed.length)fail('Código VL2 truncado');const flags=packed[i++];for(let b=0;b<8&&p<n;b++){
  if(flags&(1<<b)){if(i+1>=packed.length)fail('Código VL2 truncado');const a=packed[i++],z=packed[i++],d=((a<<4)|(z>>4))+1,l=(z&15)+3;if(d>p||p+l>n)fail('Código VL2 inválido');for(let k=0;k<l;k++){out[p]=out[p-d];p++;}}
  else {if(i>=packed.length)fail('Código VL2 truncado');out[p++]=packed[i++];}
 }}if(i!==packed.length||crc32(out)!==crc)fail('El código VL2 está dañado o fue modificado');return out;
}
export async function encodeSignal(d,kind){const raw=JSON.stringify(validateDirection(d,kind));return PREFIX+toB64(compress(new TextEncoder().encode(raw)));}
export async function decodeSignal(input,kind){
 if(typeof input!=='string'||input.length>MAX*2)fail('Código demasiado largo');let raw=input.trim().replace(/^\uFEFF/,'').trim();
 if(/^```(?:json|text)?\s*\n/i.test(raw)&&/\n```$/.test(raw))raw=raw.replace(/^```(?:json|text)?\s*\n/i,'').replace(/\n```$/,'').trim();
 if(/^['"“]VL[12]\./.test(raw)&&/['"”]$/.test(raw))raw=raw.slice(1,-1);
 if(raw.startsWith(PREFIX)){raw=new TextDecoder('utf-8',{fatal:true}).decode(decompress(fromB64(raw.slice(PREFIX.length).replace(/\s/g,''))));}
 else if(raw.startsWith('VL1.')){if(typeof DecompressionStream==='undefined')fail('Este navegador no lee VL1. Actualiza ambos dispositivos a 0.16.4 y genera un código VL2.');const reader=new Blob([fromB64(raw.slice(4).replace(/\s/g,''))]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();const chunks=[];let n=0;try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>MAX)fail('Código descomprimido demasiado largo');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}raw=await new Blob(chunks).text();}
 else if(/^v=0(?:\r?\n|\r)/.test(raw))raw=JSON.stringify({type:kind,sdp:raw});
 return validateDirection(raw,kind);
}
export function iceSummary(sdp){const candidates=String(sdp).split(/\r?\n/).filter(l=>l.startsWith('a=candidate:'));return {count:candidates.length,mdns:candidates.filter(l=>/\.local\s/i.test(l)).length,reflexive:candidates.filter(l=>/\styp srflx\b/.test(l)).length,relay:candidates.filter(l=>/\styp relay\b/.test(l)).length};}
