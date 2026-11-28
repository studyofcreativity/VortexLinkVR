// Calibrated depth input and lossless mesh serialization. No camera or physical safety claims.
const finite=(v,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('Valor fuera de rango');return v;};
const int=(v,lo,hi)=>{finite(v,lo,hi);if(!Number.isInteger(v))throw Error('Se requiere entero');return v;};
export function calibratedMesh(pixels,w,h,{near,far,fx,fy,cx,cy,jump}){
 int(w,2,256);int(h,2,256);finite(near,.05,100);finite(far,near+.001,100);finite(fx,1,10000);finite(fy,1,10000);finite(cx,0,w-1);finite(cy,0,h-1);finite(jump,.001,100);
 if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==w*h*4)throw Error('Mapa inválido');
 const vertices=[],faces=[],gridIndices=[],idx=new Int32Array(w*h).fill(-1),zs=new Float64Array(w*h);
 for(let i=0;i<w*h;i++){if(!pixels[i*4+3])continue;const z=near+(far-near)*(1-pixels[i*4]/255);zs[i]=z;idx[i]=vertices.length;gridIndices.push(i);vertices.push([(i%w-cx)*z/fx,(cy-Math.floor(i/w))*z/fy,-z]);}
 const add=(a,b,c)=>{if(idx[a]<0||idx[b]<0||idx[c]<0)return;if(Math.max(zs[a],zs[b],zs[c])-Math.min(zs[a],zs[b],zs[c])<=jump)faces.push([idx[a],idx[b],idx[c]]);};
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x;add(i,i+w,i+1);add(i+1,i+w,i+w+1);}
 return {vertices,faces,gridIndices,units:'m-input-calibrated'};
}
// GLB 2.0: actual indexed triangles, positions and computed normals. Does not encode textures.
export function meshGLB(mesh){
 const vs=mesh?.vertices,fs=mesh?.faces;if(!Array.isArray(vs)||!Array.isArray(fs)||vs.length<3||vs.length>65536||!fs.length||fs.length>130050)throw Error('Malla vacía o inválida');
 const n=vs.length, positions=new Float32Array(n*3),normals=new Float64Array(n*3),indices=new Uint32Array(fs.length*3),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<n;i++){if(!Array.isArray(vs[i])||vs[i].length!==3)throw Error('Vértice inválido');for(let j=0;j<3;j++){const v=Math.fround(finite(vs[i][j],-100000,100000));positions[i*3+j]=v;min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);}}
 for(let i=0;i<fs.length;i++){const f=fs[i];if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3)throw Error('Cara inválida');const [a,b,c]=f.map(v=>int(v,0,n-1));indices.set([a,b,c],i*3);const u=[0,1,2].map(j=>positions[b*3+j]-positions[a*3+j]),v=[0,1,2].map(j=>positions[c*3+j]-positions[a*3+j]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(Math.hypot(...cross)<1e-15)throw Error('Cara degenerada');for(const p of f)for(let j=0;j<3;j++)normals[p*3+j]+=cross[j];}
 const pBytes=n*12,iBytes=indices.byteLength,bin=new Uint8Array(pBytes*2+iBytes),bv=new DataView(bin.buffer);for(let i=0;i<n;i++){const l=Math.hypot(...normals.subarray(i*3,i*3+3));for(let j=0;j<3;j++){bv.setFloat32((i*3+j)*4,positions[i*3+j],true);bv.setFloat32(pBytes+(i*3+j)*4,l?normals[i*3+j]/l:(j===2?1:0),true);}}for(let i=0;i<indices.length;i++)bv.setUint32(pBytes*2+i*4,indices[i],true);
 const doc={asset:{version:'2.0',generator:'VortexLink VR Archive'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1},indices:2,mode:4}]}],buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:pBytes,target:34962},{buffer:0,byteOffset:pBytes,byteLength:pBytes,target:34962},{buffer:0,byteOffset:pBytes*2,byteLength:iBytes,target:34963}],accessors:[{bufferView:0,componentType:5126,count:n,type:'VEC3',min,max},{bufferView:1,componentType:5126,count:n,type:'VEC3'},{bufferView:2,componentType:5125,count:indices.length,type:'SCALAR'}]};
 const json=new TextEncoder().encode(JSON.stringify(doc)),jp=(json.length+3)&~3,out=new Uint8Array(12+8+jp+8+bin.length),dv=new DataView(out.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,out.length,true);dv.setUint32(12,jp,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jp);out.set(json,20);dv.setUint32(20+jp,bin.length,true);dv.setUint32(24+jp,0x004e4942,true);out.set(bin,28+jp);return out;
}
