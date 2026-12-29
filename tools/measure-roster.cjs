// Build portraits and baseline trials with the shipped renderers and solvers.
// CHROMIUM=/path/to/chromium node tools/measure-roster.cjs
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const base=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'eraser-book-'));
const file=name=>path.join(base,'guide',name);
const sheet=({dim})=>{
 let tile=224,columns=14,output=document.createElement('canvas');
 output.width=columns*tile;output.height=13*tile;
 const ctx=output.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';
 function paste(c,id) {
 if(Roster.list[id].sushi)return; // Menu portraits are rendered from the recipes.
 const x=id%columns*tile,y=Math.floor(id/columns)*tile;
 const p=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
 let x0=c.width,y0=c.height,x1=0,y1=0;
 for(let i=3;i<p.length;i+=4)if(p[i]>16){
 let x=(i>>2)%c.width,y=Math.floor((i>>2)/c.width);
 x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
 }
 if(x1<=x0||y1<=y0)throw Error('Missing artwork '+id);
 const w=x1-x0+1,h=y1-y0+1,s=(tile-14)/Math.max(w,h);
 ctx.drawImage(c,x0,y0,w,h,x+(tile-w*s)/2,y+(tile-h*s)/2,w*s,h*s);
 }
 window.sheet={paste,save:()=>output.toDataURL('image/webp',.89).split(',')[1]};
 let seed=42;
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
};
function two(){
 const icon=document.createElement('canvas');icon.width=icon.height=450;const c=icon.getContext('2d',{willReadFrequently:true});
 const eraser=Art.eraser(0);
 function trial(id,withTarget){
 const config=Physics.defaults();config.sides[0][0]=id;
 const m=Physics.create(config);m.stage={...m.stage,w:40000,h:40000};
 const [a,b]=m.pieces;Object.assign(a,{x:12000,y:12000,a:0});Object.assign(b,{x:12000+324,y:withTarget?12000:23000,a:0});
 if(!Physics.launch(m,{i:0,key:'normal',power:.6,angle:0}))throw Error('launch '+id);
 while(Physics.tick(m)){}
 if(a.out||b.out)throw Error('range '+id);
 return +(((withTarget?b.x-12324:a.x-12000)/162).toFixed(2))
 }
 return Roster.list.map(p=>{
 const id=p.id;c.clearRect(0,0,450,450);c.save();c.translate(225,225);c.scale(2.08,2.08);c.rotate(-.18);
 if(p.model){c.translate(p.cx,p.cy);Supplies.draw(c,p)}
 else if(Curd.level(id)){TofuArt.draw(c,Curd.init({...p}),-.18)}
 else if(['slime','pudding','strand','egg','konjac'].includes(Soft.kind(id))){GelArt.draw(c,Soft.init({...p,inertia:1}),-.18)}
 else if(id)Extras.food(c,id,0,0,187,187);
 else c.drawImage(eraser,-84,-48,168,96);
 c.restore();sheet.paste(icon,id);
 return [Soft.kind(id),Curd.level(id)?.[0]||0,trial(id,false),trial(id,true)];
 })
}
function three(){
 const renderer2=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer2.setSize(420,420,false);
 const studioScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.01,40);
 studioScene.add(new T.HemisphereLight(0xfffbf5,0xd4d6f1,1.9));
 const lamp=new T.DirectionalLight('#fff3e3',2.12);lamp.position.set(-4,8,1);studioScene.add(lamp);
 const art=document.createElement('canvas');art.width=art.height=420;
 const g=art.getContext('2d',{willReadFrequently:true});
 function portrait(o){
 const mesh=o.skin.clone();studioScene.add(mesh);
 ortho.position.set(-3,5.5,8);ortho.lookAt(0,0,0);ortho.updateMatrixWorld(true);
 mesh.updateMatrixWorld(true);
 const bounds=new T.Box3();mesh.traverse(child=>{
 if(!child.geometry||!child.visible)return;
 const m=new T.Matrix4().multiplyMatrices(ortho.matrixWorldInverse,child.matrixWorld);
 const p=child.geometry.attributes.position;
 for(let i=0;i<p.count;i++)bounds.expandByPoint(V().fromBufferAttribute(p,i).applyMatrix4(m));
 });
 const s=bounds.getSize(V()),d=Math.max(s.x,s.y)*.56,c=bounds.getCenter(V());
 ortho.left=c.x-d;ortho.right=c.x+d;ortho.top=c.y+d;ortho.bottom=c.y-d;ortho.updateProjectionMatrix();
 renderer2.render(studioScene,ortho);g.clearRect(0,0,420,420);g.drawImage(renderer2.domElement,0,0);
 sheet.paste(art,o.p.id);studioScene.remove(mesh)
 }
 // Extend only the edges: launch speed, object dimensions, surface, strength and timestep stay unchanged.
 cfg.map=0;cfg.scale=1;cfg.n=1;cfg.ai=0;
 function trial(p,withTarget){
 world.free();queue.free();world=new R.World(V(0,-31,0));world.timestep=dt;world.maxCcdSubsteps=4;world.numSolverIterations=7;queue=new R.EventQueue(true);
 W=D=200;desk=Arenas[0];pieces=[];byBody=new Map();zones=[];trail=[];fx=[];sparks=[];holes=[];
 const f=world.createRigidBody(R.RigidBodyDesc.fixed());
 world.createCollider(R.ColliderDesc.cuboid(W/2,.28,D/2).setTranslation(0,-.28,0).setFriction(.55).setRestitution(.017).setRestitutionCombineRule(R.CoefficientCombineRule.Min),f);
 const len=Roster.list[0].hx*2*U;
 const a=spawn({p,x:0,z:0,side:0,num:0}),b=spawn({p:Roster.list[0],x:len*2,z:withTarget?0:48,side:1,num:0});
 if(!withTarget&&!p.sushi)portrait(a);
 chosen=a;phase='aim';active=0;turn=1;skill='';hands=Damage.hands();
 shoot(a,V(1,0,0),.6);
 let ticks=0;while(phase==='moving'&&ticks++<1000)step();
 if(a.out||b.out||phase==='moving')throw Error('range '+p.id);
 const value=(withTarget?pos(b).x-2*len:pos(a).x)/len;
 for(const o of pieces)if(!o.out){dispose(o.root);dispose(o.shadow)}
 for(const q of trail)dispose(q.mesh);
 return [+value.toFixed(2),a.sphere?'sphere':a.tofu?'tofu':a.gel?'gel':p.soft>=.09?'yield':'rigid']
 }
 return Roster.list.map(p=>{
 if(p.id%20===0)console.log('model',p.id);
 const [distance,type]=trial(p,false),[push]=trial(p,true);return [type,distance,push]
 })
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const data=[];
 for(const dim of [2,3]){
 if(dim===2&&process.argv.includes('--only-3d')){
   const old=require('node:vm').runInNewContext(fs.readFileSync(file('trials.js'),'utf8')+';EraserTrials');
   data.push(old.map(row=>row.slice(0,4)));
   continue;
 }
 const p=await b.newPage({offline:true,viewport:{width:1080,height:740}});
 const output=path.join(tmp,dim+'.html');
 fs.writeFileSync(output,execFileSync(process.execPath,[path.join(base,'tools',dim===2?'bundle.js':'bundle-3d.js')],{maxBuffer:25000000}));
 p.on('pageerror',e=>console.error(e.message));
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame;window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf.call(window,cb)});
 await p.goto(pathToFileURL(output).href);
 if(dim===2)await p.waitForFunction(()=>document.getElementById('atlas').naturalWidth>0,null,{polling:50});
 if(dim===3)await p.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:50});
 await p.evaluate(sheet,{dim});const results=await p.evaluate(dim===2?two:three);
 const png=await p.evaluate(()=>window.sheet.save());
 fs.writeFileSync(file('portraits'+dim+'.webp'),Buffer.from(png,'base64'));
 data.push(results);console.log(dim,results.length,results[0],results[11],results[116],results[178]);
 await p.close()
 }
 fs.writeFileSync(file('trials.js'),'// Generated by tools/measure-roster.cjs. Index = Roster ID.\nconst EraserTrials = '+JSON.stringify(data[0].map((a,i)=>[...a,...data[1][i]]))+';\n')
 }finally{await b.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
