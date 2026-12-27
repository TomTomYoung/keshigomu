// Use the same metre-based glTF export for the guide and the distribution kit.
const PlayerGLB=(()=>{
const T=THREE;
function assert(ok,msg='Invalid mesh'){if(!ok)throw Error(msg);}
function extract(model){
 const parts=[];
 model.updateMatrixWorld(true);
 model.traverse(m=>{
   if(!m.isMesh)return;
   const g=m.geometry.clone().applyMatrix4(m.matrixWorld);
   const material=m.material,colors=g.attributes.color?.array;
   const positions=g.attributes.position.array.map(x=>x*20),normal=g.attributes.normal.array;
   const indices=g.index?g.index.array:Array.from({length:positions.length/3},(_,i)=>i);
   const ix=[];
   for(let i=0;i<indices.length;i+=3){
     const [a,b,c]=[indices[i],indices[i+1],indices[i+2]];
     const v=j=>new T.Vector3().fromArray(positions,3*j),A=v(a);
     if(v(b).sub(A).cross(v(c).sub(A)).lengthSq()>1e-13)ix.push(a,b,c);
   }
   for(let i=0;i<normal.length;i+=3){
     const l=Math.hypot(normal[i],normal[i+1],normal[i+2]);
     if(l<1e-6){normal[i]=0;normal[i+1]=1;normal[i+2]=0;}
   }
   assert(positions.every(Number.isFinite)&&normal.every(Number.isFinite)&&ix.length>0,m.name);
   parts.push({name:m.name,positions,normal,colors,ix,material,hex:'#'+material.color.getHexString()});
 });
 return parts;
}
function glb(p,parts){
 const buffers=[],g={asset:{version:'2.0',generator:'AltSpice / Keshigomu'},scene:0,scenes:[{name:p.name,nodes:[0]}],
  nodes:[{name:p.name,children:[]}],bufferViews:[],accessors:[],meshes:[],materials:[],buffers:[]};
 let size=0;
 function write(buf){let b=new Uint8Array(buf.buffer,buf.byteOffset,buf.byteLength);buffers.push(b);size+=b.length;const fill=(4-b.length%4)%4;if(fill){buffers.push(new Uint8Array(fill));size+=fill;}}
 function accessor(a,type,dim,bounds=false){
  const bufferView=g.bufferViews.push({buffer:0,byteOffset:size,byteLength:a.byteLength,target:dim===1?34963:34962})-1;
  const z={bufferView,componentType:dim===1?5123:5126,count:a.length/dim,type};
  if(bounds){
    z.min=[Infinity,Infinity,Infinity];z.max=[-Infinity,-Infinity,-Infinity];
    a.forEach((x,i)=>{z.min[i%3]=Math.min(z.min[i%3],x);z.max[i%3]=Math.max(z.max[i%3],x);});
  }
  write(a);return g.accessors.push(z)-1;
 }
 for(const part of parts){
  const {positions,normal,colors,ix,material:m,name}=part;
  assert(positions.length<65535*3);
  const attributes={POSITION:accessor(positions.map(x=>x*.001),'VEC3',3,true),NORMAL:accessor(normal,'VEC3',3)};
  if(colors)attributes.COLOR_0=accessor(colors,'VEC3',3);
  const material=g.materials.push({name:part.hex,pbrMetallicRoughness:{baseColorFactor:[...m.color.toArray(),m.opacity],
    metallicFactor:m.metalness,roughnessFactor:m.roughness},alphaMode:m.transparent?'BLEND':'OPAQUE',doubleSided:m.side===T.DoubleSide})-1;
  const mesh=g.meshes.push({name,primitives:[{attributes,material,indices:accessor(Uint16Array.from(ix),'SCALAR',1)}]})-1;
  g.nodes[0].children.push(g.nodes.push({name,mesh})-1);
 }
 g.buffers.push({byteLength:size});
 const json=new TextEncoder().encode(JSON.stringify(g)), pad=(4-json.length%4)%4;
 const len=28+json.length+pad+size;
 const u32=(...x)=>new Uint8Array(new Uint32Array(x).buffer);
 const data=new Uint8Array(len);let offset=0;
 for(const chunk of [u32(0x46546c67,2,len,json.length+pad,0x4e4f534a),json,new Uint8Array(pad).fill(32),u32(size,0x004e4942),...buffers]){data.set(chunk,offset);offset+=chunk.length;}
 assert(offset===len);return data;
}
return {extract,glb};
})();
