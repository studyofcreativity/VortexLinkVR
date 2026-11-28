// VortexLink Foundation — bridge

export function bridgeStatus(){return {native:false,remoteControl:false,scope:'loopback',message:'Bridge web experimental en el menú; puente nativo y control remoto pendientes.'};}

// Unified package: this local-only entry point is never started by the browser.
async function localCommand(){
 if(process.argv[2]==='--diagnostic') { const os=await import('node:os'); console.log(JSON.stringify({platform:process.platform,architecture:process.arch,node:process.versions.node,logicalCPU:os.availableParallelism(),memoryMiB:Math.floor(os.totalmem()/1048576),networkAdapters:Object.values(os.networkInterfaces()).filter(a=>a?.some(i=>!i.internal)).length,pcvrVerified:false},null,2));return; }
 if(process.argv[2]!=='--serve')throw Error('Uso: node src/parts/bridge.js --serve o --diagnostic');
 const {default:http}=await import('node:http'); const {readFile}=await import('node:fs/promises'); const {fileURLToPath}=await import('node:url');
const {randomBytes,createHash}=await import('node:crypto');
const rnd=n=>randomBytes(n).toString('hex'), hash=s=>createHash('sha256').update(s).digest('hex');
const tokenPattern=/^[a-f0-9]{64}$/, idPattern=/^[a-f0-9]{32}$/;
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const error=(status,message)=>Object.assign(Error(message),{status});
function privateRooms({now=Date.now,ttl=30*60*1000,inviteTTL=2*60*1000,maxRooms=8}={}){
 const rooms=new Map();
 function sweep(){const t=now();for(const [id,r] of rooms){if(r.expires<=t){rooms.delete(id);continue;}for(const [k,v] of r.invites)if(v<=t)r.invites.delete(k);}}
 function lookup(id){if(typeof id!=='string'||!idPattern.test(id))throw error(400,'Sala inválida');const r=rooms.get(id);if(!r)throw error(404,'Sala no disponible');return r;}
 function auth(r,token){if(typeof token!=='string'||!tokenPattern.test(token))throw error(401,'Sesión inválida');const member=r.members.get(hash(token));if(!member)throw error(401,'Sesión inválida');return member;}
 function host(m){if(m.role!=='host')throw error(403,'Acción reservada al anfitrión');}
 function member(r,role){const token=rnd(32),id=rnd(16);r.members.set(hash(token),{id,role,last:0,joined:r.cursor});return {room:r.id,member:id,role,token,cursor:r.cursor,expires:r.expires};}
 function action(op,body,token){sweep();if(op==='create'){if(!exact(body,[]))throw error(400,'Datos inválidos');if(rooms.size>=maxRooms)throw error(429,'Límite de salas');const r={id:rnd(16),expires:now()+ttl,members:new Map(),invites:new Map(),events:[],cursor:0};rooms.set(r.id,r);return member(r,'host');}
 if(op==='join'){if(!exact(body,['room','invite'])||typeof body.invite!=='string'||!tokenPattern.test(body.invite))throw error(400,'Invitación inválida');const r=lookup(body.room),h=hash(body.invite);if(!r.invites.has(h))throw error(403,'Invitación caducada o usada');if(r.members.size>=4)throw error(409,'Sala llena');r.invites.delete(h);return member(r,'guest');}
 const fields={invite:['room'],send:['room','packet'],poll:['room','after'],leave:['room'],close:['room'],kick:['room','member']}[op];if(!fields||!exact(body,fields))throw error(400,'Datos inválidos');const r=lookup(body.room),m=auth(r,token);
 if(op==='invite'){host(m);if(r.invites.size>=4||r.members.size>=4)throw error(429,'Límite de invitaciones');const invite=rnd(32),expires=Math.min(r.expires,now()+inviteTTL);r.invites.set(hash(invite),expires);return {invite,expires};}
 if(op==='send'){const p=body.packet;if(!exact(p,['seq','iv','data'])||!Number.isSafeInteger(p.seq)||p.seq!==m.last+1||p.seq>1e7||typeof p.iv!=='string'||! /^[a-f0-9]{24}$/.test(p.iv)||typeof p.data!=='string'||p.data.length<32||p.data.length>512||p.data.length%2||! /^[a-f0-9]+$/.test(p.data))throw error(400,'Paquete inválido o repetido');m.last=p.seq;const event={cursor:++r.cursor,sender:m.id,role:m.role,packet:{seq:p.seq,iv:p.iv,data:p.data}};r.events.push(event);if(r.events.length>64)r.events.shift();return {cursor:event.cursor};}
 if(op==='poll'){if(!Number.isSafeInteger(body.after)||body.after<m.joined||body.after>r.cursor)throw error(400,'Cursor inválido');const oldest=r.events[0]?.cursor??r.cursor+1;return {events:r.events.filter(e=>e.cursor>body.after),gap:body.after<oldest-1,cursor:r.cursor,members:[...r.members.values()].map(({id,role})=>({id,role})),expires:r.expires};}
 if(op==='kick'){host(m);if(typeof body.member!=='string'||!idPattern.test(body.member)||body.member===m.id)throw error(400,'Invitado inválido');for(const [k,v] of r.members)if(v.id===body.member){r.members.delete(k);r.invites.clear();return {removed:true};}return {removed:false};}
 if(op==='close'){host(m);rooms.delete(r.id);return {closed:true};}
 if(op==='leave'){if(m.role==='host')rooms.delete(r.id);else r.members.delete(hash(token));return {left:true};}
 throw error(404,'Ruta inválida');}
 return {action,sweep};
}
function roomHandler(store,origin){const windowMs=10000,maxRequests=180;let start=Date.now(),requests=0;return async(req,res,headers)=>{const reply=(status,body)=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));};if(req.method!=='POST')return reply(405,{error:'Método no permitido'});if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reply(403,{error:'Origen o formato no autorizado'});const t=Date.now();if(t-start>=windowMs){start=t;requests=0;}if(++requests>maxRequests)return reply(429,{error:'Demasiadas solicitudes'});const op=req.url.slice('/api/private/'.length);if(!['create','join','invite','send','poll','leave','close','kick'].includes(op))return reply(404,{error:'Ruta inválida'});const a=req.headers.authorization;const token=typeof a==='string'&&a.startsWith('Bearer ')?a.slice(7):undefined;try{let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>2048){return reply(413,{error:'Solicitud demasiado grande'});}chunks.push(c);}let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw error(400,'JSON inválido');}return reply(200,store.action(op,body,token));}catch(e){return reply(e.status||500,{error:e.status?e.message:'Error local'});}};}

