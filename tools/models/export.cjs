// Export the exact game geometry. GLB uses metres, AltSpice uses mm. No raster sprites.
const fs=require('node:fs'),path=require('node:path');
const {C,base,read,players,num,mm,home}=require('./draft.cjs');
const {T,Sections,PlayerSolids}=require('./load.cjs');
const out=path.resolve(process.argv[2]||'Keshigomu-Models');
for(const dir of ['GLB','CAD','SVG'])fs.mkdirSync(path.join(out,dir),{recursive:true});
function save(sub,n,ext,data){fs.writeFileSync(path.join(out,sub,n+'.'+ext),data);}
const assert=require('node:assert/strict');
const {PlayerGLB:{extract,glb}}=require('./load.cjs');
// Hidden-line removal by an orthographic depth pass. Paths are traced along visible
// part boundaries and simplified with a geometric tolerance in sheet coordinates.
function project(parts,view){
 const unit=12,N=800,mid=N/2;
 const zbuf=new Float32Array(N*N).fill(-1e6),tags=new Int32Array(N*N);
 for(let k=0;k<parts.length;k++){
  const {positions:pos,ix}=parts[k],vertices=[];
  for(let j=0;j<pos.length;j+=3){
   const x=pos[j],y=pos[j+1],z=pos[j+2];
   const [a,b,c]=view===0?[x,z,y]:view===1?[x,-y,z]:view===2?[-z,-y,x]:
     [(x-z)/Math.SQRT2,(x+z-2*y)/Math.sqrt(6),(x+y+z)/Math.sqrt(3)];
   vertices.push([mid+a*unit,mid+b*unit,c]);
  }
  for(let j=0;j<ix.length;j+=3){
    const [a,b,c]=vertices[ix[j]], [d,e,f]=vertices[ix[j+1]], [g,h,l]=vertices[ix[j+2]];
    const dx=d-a,dy=e-b,ex=g-a,ey=h-b,det=dx*ey-dy*ex;
    if(Math.abs(det)<1e-7)continue;
    const x0=Math.floor(Math.min(a,d,g)),y0=Math.floor(Math.min(b,e,h)),x1=Math.ceil(Math.max(a,d,g)),y1=Math.ceil(Math.max(b,e,h));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((x-a)*ey-(y-b)*ex)/det,v=((y-b)*dx-(x-a)*dy)/det;
      if(u<0||v<0||u+v>1)continue;
      const i=x+N*y,z=c+(f-c)*u+(l-c)*v;
      if(z>zbuf[i]){zbuf[i]=z;tags[i]=k+1;}
    }
  }
 }
 const edges=new Map();
 function add(tag,a,b){
   if(!tag)return;
   if(!edges.has(tag))edges.set(tag,new Map());
   const M=edges.get(tag);if(!M.has(a))M.set(a,[]);M.get(a).push(b);
 }
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
   const k=x+N*y,t=tags[k];
   if(t!==tags[k-1]){add(t,k+N,k);add(tags[k-1],k,k+N);}
   if(t!==tags[k-N]){add(t,k,k+1);add(tags[k-N],k+1,k);}
 }
 const contours=[];
 for(const [tag,adj] of edges){
   while(adj.size){
     const start=adj.keys().next().value,line=[];
     let v=start;
     do{
       line.push([(v%N-mid-.5)/unit,(Math.floor(v/N)-mid-.5)/unit]);
       const q=adj.get(v);if(!q)break;
       const last=v;v=q.pop();if(!q.length)adj.delete(last);
     }while(v!==start);
     if(line.length<9)continue;
     const S=line.reduce((n,[x,y],i)=>{const [u,v]=line[(i+1)%line.length];return n+x*v-u*y;},0)/2;
     if(Math.abs(S)<.034)continue;
     const pts=simplify([...line,line[0]],.092).slice(0,-1);
     if(pts.length>=3)contours.push({pts,S,tag,hex:parts[tag-1].hex});
   }
 }
 contours.sort((a,b)=>Math.abs(b.S)-Math.abs(a.S));
 return contours;
}
function simplify(a,tol){
 if(a.length<=2)return a;
 const [x,y]=a[0],[d,e]=a.at(-1),dx=d-x,dy=e-y;
 let dist=tol,idx=0;
 for(let i=1;i<a.length-1;i++){
   const u=a[i][0]-x,v=a[i][1]-y;
   const l=dx||dy?Math.abs(dy*u-dx*v)/Math.hypot(dx,dy):Math.hypot(u,v);
   if(l>dist){dist=l;idx=i;}
 }
 if(!idx)return [a[0],a.at(-1)];
 return [...simplify(a.slice(0,idx+1),tol).slice(0,-1),...simplify(a.slice(idx),tol)];
}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
global.document={createElementNS(ns,k){
  const attrs={},children=[];
  if(k==='svg')attrs.xmlns=ns;
  return {setAttribute:(s,v)=>attrs[s]=v,append:(...a)=>children.push(...a),toString(){
    return '<'+k+Object.entries(attrs).map(([n,v])=>' '+n+'="'+esc(v)+'"').join('')+'>'+esc(this.textContent||'')+children.join('')+'</'+k+'>';
  }};
}};
function sheet(doc,p,parts){
 const [w,h,d]=read(doc),number=num(p.id);
 const add=(k,pts,layer=5,opt={})=>C.insert(doc,{k,p:pts,layer,...opt});
 const txt=(x,y,text,size=2.12,weight=500,color='#123651',anchor='start')=>add('text',[[x,y]],5,{text,size,weight,color,anchor});
 const line=(a,b,x,y,width=.166,color='#7393a1')=>add('line',[[a,b],[x,y]],5,{width,color});
 const rect=(x,y,w,h,col)=>add('box',[[x,y],[x+w,y+h]],5,{width:.19,fill:col||'none'});
 const teal='#007468';
 rect(3,3,204,142.5);
 line(3,14,207,14,.34);line(3,134,207,134,.32);line(151,14,151,134,.32);line(3,71,151,71);
 line(87,14,87,134);line(151,71,207,71);line(151,111,207,111);
 txt(7,10.6,number,4.7,800,teal);txt(29,10.8,p.name,4.66,800);txt(203,10,'消しゴム落とし　/　選手立体図',3.24,700,'#183c53','end');
 for(const [view,[x,y,title]] of [[48,40,'平面図'],[48,100,'正面図'],[120,100,'右側面図'],[120,42,'等角図']].entries()){
   txt(view===0||view===1?6.5:90,view===0||view===3?19.4:76.7,title,2.43,700,teal);
   if(view!==3){
     const X=(view===2?d:w)*.5+3,Y=(view===0?d:h)*.5+3;
     add('line',[[x-X,y],[x+X,y]],2,{width:.15});add('line',[[x,y-Y],[x,y+Y]],2,{width:.15});
   }
   const lines=project(parts,view);
   assert(lines.length,number);
   for(const {pts,S,hex} of lines){
     const iso=view===3,large=S>10;
     add('poly',pts.map(([a,b])=>[mm(a+x),mm(b+y)]),iso?6:large?0:4,
       {closed:true,width:iso?.18:large?.35:.197,fill:iso?(S>0?hex:'none'):'none'});
   }
 }
 txt(155,20,'中央断面　A–A',2.68,750,teal);
 txt(155,25,'幅の中央を通る切断面　右から見る',2.02);
 doc.layers[7].name='中央断面';
 doc.layers[7].color='#a7451e';
 add('line',[[179,28],[179,68]],2,{width:.16});
 add('line',[[155,48],[203,48]],2,{width:.16});
 add('line',[[48,40-d/2-4],[48,40+d/2+4]],2,{width:.42,color:'#a7451e'});
 for(const sign of [-1,1])txt(46,41+sign*(d/2+4),'A',2.34,740,'#a7451e','end');
 // Cut every mesh at local X=0. Use the positive face in a coplanar interval.
 for(const {positions:v,ix} of parts){
   const edges=new Map(),key=P=>P.map(x=>x.toFixed(4)).join('/');
   const link=(x,y)=>{
     const id=key(x);
     if(!edges.has(id))edges.set(id,[]);
     edges.get(id).push(y);
   };
   for(let i=0;i<ix.length;i+=3){
     const q=[];
     for(let j=0;j<3;j++){
       const a=ix[i+j]*3,b=ix[i+(j+1)%3]*3;
       if((v[a]>0)===(v[b]>0))continue;
       const u=v[a]/(v[a]-v[b]);
       q.push([mm(179-(v[a+2]+u*(v[b+2]-v[a+2]))),mm(48-(v[a+1]+u*(v[b+1]-v[a+1])))]);
     }
     if(q.length===2&&key(q[0])!==key(q[1])){link(...q);link(q[1],q[0]);}
   }
   while(edges.size){
     const first=edges.keys().next().value;
     const poly=[first.split('/').map(Number)];
     let end=first;
     while(edges.has(end)){
       const to=edges.get(end).pop(),toKey=key(to);
       if(!edges.get(end).length)edges.delete(end);
       const from=edges.get(toKey);
       const i=from.findIndex(k=>key(k)===end);
       from.splice(i,1);if(!from.length)edges.delete(toKey);
       poly.push(to);end=toKey;if(end===first)break;
     }
     const line=simplify(poly,.032);
     if(line.length>1&&!(line.length===2&&C.dist(...line)<.03))add('poly',line,7,{width:.28});
   }
 }
 txt(155,77,'モデル外形　/　mm',2.64,750,teal);
 for(const [i,[a,v]] of [['幅　W',w],['高さ　H',h],['奥行　D',d]].entries()){
   const y=84+i*7.4;txt(156,y,a,2.44,550);txt(200,y,v.toFixed(2),2.85,750,'#123651','end');line(156,y+2,201,y+2,.11);
 }
 txt(156,107,'図中の数値はゲーム用の模型寸法',2.12);
 txt(155,117,'部品構成',2.6,800,teal);
 txt(155,123,'立体部品　'+parts.length+' 点',2.42);
 txt(155,129,'三角形　'+parts.reduce((n,m)=>n+m.ix.length/3,0).toLocaleString('en')+' 面',2.42);
 txt(7,141.2,'AltSpice   /   KESHIGOMU   3D',3.18,750);
 txt(75,141,'第三角法　　A3 横　　尺度 2 : 1　　単位 mm',2.61);
 txt(202,141,number+'   /   179',3,750,teal,'end');
 C.valid(doc);return doc;
}
const manifest=[];
for(const p of players){
 if(process.argv[3]&&!process.argv[3].split(',').includes(String(p.id)))continue;
 const n=num(p.id),doc=base(p,Sections[p.id]);
 const model=PlayerSolids.build(p);
 const parts=extract(model),size=new T.Box3().setFromObject(model,true).getSize(new T.Vector3()).multiplyScalar(20).toArray().map(mm);
 assert.deepEqual(Array.from(size),read(doc).slice(0,3));
 const gl=glb(p,parts);
 sheet(doc,p,parts);assert.equal(JSON.stringify(read(doc)),JSON.stringify(Sections[p.id]));
 const svg=String(C.sheetSVG(doc,doc.items));
 save('GLB',n,'glb',gl);save('CAD',n,'json',JSON.stringify(doc));save('SVG',n,'svg',svg);
 manifest.push({number:n,id:p.id,name:p.name,mm:size,parts:parts.length,facets:parts.reduce((n,a)=>n+a.ix.length/3,0)});
 if(p.id%10===0)console.log(n,p.name,parts.length,doc.items.length);
}
if(!process.argv[3])fs.writeFileSync(path.join(out,'index.json'),JSON.stringify(manifest,null,2));
