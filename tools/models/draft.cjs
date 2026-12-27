// Draw native AltSpice construction geometry first, then read its solved measurements.
const fs=require('node:fs'),path=require('node:path');
const home=path.resolve(__dirname,'../..');
const dir=process.env.ALTSPICE_DIR || path.resolve(home,'../alt');
const C=require(path.join(dir,'cad-geometry.js'));
require(path.join(dir,'cad-io.js'));
const players=require('../../roster').list;
const num=i=>'K'+String(i+1).padStart(3,'0');
const mm=x=>+x.toFixed(4);
const profiles={
 barrel:[[0,.9],[.025,.97],[.09,1],[.92,1],[.98,.97],[1,.91]],
 dome:[[0,.72],[.035,.9],[.12,.987],[.25,1],[.46,.953],[.68,.813],[.84,.602],[.94,.383],[.99,.161],[1,0]],
 sphere:Array.from({length:21},(_,i)=>[(1-Math.cos(Math.PI*i/20))/2,Math.sin(Math.PI*i/20)]),
 fruit:[[0,.43],[.035,.62],[.12,.79],[.32,.947],[.53,1],[.7,.957],[.87,.805],[.965,.552],[1,.28],[.944,0]],
 custard:[[0,.92],[.028,.98],[.095,1],[.82,.825],[.94,.793],[.986,.745],[1,.64]],
 bag:[[0,.67],[.06,.89],[.225,1],[.46,.925],[.66,.674],[.706,.372],[.81,.538],[.987,.68],[1,.43]],
 egg:[[0,.61],[.017,.735],[.08,.833],[.21,.953],[.38,1],[.55,.973],[.73,.85],[.87,.623],[.96,.352],[1,0]],
 cap:[[0,.3],[.14,.413],[.24,.762],[.31,.966],[.4,1],[.59,.948],[.79,.736],[.93,.437],[1,0]],
 veggie:[[0,.68],[.13,.87],[.49,1],[.79,.93],[.94,.77],[1,.55]],
 rib:[[0,.95],[.035,.999],[.07,.969],[.137,1],[.82,1],[.88,.967],[.94,1],[1,.913]],
 cloud:[[0,.727],[.04,.866],[.24,.96],[.51,1],[.76,.887],[.92,.745],[.987,.47],[1,.124]]
};
function dims(p){
  const id=p.id,inSet=(...a)=>a.includes(id);
  let width=mm(p.hx*.56),depth=mm(p.hy*.56),h=p.r?15.4:13.4,section='barrel';
  const sizes={
    1:[31,27,12],2:[34,22,12],3:[32,24,19],4:[26,22,16],5:[29,28,17],6:[28,28,19],7:[42,17,17],9:[28,28,10],10:[45,14,14],
    15:[31,30,18],16:[30,29,19],17:[34,27,21],18:[37,26,8],19:[29,26,21],20:[37,26,10],
    26:[28,27,16],27:[29,27,16],28:[29,27,17],29:[28,27,14],30:[29,24,15],31:[30,25,17],32:[29,25,17],33:[31,26,14],34:[30,30,15],
    35:[30,30,22],36:[31,24,12],37:[40,18,18],38:[32,17,21],39:[42,19,10],40:[28,28,17],41:[34,25,11],42:[29,26,23],43:[28,28,21],
    44:[39,15,14],45:[29,26,29],46:[45,17,18],47:[38,24,21],48:[28,28,24],49:[31,24,13],50:[39,19,14],51:[36,21,12],52:[32,27,15],53:[37,24,11],
    54:[32,25,14],55:[32,25,17],56:[26,24,20],57:[37,18,12],58:[29,29,21],59:[26,21,16],60:[35,22,13],61:[29,29,15],62:[34,24,14],63:[29,29,19],64:[31,24,14],65:[28,28,17],66:[29,29,19],67:[31,29,16],68:[27,27,19],69:[45,14,15],70:[30,30,22],71:[29,29,21],72:[35,22,14],73:[32,25,17],74:[29,29,14],75:[44,15,15],76:[29,29,24],
    77:[31,31,15],78:[30,26,14],79:[33,26,14],80:[33,27,17],81:[38,22,13],82:[30,30,23],83:[33,25,16],90:[25,25,23],
    91:[39,21,15],92:[37,21,13],93:[39,21,17],94:[39,21,18],95:[31,24,17],96:[27,24,20],97:[29,24,13],98:[32,26,21],99:[34,28,22],100:[32,26,23],101:[29,29,23],
    102:[28,27,25],103:[40,21,19],104:[43,17,16],105:[34,24,19],106:[32,23,18],107:[39,20,15],108:[34,24,20],109:[39,21,18],110:[28,28,15],111:[31,30,10],
    112:[33,23,17],113:[34,24,12],114:[34,24,23],115:[34,23,16],116:[30,30,20],117:[27,26,24],118:[36,24,18],119:[29,29,14],120:[30,30,14],121:[31,26,18],
    122:[29,29,25],123:[31,31,33],124:[33,32,30],125:[30,30,24],126:[30,30,26],127:[30,29,28],128:[30,30,32],129:[32,32,28],130:[29,29,33],131:[32,32,20],132:[31,31,21],133:[28,28,26],146:[30,30,35],147:[38,26,23],
    163:[30.8,30.8,14],164:[27.44,27.44,16],165:[32.48,24.08,13],166:[29.12,29.12,12],175:[25.2,25.2,7],176:[39.2,15.68,15.68],177:[35.84,14,14]
  };
  if(p.group===11)h=11.8;
  if(p.group===13)h=9.3;
  if(p.model==='cap')h=12.2;
  if(id===8 || id>=11&&id<=16||id>=21&&id<=25)h=19.6;
  if(id>=84&&id<=89)h=23;
  if(sizes[id])[width,depth,h]=sizes[id];
  if(inSet(3,5,19,34,39,43,61,63,65,66,67,70,71,76,82,101,110,111,116,131,132))section='dome';
  if(inSet(4,42,48,68,102,122,133,146))section='egg';
  if(id===5)section='cap';
  if(id===45)section='bag';
  if(id>=84&&id<=89||id===58)section='custard';
  if(inSet(123,124,125,126,127,128,129,130))section='fruit';
  if(inSet(15,16,73,90))section='cloud';
  if(inSet(6,35,74,103,104,107,108))section='veggie';
  if(inSet(7,37,75,173,174,175))section='rib';
  if((id>=134&&id<=145)||id===162){section='sphere';h=width;}
  return [width,h,depth,section];
}
function base(p,solved=null){
 const [w,h,d,k]=solved||dims(p),doc=C.empty();
 Object.assign(doc,{paper:'A3',scale:.5,grid:1});
 doc.layers=[C.baseLayer('投影外形','#13344d'),C.baseLayer('基準寸法','#00796d'),C.baseLayer('軸線','#7a9aa5','center'),
 C.baseLayer('設計断面','#c0552c'),C.baseLayer('部品境界','#467287'),C.baseLayer('図枠・注記','#183c53'),
 C.baseLayer('等角図','#183c53'),C.baseLayer('陰影','#183c53')];
 const add=(k,p,layer=0,opts={})=>C.insert(doc,{k,p,layer,...opts});
 const dim=(a,b,c,axis,tag)=>add('dim',[a,b,c],1,{axis,tag,width:.19});
 dim([48-w/2,100+h/2],[48+w/2,100+h/2],[48,128],'x','W');
 dim([48-w/2,100+h/2],[48-w/2,100-h/2],[13,100],'y','H');
 dim([48-w/2,40+d/2],[48-w/2,40-d/2],[13,40],'y','D');
 // Half-section in real drawing coordinates. Horizontal coordinate is the radius.
 doc.layers[3].visible=false;
 doc.layers[3].name='回転体の基準線（編集用）';
 const pts=(solved?k:profiles[k]).map(([s,r])=>[mm(167+16*r),mm(61-28*s)]);
 add('poly',pts,3,{tag:'section',width:.48});


 C.solve(doc);C.valid(doc);
 return doc;
}
function read(doc){
 C.valid(doc);C.solve(doc);
 const get=k=>doc.items.find(e=>e.tag===k);
 const [w,h,d]=['W','H','D'].map(k=>mm(C.dist(...get(k).p)));
 if(Math.min(w,h,d)<=0)throw Error('zero dimension');
 const profile=C.sample(get('section')).map(([x,y])=>[mm((61-y)/28),mm((x-167)/16)]);
 return [w,h,d,profile];
}
const make=docs=>{
 const parts=docs.map(read);
 const content='// Generated from AltSpice-CAD-1 by tools/models/draft.cjs. Millimetres, then section [height, radius].\nconst Sections='+JSON.stringify(parts)+';\n';
 fs.writeFileSync(path.join(home,'3d/sections.js'),content);
};
if(require.main===module)make(players.map(p=>process.argv[2]?JSON.parse(fs.readFileSync(path.join(process.argv[2],num(p.id)+'.json'))):base(p)));
module.exports={C,base,read,players,num,mm,home};