const root = new URL('../../', import.meta.url);
const routes = new Map([['/',['index.html','text/html; charset=utf-8']],['/style.css',['style.css','text/css; charset=utf-8']],['/src/engines.js',['src/engines.js','text/javascript; charset=utf-8']],['/src/app.js',['src/app.js','text/javascript; charset=utf-8']]]);
for(const name of ['core','vision','sound','depth','stereo','physics','motion','hands','avatar','hardware','sync','online','connect','worlds','creator','access','fortress','guardian','zeroloss','bridge','util','cinema','spatial','pairing','panorama','audio-source','depth-paint','progress','cardboard','motion-depth','cinema-project','object-track','media-tools','fusion','nexus','horizon','sentinel','atlas','archive','private-room','coverage','depth-weights']) routes.set(`/src/parts/${name}.js`,[`src/parts/${name}.js`,'text/javascript; charset=utf-8']);
routes.set('/src/cinema-ui.js',['src/cinema-ui.js','text/javascript; charset=utf-8']);
for(const name of ['panorama-ui','audio-ui','progress-ui','motion-depth-ui','media-ui','nexus-ui','horizon-ui','sentinel-ui','atlas-ui','private-room-ui','coverage-ui'])routes.set(`/src/${name}.js`,[`src/${name}.js`,'text/javascript; charset=utf-8']);
routes.set('/bridge',['bridge.html','text/html; charset=utf-8']);
routes.set('/bridge.html',['bridge.html','text/html; charset=utf-8']);
routes.set('/index.html',['index.html','text/html; charset=utf-8']);
routes.set('/favicon.svg',['favicon.svg','image/svg+xml']);
routes.set('/src/bridge-ui.js',['src/bridge-ui.js','text/javascript; charset=utf-8']);
for(const name of ['receiver-web/index.html','receiver-web/style.css','receiver-web/src/bridge-ui.js','receiver-web/src/parts/cinema.js','receiver-web/src/parts/pairing.js']) routes.set('/'+name,[name,name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8']);
routes.set('/receiver-web/',routes.get('/receiver-web/index.html'));
const port=Number(process.env.PORT||8787);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Puerto inválido');
const store=privateRooms(), handleRoom=roomHandler(store,`http://127.0.0.1:${port}`);
const cleanup=setInterval(()=>store.sweep(),30000);cleanup.unref();
const server=http.createServer(async(req,res)=>{
 const headers={'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; media-src blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'no-store','Permissions-Policy':'camera=(), microphone=(), geolocation=(), display-capture=(), fullscreen=(self)'};
 const [path,query]=req.url.split('?');
 if(['/bridge','/bridge.html'].includes(path))headers['Permissions-Policy']='camera=(), microphone=(), geolocation=(), display-capture=(self), fullscreen=(self)';
 const allowedHost = `127.0.0.1:${port}`;
 if(req.headers.host!==allowedHost){res.writeHead(403,headers);return res.end('Host no autorizado');}
 if(req.url.startsWith('/api/private/'))return handleRoom(req,res,headers);
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,headers);return res.end();}
 const route=(!query||query==='v=0164')&&routes.get(path);if(!route){res.writeHead(404,headers);return res.end('No encontrado');}
 try{const data=await readFile(fileURLToPath(new URL(route[0],root)));res.writeHead(200,{...headers,'Content-Type':route[1]});res.end(req.method==='HEAD'?undefined:data);}catch{res.writeHead(500,headers);res.end('Error local');}
});server.requestTimeout=10000;server.headersTimeout=5000;server.listen(port,'127.0.0.1',()=>console.log(`VortexLink VR: http://127.0.0.1:${port} (solo este equipo)`));

}
if (typeof process !== 'undefined' && process.versions?.node && process.argv[1]) {
 const {pathToFileURL}=await import('node:url');
 if(pathToFileURL(process.argv[1]).href===import.meta.url) { try { await localCommand(); } catch(e) { console.error(e.message); process.exitCode=1; } }
}
