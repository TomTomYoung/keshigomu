(() => {
'use strict';
const $=id=>document.getElementById(id);
const fxSheet=$('effects'),field=$('field'), ctx=field.getContext('2d'), panel=$('panel');
const {DT,clamp}=Physics;
const colors=['#1076eb','#ed4036'], ink='#172d46';
const sprites=[Art.eraser(0),Art.eraser(1)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const lv=['やさしい','ふつう','つよい'];
let mode='cpu', level=1, sound=true, audio=null;
try {
  const prefs=JSON.parse(localStorage.getItem('eraser.v1'));
  if(prefs){
    if([0,1,2].includes(prefs.level)) level=prefs.level;
    if(prefs.sound===false) sound=false;
  }
} catch { /* Browser storage may be disabled. */ }
function save(){
  try {localStorage.setItem('eraser.v1',JSON.stringify({sound,level}));} catch {}
}
function wake(){
  if(!sound || !window.AudioContext) return;
  try {
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  } catch { audio=null; }
}
function effect(start,end,duration,volume=.1,rough=false){
  if(!sound || !audio) return;
  const t=audio.currentTime, gain=audio.createGain();
  const osc=audio.createOscillator();
  osc.type=rough?'triangle':'sine';
  osc.frequency.setValueAtTime(start,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  gain.gain.setValueAtTime(volume,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);osc.stop(t+duration);
}
function noise(seconds,peak,cutoff){
  if(!sound || !audio) return;
  const length=Math.ceil(audio.sampleRate*seconds);
  const buf=audio.createBuffer(1,length,audio.sampleRate), data=buf.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*peak*(1-i/length)**3;
  const source=audio.createBufferSource(), filter=audio.createBiquadFilter();
  filter.frequency.value=cutoff;source.buffer=buf;
  source.connect(filter).connect(audio.destination);source.start();
}
function name(i){return mode==='local'?['1P','2P'][i]:['あなた','CPU'][i];}
let config=Physics.defaults(),world,view,pair,score,round,turn,selected,phase,elapsed;
config.span=3;
if(location.hash==='#tofu')config.sides=[[11,116,2,0],[12,84,111,53]];
else if(location.hash==='#soft')config.sides=[[116,11,2,0],[84,12,111,53]];
else if(location.hash!=='#eraser'){
  config.arena=14;config.sides=[[159,116,11,176],[173,84,12,167]];
}
PlayerGuide.applyLink(config.sides);
const shotNames={rest:'指を休める',spin:'支点スピン',spot:'打点打ち'};
const actionName=key=>shotNames[key]||Skills[key]?.[0]||'引っぱり';
let aim,pointer,cpuPlan,skill,placing,placed,notice='';
const visuals=BattleFX.create(reduce);
let shake,freeze,fraction,lastHit,winner;
let time=0;
const selectedPiece=()=>pair[selected];
const pickKey=()=>skill?.key||'normal';
const fingers=new Map();
let hoverSpot=null,falling=[];
const deploy=()=>['ruler','tape','oil','carve'].includes(pickKey());
const who=i=>config.size===1?name(i):i?'赤チーム':'青チーム';
function resize(){
  cancelAim();
  const {width,height}=$('game').getBoundingClientRect();
  const top=$('camera').getBoundingClientRect().bottom;
  const bottom=document.querySelector('footer').getBoundingClientRect().top-($('condition').offsetHeight||37)-4;
  const tall=height>width*1.18;
  const dpr=Math.min(devicePixelRatio||1,2);
  const {w:ww,h:hh}=world.stage;
  const w=tall?hh:ww,h=tall?ww:hh;
  const margin=Math.min(width*.045,40);
  const s=Math.max(.01,Math.min((width-2*margin)/w,(bottom-top-8)/(h+25)));
  const x=(width-s*w)/2,y=top+(bottom-top-s*(h+20))/2;
  const reset=!view||view.stage!==world.stage;
  view={width,height,dpr,tall,s,x,y,w,h,fit:s,stage:world.stage,box:{x,y,w:s*w,h:s*h}};
  for(const el of [field,$('room')]){
    el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);
  }
  Art.background($('room'),view);Camera.layout(view,world.stage,reset);
  draw();
}
const point=(x,y)=>view.tall?{x:y,y:world.stage.w-x}:{x,y};
const angleOnScreen=a=>view.tall?a-Math.PI/2:a;
function fromEvent(e){
  const x=(e.clientX-view.x)/view.s,y=(e.clientY-view.y)/view.s;
  return view.tall?{x:world.stage.w-y,y:x}:{x,y};
}
function setIcon(button,icon,label){
  $(button).querySelector('use').setAttribute('href','#'+icon);
  $(button).title=label;$(button).setAttribute('aria-label',label);
}
function updateSound(){setIcon('audio',sound?'sound':'mute',sound?'効果音を切る':'効果音を入れる');}
function scores(justWon=null){
  const size=config.size;
  const counts=[0,1].map(i=>Physics.survivors(pair,i).length);
  $('blueName').textContent=size>1?'青 '+counts[0]:name(0);
  $('redName').textContent=size>1?'赤 '+counts[1]:name(1);
  $('goal').textContent=config.goal+'本先取';
  ['blueStars','redStars'].forEach((id,i)=>{
    $(id).innerHTML=Array.from({length:config.goal},(_,j)=>'<svg aria-hidden="true" class="'+(j<score[i]?'won':'')+
        (i===justWon&&score[i]===j+1?' pop':'')+'"><use href="#star"/></svg>').join('');
    $(id).setAttribute('aria-label',score[i]+'本');
  });
  $('score').setAttribute('aria-label',who(0)+' '+score[0]+'本、'+who(1)+' '+score[1]+'本。'+config.goal+'本先取');
  $('opponent').textContent=(mode==='cpu'?'CPU・'+lv[level]:'2人対戦')+'　'+size+'対'+size;
}
function controls(){
  const active=phase==='ready',key=pickKey();
  const any=config.allowed.some(k=>Physics.available(world,k));
  for(const b of $('methods').children){
    b.disabled=!active||!Physics.available(world,b.value);
    b.setAttribute('aria-pressed',String(b.value===key&&Physics.available(world,key)));
  }
  $('methods').setAttribute('aria-label',world.hands[turn].locked?'指を回復中':'打法');
  $('cancelSkill').hidden=!active||!skill||!!shotNames[key];
  $('toolbox').hidden=!config.allowed.length;
  $('skill').disabled=!active||!any||(key==='pen'&&skill.clicks>=3);
  $('skill').querySelector('span').textContent=active&&key==='pen'?
    skill.clicks<3?'ノック '+skill.clicks+'/3':'最大 3/3':active&&key==='ruler'?'定規を回す':any?'技・道具':'使用済み';
  $('skill').title=active&&key==='pen'&&skill.clicks<3?'ノック数を増やす':$('skill').textContent;
}
function showDamage(){
  const p=selectedPiece(),key=pickKey(),h=world.hands[turn];
  const next=phase==='ready'&&aim&&!aim.miss&&(aim.stroke?.power??aim.power)>=(key==='stick'?.18:.06)?
    Physics.forecast(world,{...skill,...aim,i:selected}):null;
  Condition.show(turn,h,Physics.broken(p),next,phase==='ready'&&!aim,key,p.out);
}
function hint(){
  showDamage();
  const showPower=phase==='ready'&&!!aim&&!deploy();
  field.className=phase!=='ready'?'busy':aim?'aiming':'';
  $('power').hidden=!showPower;$('hint').hidden=showPower;
  if(showPower){
    const power=Math.round(aim.power*100)+'%';
    let label=pickKey()==='stick'?'密着度':'パワー';
    if(aim.miss)label=aim.miss;
    else if(aim.hit||pickKey()==='spot'){
      const arm=Shape.lever(selectedPiece(),aim.spot,aim.angle);
      label=Math.abs(arm)<2?'直進':arm>0?'右回転 ↷':'左回転 ↶';
    }
    if(pickKey()==='spin')label=(aim.braced?'強化':'')+(aim.release===1?'右回転 ↷':'左回転 ↶');
    $('power').querySelector('span').textContent=label;
    $('power').querySelector('output').textContent=power;
    $('power').querySelector('i').style.width=power;
    return;
  }
  let text='';
  if(phase==='ready'){
    const p=selectedPiece(),key=pickKey();
    if(notice)text=notice;
    else if(!Physics.available(world,key))text=config.allowed.some(k=>Physics.available(world,k))?
      '指を休めるか、技・道具を選ぼう':'「指を休める」で交代';
    else if(key==='stick')text='長押しで密着、離して固定';
    else if(key==='spot')text='自分の駒を横切るように払う。緑の輪が打点';
    else if(key==='spin')text='黄の端を引いて離す。緑の支点を押さえると強化';
    else if(key==='oil')text='机をなぞって油を引く。火に触れると引火';
    else if(key==='carve')text='空き場所を押して削る。引くと穴が広がる';
    else if(deploy())text=Skills[key][0]+'を空き場所に置いて交代';
    else if(key==='pen')text='ノックで加速！ 引っぱって発射';
    else if(skill)text=actionName(key)+'！ 引っぱって発射';
    else if(p.model&&config.size===1)text=p.name+'　自分の駒に矢印を重ねて引く';
    else if(p.gel&&p.gel.ruptured)text=p.name+'　黄身が破れて滑りやすい！';
    else if(p.curd){
      const tag=(turn?'赤':'青')+(config.size>1?String(p.slot+1):'');
      text=tag+' '+p.name+'　引っぱって弾こう';
    }
    else if(config.size>1)text=(turn?'赤':'青')+String(p.slot+1)+' '+p.name+'　自軍の駒を選んで弾こう';
    else if(p.id!==0)text=(turn?'赤':'青')+'の'+p.name+'を引っぱって発射';
    else text=(mode==='local'?name(turn)+' の番！':'青い消しゴムを')+'<em>引っぱって</em>、はなそう！';
  }else if(phase==='thinking')text='CPU が狙っています…'+(skill?'　'+actionName(skill.key):'');
  else if(phase==='moving')text=who(turn)+(skill?'　'+actionName(skill.key):' のショット！');
  else if(winner==='draw')text='引き分け！ もう一本';
  else text=who(winner)+'が一本獲得！';
  if(phase==='moving'&&world.retirements.length){
    const {name,loss,tofu}=world.retirements.at(-1);
    text=name+'　破損 '+loss+'%でリタイア'+(tofu?'！ 白い跡で減速':'');
  }
  $('hint').querySelector('strong').innerHTML=text;
  $('hint').querySelector('svg').style.display=phase==='ready'&&!skill&&config.size===1?'':'none';
}
function setPhase(value){
  phase=value;elapsed=0;controls();hint();
}
function startTurn(){
  forget();turn=world.turn;aim=pointer=skill=placing=null;notice='';
  selected=pair.findIndex(p=>p.side===turn&&!p.out);
  if(mode==='cpu'&&turn===1){
    cpuPlan=Physics.choose(world,level);
    selected=cpuPlan.i;
    if(cpuPlan.key!=='normal')skill=cpuPlan;
    setPhase('thinking');
  }else setPhase('ready');
  if(view)Camera.turn();
}
function startRound(){
  $('callout').hidden=true;world=Physics.create(config,round);pair=world.pieces;
  falling=[];visuals.reset();fraction=freeze=shake=0;lastHit=-1;
  scores();startTurn();
}
function restart(){
  round=0;score=[0,0];view=null;startRound();resize();
}
function fire(){
  if(!aim||(aim.stroke?.power??aim.power)<(pickKey()==='stick'?.18:.06)){cancelAim();return;}
  if(aim.miss){const reason=aim.miss;cancelAim();notice=reason+'　自分の駒に線を重ねてください';hint();return;}
  const action={...skill,...aim,i:selected};
  if(!Physics.launch(world,action)){
    cancelAim();notice='ここには置けません。空き場所を選ぼう';hint();return;
  }
  visuals.fire(world,action);
  const quiet=deploy()||pickKey()==='stick'||pickKey()==='rest';
  if(!quiet)noise(.21,.12+aim.power*.24,2600);
  effect(quiet?160:385,90,.09,.12,true);
  placed=quiet;forget();aim=placing=null;fraction=0;setPhase('moving');
}
function cancelAim(){
  if(phase!=='ready')return;
  forget();aim=placing=null;notice='';hint();
}
function settle(){
  shake=0;winner=Physics.finish(world);scores();
  if(winner===null){startTurn();return;}
  if(winner!=='draw')score[winner]++;
  visuals.pointWon(winner);
  scores(winner);
  $('callout').innerHTML=winner==='draw'?'引き分け！':who(winner)+'の<span>一本！</span>';
  $('callout').hidden=false;
  effect(winner==='draw'?350:650,winner==='draw'?140:1250,.26,.09,true);
  setPhase('point');
}
function hit(contact,speed,p,q){
  const {food,broken}=contact;
  const strong=visuals.hit(contact,speed,p,q);
  if((time-lastHit<.06&&!broken)||(!strong&&!reduce.matches))return;
  lastHit=time;
  const intensity=Math.min(1,speed/1200);
  if(food){
    effect(183,46,.13,.27*intensity);noise(.19,.74*intensity,broken?1540:860);
    if(broken)effect(460,110,.23,.13,true);
  }else{
    effect(290,62,.16,.22*intensity,true);noise(.13,.7*intensity,4600);
  }
  if(reduce.matches) return;
  shake=intensity*4.8/view.s;
  freeze=.052*intensity+(broken?.015:0);
}
function fall(p){
  if(p.prop)falling.push(p);
  visuals.fall(p,world);
  p.fall=0;effect(410,53,.4,.13,true);
}
function update(dt){
  time+=dt;elapsed+=dt;visuals.advance(dt);
  if(phase==='ready'&&aim?.held!=null){
    aim.power=clamp((time-aim.held)/.78,.08,1);aim.left=aim.right=Math.max(.18,aim.power);hint();
  }
  if(phase==='ready'&&pointer&&pickKey()==='stick'){
    aim.power=clamp((time-pointer.start)/.85,0,1);hint();
  }
  if(phase==='thinking'){
    if(elapsed>.27){
      aim={...cpuPlan,power:cpuPlan.power*clamp((elapsed-.27)/.6,0,1)};
      if(deploy())placing=Physics.marker(world,cpuPlan.key,cpuPlan.x,cpuPlan.y,cpuPlan.angle);
    }
    if(elapsed>1.21)fire();
    return;
  }
  if(phase==='point'){
    if(elapsed>1.32){
      if(Math.max(...score)===config.goal){
        $('callout').hidden=true;setPhase('end');openPanel('result');
      }else{round++;startRound();}
    }
    return;
  }
  if(phase!=='moving')return;
  const fx=world.effect;
  if(fx&&world.ticks-fx.ticks<105){
    if(!world.retirements.length)$('hint').querySelector('strong').textContent=fx.name+'　'+Surface.label[fx.type];
  }else if(fx){world.effect=null;hint();}
  let rollingPiece=null,bestSpeed=0;
  for(const group of [pair,world.blocks])for(const p of group)if(!p.out){
    const speed=p.vx*p.vx+p.vy*p.vy;
    if(speed>bestSpeed){rollingPiece=p;bestSpeed=speed;}
  }
  Camera.follow(world.bolt||(rollingPiece&&(rollingPiece.vx||rollingPiece.vy)?rollingPiece:null),dt);
  shake=Math.max(0,shake-dt*40/view.s);
  if(freeze>0){freeze-=dt;return;}
  if(placed&&elapsed<.55)return;
  fraction+=dt;
  while(fraction>=DT){
    const lost=world.retirements.length;
    const rolling=Physics.tick(world,hit,fall);
    if(lost!==world.retirements.length){scores();hint();}
    fraction-=DT;
    visuals.step(world);
    for(const p of falling)p.fall+=DT;
    falling=falling.filter(p=>p.fall<.38);
    for(const p of pair)if(p.out)p.fall=(p.fall||0)+DT;
    if(!rolling&&!falling.length&&!pair.some(p=>p.out&&p.fall<.53)){settle();return;}
    if(freeze>0)break;
  }
}
function rounded(...args){Extras.rect(ctx,...args);}
function paintObject(b){
  const pos=point(b.x,b.y);
  const r=(b.hx+b.hy)*view.s,x=pos.x*view.s+view.x,y=pos.y*view.s+view.y;
  if(!b.extent&&(x+r<0||x-r>view.width||y+r<0||y-r>view.height))return;
  const a=angleOnScreen(b.a);
  if(b.out){
    const t=b.fall/.38;ctx.save();ctx.globalAlpha=1-t;ctx.translate(pos.x,pos.y);ctx.scale(1-t,1-t);
    Extras.fixture(ctx,{...b,x:0,y:0,a:a+t*2});ctx.restore();
  }else{
    Extras.fixture(ctx,{...b,...pos,a});
    if(!b.fixed&&(b.burn||b.hot||b.steam||b.oily||b.damp||b.damage||b.fieldLink))Desk.overlay(ctx,b,pos,a,reduce.matches?0:time,view);
  }
}
function massCross(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  c.beginPath();c.arc(0,0,7.7,0,2*Math.PI);c.fillStyle='#172d46';c.fill();
  c.strokeStyle='#ffdf45';c.lineWidth=2.7;
  c.beginPath();c.moveTo(-5.5,0);c.lineTo(5.5,0);c.moveTo(0,-5.5);c.lineTo(0,5.5);c.stroke();c.restore();
}
function targetDot(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  c.beginPath();c.arc(0,0,8,0,2*Math.PI);c.lineWidth=4.5;c.strokeStyle='white';c.stroke();
  c.lineWidth=2.4;c.strokeStyle='#c91d39';c.stroke();
  c.beginPath();c.arc(0,0,3.6,0,2*Math.PI);c.fillStyle='#e73545';c.fill();c.restore();
}
function sprite(c,p,a){
  if(p.id===0)c.drawImage(sprites[p.side],-95,-54,190,108);
  else if(p.model)Supplies.draw(c,p);
  else if(p.curd)TofuArt.draw(c,p,a);
  else if(p.gel||p.morsel)GelArt.draw(c,p,a);
  else Extras.food(c,p.id,0,0,2*p.hx+2,2*p.hy+2);
}
function renderPlayer(p,a){
  if(!p.scale){sprite(ctx,p,a);return;}
  ctx.save();ctx.scale(p.scale,p.scale);
  sprite(ctx,{...p,...Roster.list[p.id]},a);ctx.restore();
}
function handLayout(){
  const p=selectedPiece();
  const g=Hands.layout(p,view,point(p.x,p.y),angleOnScreen(p.a));
  // A strike operates on the actual silhouette, including at overview zoom.
  if(pickKey()==='spot')Object.assign(g,{cx:g.x,cy:g.y,scale:view.s});
  return g;
}
function handles(){
  if(phase!=='ready'||!shotNames[pickKey()]||panel.open||view.pan)return;
  const p=selectedPiece(),g=handLayout(),spin=pickKey()==='spin';
  const {cx,cy,x,y,a,scale,handles}=g;
  if(x<view.box.x-3||x>view.box.x+view.box.w+3||y<view.box.y-3||y>view.box.y+view.box.h+3)return;
  ctx.save();ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  ctx.lineJoin=ctx.lineCap='round';
  function line(x,y,u,v,w,col){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();
  }
  if(Math.hypot(cx-x,cy-y)>9){line(x,y,cx,cy,6,ink);line(x,y,cx,cy,2,'white');}
  if(spin&&!aim?.power){
    ctx.save();ctx.translate(cx,cy);ctx.rotate(a);ctx.scale(scale,scale);
    ctx.shadowBlur=9;ctx.shadowColor='#21334bb0';ctx.shadowOffsetY=4;
    renderPlayer(p,a);ctx.restore();
  }
  const center=aim?.power?{x,y}:{x:cx,y:cy};
  massCross(ctx,center.x,center.y,1.18);
  if(spin){
    for(const h of handles){
      const grip=[...fingers.values()].find(k=>k.i===h.i);
      const end=h.i<2;
      if(grip&&end)continue;
      const {x:u,y:v}=h;
      if(end)line(cx,cy,u,v,2.2,'#fff9c7a8');
      if(!end){ctx.save();ctx.setLineDash([3,4]);line(cx,cy,h.x,h.y,2,'#22664c');ctx.restore();}
      Extras.disk(ctx,u,v,end?20:16,grip?'#124d85':end?'#ffda44':'#aff5d8',ink,2.5);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=end?'900 21px sans-serif':'800 11px sans-serif';
      ctx.fillStyle=grip?'white':ink;ctx.fillText(end?(Math.abs(g.S)>.7?'↔':'↕'):'支点',u,v+1);
    }
  }else{
    const spot=pointer?null:aim?.spot||hoverSpot;
    if(spot){
      const dx=spot.x*g.C-spot.y*g.S,dy=spot.y*g.C+spot.x*g.S;
      targetDot(ctx,center.x+dx*(aim?.power?view.s:scale),center.y+dy*(aim?.power?view.s:scale),1.32);
    }
  }
  ctx.restore();
}
function forget(){
  const ids=[...fingers.keys()];
  if(pointer)ids.push(pointer.id);
  fingers.clear();pointer=null;hoverSpot=null;
  for(const id of ids)if(field.hasPointerCapture(id))field.releasePointerCapture(id);
}
function fingerDown(e){
  const g=handLayout(),x=e.clientX,y=e.clientY;
  let i=Hands.nearest(g,x,y);
  if(i===null&&Hands.spot(g,selectedPiece(),x,y,Shape))i=(x-g.cx)*g.C+(y-g.cy)*g.S>0?1:0;
  if(i===null)return false;
  if([...fingers.values()].some(h=>h.i===i))return true;
  fingers.set(e.pointerId,{i,x,y,ex:x,ey:y});field.setPointerCapture(e.pointerId);
  aim=Hands.pull(fingers,g,view);hint();return true;
}
function fingerMove(e,up=false){
  const f=fingers.get(e.pointerId);
  if(!f)return false;
  f.ex=e.clientX;f.ey=e.clientY;
  aim=Hands.pull(fingers,handLayout(),view,f.i);
  hint();
  if(up){
    if(f.i<2&&aim&&aim.power>=.06)fire();
    else if(f.i<2)cancelAim();
    else {fingers.delete(e.pointerId);aim=Hands.pull(fingers,handLayout(),view);hint();}
  }
  return true;
}
function piece(p,i){
  if(p.gel&&aim&&!aim.stroke&&i===selected&&!deploy()&&pickKey()!=='bolt'){
    p=Soft.copy(p);
    Soft.load(p,aim.angle,aim.power,aim.spot,pickKey()==='stick');
  }
  if(p.curd&&aim&&!aim.stroke&&i===selected&&!deploy()&&pickKey()!=='bolt'){
    p=Curd.copy(p);
    if(pickKey()==='stick')Curd.squeeze(p,aim.power,aim.spot);
    else Curd.pullBack(p,aim.angle,aim.power);
  }
  const pos=point(p.x,p.y),key=pickKey();
  if(p.ash||p.retired)return;
  const f=p.out?Math.min(1,p.fall/.5):0;
  if(f===1)return;
  const hole=world.stage.holes.some(h=>Physics.distance(h,p)<h.r);
  const v=hole?pos:point(p.x+p.vx*.115*f,p.y+p.vy*.115*f);
  const a=angleOnScreen(p.a);
  const lift=p.jump?Math.sin(Math.PI*p.jump/.31)*65:aim&&!aim.stroke&&selected===i&&!deploy()&&key!=='stick'?3+aim.power*4:0;
  ctx.save();ctx.translate(v.x,v.y+(hole?0:130*f*f)-lift);
  ctx.globalAlpha=1-f*f;ctx.rotate(a+f*(p.spin*.16+1));
  const scale=hole?1-f:1-.58*f;
  ctx.scale(scale,scale*(hole?1:Math.cos(f*Math.PI*1.4)));
  if(p.glue||(aim&&selected===i&&key==='stick')){
    const charge=p.glue?1:aim.power;
    ctx.save();ctx.globalAlpha=.4+.6*charge;
    const pad=5+charge*11;
    rounded(-p.hx-pad,-p.hy-pad,p.hx*2+pad*2,p.hy*2+pad*2,p.r?99:17,'#59ddbeac','#007958',5);
    ctx.restore();
  }
  const q=p.curd||p.gel?0:p.squash+(aim&&selected===i&&key==='stick'?aim.power*.17:0);
  ctx.scale(1+q*.45,1-q);
  if(!p.out){
    const k=view.s*view.dpr;
    ctx.shadowBlur=(lift*1.6+10)*k;ctx.shadowColor='#54240698';
    ctx.shadowOffsetX=(5+lift)*k;ctx.shadowOffsetY=(7+lift)*k;
  }
  renderPlayer(p,a);
  if(!p.out&&!p.chunk&&(phase==='ready'||phase==='thinking')){
    ctx.shadowColor='transparent';
    const k=Math.max(1,.92/view.s);
    if(p.cx||p.cy){ctx.rotate(-a);massCross(ctx,0,0,Math.min(k,3.6));ctx.rotate(a);}

  }
  ctx.restore();
  if(!p.chunk&&!p.out)Desk.overlay(ctx,p,{x:v.x,y:v.y-lift},a,reduce.matches?0:time,view);
  if(config.size>1&&!p.out&&!p.chunk){
    const k=clamp(.56/view.s,1,5.8);
    // Keep the number outside the silhouette, even on a zoomed-out desk.
    const reach=Math.abs(p.hx*Math.cos(a))+Math.abs(p.hy*Math.sin(a));
    const x=pos.x+(pos.x+reach+40*k>view.w?-1:1)*(reach+19*k);
    const y=pos.y-lift-p.hy*.6;
    const captain=config.win==='captain'&&p.slot===0;
    Extras.disk(ctx,x,y,16*k,colors[p.side],captain?'#ffd62e':'#fff',3*k);
    ctx.font='900 '+20*k+'px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=captain?'#fff338':'white';ctx.fillText(captain?'将':p.slot+1,x,y+1);
  }
}
function active(p){
  const {x,y}=point(p.x,p.y),a=angleOnScreen(p.a);
  const gap=(config.size>1?14:19)+(reduce.matches?0:Math.sin(time*3.9)*3);
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  ctx.globalAlpha=.14;
  const dim=[-p.hx-gap,-p.hy-gap,p.hx*2+gap*2,p.hy*2+gap*2+(p.id?0:8),p.r?120:23];
  if(!p.id){
    rounded(...dim,colors[p.side]);
    ctx.globalAlpha=.95;
    rounded(...dim,null,'#fffefa',7);
    ctx.setLineDash([13,8]);rounded(...dim,null,colors[p.side],4);
    ctx.setLineDash([]);
  }else{
    ctx.globalAlpha=1;ctx.lineJoin='round';ctx.lineCap='round';
    for(const dir of [-1,1]){
      const x=dir*(p.hx+gap+5);
      ctx.beginPath();ctx.moveTo(x+dir*10,-10);ctx.lineTo(x,0);ctx.lineTo(x+dir*10,10);
      ctx.strokeStyle='#fff';ctx.lineWidth=10;ctx.stroke();
      ctx.strokeStyle=colors[p.side];ctx.lineWidth=6;ctx.stroke();
    }
  }
  if(pickKey()==='spin'&&phase==='thinking'){
    const radius=Math.max(p.hx,p.hy)+26;
    ctx.setLineDash([]);ctx.rotate(-a);
    ctx.scale(1,skill.release);
    if(!reduce.matches)ctx.rotate(time*3.4);
    for(let i=0;i<2;i++){
      ctx.rotate(Math.PI);
      ctx.beginPath();ctx.arc(0,0,radius,-1.7,0);
      ctx.lineWidth=9;ctx.strokeStyle=ink;ctx.stroke();
      ctx.lineWidth=5;ctx.strokeStyle='#ffdf3b';ctx.stroke();
      ctx.beginPath();ctx.moveTo(radius-10,-3);ctx.lineTo(radius,14);
      ctx.lineTo(radius+10,-3);ctx.closePath();
      ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.stroke();
      ctx.fillStyle='#ffdf3b';ctx.fill();
    }
  }
  ctx.restore();
}
function tag(p,i){
  const a=angleOnScreen(p.a);
  const {x,y}=point(p.x,p.y), other=point(pair[1-i].x,pair[1-i].y);
  const h=Math.abs(p.hx*Math.sin(a))+Math.abs(p.hy*Math.cos(a));
  const active=i===turn;
  const k=Math.max(1,Math.min(6,.60/view.s))*(active?1:.89);
  const gap=active?34:15;
  let dir=-1;
  if(y-h-gap-49*k<0 || (Math.abs(x-other.x)<136 && other.y<y && y-other.y<h+155))dir=1;
  if(y+h+gap+49*k>view.h && y-h-gap-49*k>0)dir=-1;
  const offset=active&&!reduce.matches?Math.sin(time*4)*3:0;
  const label=p.id===11?'絹ごし':p.id===12?'木綿':p.id===84?'プリン':p.name;
  const percent=Damage.percent(Physics.broken(p));
  const state=(p.damp?' 濡れ':p.oily?' 油':'')+(p.toast?' 焦げ':'');
  const text=(p.curd||p.gel||p.model?name(i)+'・'+label:name(i))+(percent?' 破損'+percent+'%':'')+state;
  ctx.save();ctx.font='900 21px Arial,"Noto Sans CJK JP",sans-serif';
  const half=Math.min(148,ctx.measureText(text).width/2+15);
  ctx.restore();
  const tx=clamp(x,(half+3)*k,view.w-(half+3)*k);
  if(p.curd||p.gel||world.debris.length){
    const cost=direction=>{
      const cy=y+direction*(h+gap+24*k+(direction>0?9:0));
      let value=(cy<21*k||cy>view.h-21*k)?25:0;
      for(const q of [pair[1-i],...world.debris]){
        const at=point(q.x,q.y);
        if(Math.abs(at.x-tx)<half*k+q.hx&&Math.abs(at.y-cy)<24*k+q.hy)value+=q.chunk?1:10;
      }
      return value;
    };
    if(cost(-dir)<cost(dir))dir*=-1;
  }
  ctx.save();ctx.translate(tx,y+dir*(h+gap+24*k+offset+(dir>0?9:0)));
  ctx.scale(k,k);ctx.lineJoin='round';

  ctx.beginPath();
  const n=-dir, tip=clamp((x-tx)/k,-half+18,half-18);
  ctx.moveTo(tip-10,16*n);ctx.lineTo(tip,29*n);ctx.lineTo(tip+10,16*n);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=6;ctx.stroke();
  ctx.fillStyle=colors[i];ctx.fill();
  rounded(-half,-18,half*2,36,15,colors[i],'white',3);
  ctx.beginPath();ctx.moveTo(tip-10,15*n);ctx.lineTo(tip,28*n);ctx.lineTo(tip+10,15*n);ctx.fill();
  ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 22px Arial,"Noto Sans CJK JP",sans-serif';ctx.fillText(text,0,1,half*2-16);
  ctx.restore();
}
function guide(p) {
  const {x,y}=point(p.x,p.y);
  if(Damage.retired(Physics.forecast(world,{...skill,...aim,i:selected}).damage)){
    const k=1/view.s;
    const angle=angleOnScreen(p.a);
    const offset=Math.abs(p.hx*Math.sin(angle))+Math.abs(p.hy*Math.cos(angle))+32*k;
    const tx=clamp(x,68*k,view.w-68*k),ty=y<offset+18*k?y+offset:y-offset;
    ctx.save();ctx.translate(tx,ty);ctx.scale(k,k);
    rounded(-61,-15,122,30,10,'#b6292c','#fff4de',2);
    ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 15px sans-serif';ctx.fillText('打つと破壊',0,1);
    ctx.restore();return;
  }
  const a=angleOnScreen(aim.angle);
  if(pickKey()==='pen'){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);Extras.pen(ctx,skill.clicks);ctx.restore();
  }
  // Only the CPU and keyboard aim without physical pointer coordinates.
  if(pointer||fingers.size)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  const len=94+aim.power*139;
  const pale=aim.power<.06;
  ctx.lineJoin=ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,0);
  const vx=Math.cos(a), vy=Math.sin(a);
  if(world.blocks.length||world.stage.holes.length||world.pools.length||world.curds.length||world.debris.length||world.pieces.some(p=>p.model==='magnet')||config.span>1||world.marks.length||world.stage.zones.length||p.cx||p.cy||pickKey()==='spot'||pickKey()==='spin'||[2,7,8].includes(config.arena)){
    const stamp=[aim.angle,aim.power,selected,skill?.key,skill?.clicks,aim.spot?.x,aim.spot?.y,aim.release,aim.left,aim.right,aim.braced,aim.leverage].join('/');
    if(aim.pathKey!==stamp){
      aim.path=Physics.trace(world,{...skill,...aim,i:selected});aim.pathKey=stamp;
    }
    for(const pt of aim.path){
      const u=point(pt.x,pt.y),dx=u.x-x,dy=u.y-y;
      ctx.lineTo(dx*vx+dy*vy,dy*vx-dx*vy);
    }
  }else{
    let limit=0;
    while(limit<view.w+view.h && x+vx*limit>=0 && x+vx*limit<view.w && y+vy*limit>=0 && y+vy*limit<view.h)limit+=6;
    ctx.lineTo(limit,0);
  }
  const k=Math.max(1,.46/view.s);
  ctx.setLineDash([2*k,15*k]);ctx.lineWidth=6*k;
  ctx.strokeStyle='#ffffffed';ctx.stroke();ctx.setLineDash([]);
  ctx.scale(k,k);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(len-35,-9);ctx.lineTo(len-35,-22);
  ctx.lineTo(len+7,0);ctx.lineTo(len-35,22);ctx.lineTo(len-35,9);ctx.lineTo(0,9);
  ctx.closePath();ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.stroke();
  ctx.strokeStyle='#fffdf1';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle=pale?'#b4bec4':aim.power>.95?'#ff902f':'#ffda3d';ctx.fill();
  ctx.restore();
}
function drawGesture(){
  if(phase!=='ready'||!aim||(!pointer&&!fingers.size)||deploy()||pickKey()==='stick')return;
  const armed=(aim.stroke?.power??aim.power)>=.06;
  const danger=armed&&!aim.miss&&Damage.retired(Physics.forecast(world,{...skill,...aim,i:selected}).damage);
  ctx.save();
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  if(pointer){
    const u=aim.hit&&point(aim.hit.x,aim.hit.y);
    const contact={miss:aim.miss,point:u&&{x:view.x+u.x*view.s,y:view.y+u.y*view.s}};
    DragGuide.draw(ctx,pointer,{x:pointer.endX,y:pointer.endY},pickKey()==='spot',aim.power,armed,danger,contact);
  }else{
    for(const f of fingers.values()){
      if(f.i<2)DragGuide.draw(ctx,f,{x:f.ex,y:f.ey},false,aim.power,armed,danger);
    }
  }
  ctx.restore();
}
function draw(){
  if(!view||!pair)return;
  const {s,x,y,dpr}=view;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,field.width,field.height);
  ctx.save();
  if(view.zoom>1){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const box=view.box;ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();
  }
  ctx.setTransform(s*dpr,0,0,s*dpr,x*dpr,y*dpr);
  if(shake)ctx.translate(Math.sin(time*129)*shake,Math.cos(time*101)*shake);
  Desk.ground(ctx,world,view,point,reduce.matches?0:time);
  Supplies.marks(ctx,world,point);
  visuals.back(ctx,view,world,point);
  for(const b of world.blocks)paintObject(b);
  for(const b of falling)paintObject(b);
  for(const b of world.traps)if(!b.spent)paintObject(b);
  if(placing){
    ctx.save();ctx.globalAlpha=.7;paintObject(placing);
    if(!Physics.canPlace(world,placing)){
      const pos=point(placing.x,placing.y);
      Extras.disk(ctx,pos.x,pos.y,38,'#d92828bb','#fff',3);
      ctx.fillStyle='#fff';ctx.font='bold 60px Arial';ctx.textAlign='center';ctx.fillText('×',pos.x,pos.y+18);
    }
    ctx.restore();
  }
  const waiting=phase==='ready'||phase==='thinking';
  if(waiting){
    if(!aim&&!shotNames[pickKey()]&&Physics.available(world,pickKey()))active(selectedPiece());
    else if(aim&&aim.power&&!['stick','rest'].includes(pickKey())&&!deploy())guide(selectedPiece());
  }
  for(const p of world.debris)piece(p,-1);
  pair.forEach((p,i)=>{if(i!==selected)piece(p,i);});
  piece(selectedPiece(),selected);
  if(world.bolt){
    const b=world.bolt,pos=point(b.x,b.y);
    ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(angleOnScreen(b.a));
    rounded(-30,-9,59,18,4,'#ffac1c',ink,3);
    rounded(-24,-7,28,14,2,'#ff533b');rounded(20,-6,12,12,3,ink);ctx.restore();
  }
  visuals.front(ctx,view,point,fxSheet);
  if(waiting&&!aim&&!shotNames[pickKey()]&&config.size===1&&s*100>=10){
    tag(pair[1-turn],1-turn);tag(pair[turn],turn);
  }
  ctx.restore();
  Camera.markers(ctx,pair,selected);handles();drawGesture();
}

function selectAction(value){
  cancelAim();skill=value;controls();hint();
}
function pull(e){
  if(!pointer||pointer.id!==e.pointerId)return;
  if(deploy()){
    const end=fromEvent(e),stroke=['oil','carve'].includes(pickKey());
    const {x,y}=stroke?pointer.at:end;
    const angle=stroke?Math.atan2(end.y-y,end.x-x):skill.angle||0,extent=Physics.distance({x,y},end);
    placing=Physics.marker(world,pickKey(),x,y,angle,extent);
    aim={x,y,angle,extent,power:1};
  }else if(pickKey()==='stick'){
    aim={angle:0,power:clamp((time-pointer.start)/.85,0,1),spot:pointer.spot};
  }else{
    const dir=pickKey()==='spot'?-1:1;
    const dx=(pointer.x-e.clientX)*dir,dy=(pointer.y-e.clientY)*dir;
    pointer.endX=e.clientX;pointer.endY=e.clientY;
    const power=clamp(Math.hypot(dx,dy)/view.pull,0,1);
    if(pickKey()==='bolt'){
      aim={angle:Math.atan2(dy,dx)+(view.tall?Math.PI/2:0),power};
    }else{
      const end=fromEvent(e),[a,b]=dir<0?[pointer.at,end]:[end,pointer.at];
      const stroke={a,b,power};
      const hit=Segment.sweep(world,a,b,power);
      if(hit&&!hit.blocked){
        selected=hit.i;aim={...hit,stroke};
      }else{
        aim={power:0,stroke,hit:hit?.hit,miss:hit?'手前に物体':'空振り'};
      }
    }
  }
  hint();
}
function under(pos){
  let best=-1,nearest=Infinity;
  pair.forEach((p,i)=>{
    if(p.out)return;
    const d=Physics.distance(pos,p);
    const pad=Math.max(10,15/view.s);
    if(d<nearest&&(p.gel&&d<Math.min(p.gel.rx,p.gel.ry)*.56||Physics.contact(p,{...pos,r:pad,hx:pad,hy:pad}))){
      best=i;nearest=d;
    }
  });
  return best;
}
field.addEventListener('pointerdown',e=>{
  const direct=pickKey()==='spin';
  if(phase!=='ready'||pointer||panel.open||e.button!==0||(!direct&&!e.isPrimary))return;
  e.preventDefault();wake();field.focus({preventScroll:true});notice='';
  if(!Physics.available(world,pickKey())){hint();return;}
  if(direct&&fingerDown(e))return;
  if(fingers.size)return;
  const at=fromEvent(e),key=pickKey();
  let spot=null;
  if(!deploy()){
    const i=under(at);
    if(i!==-1&&pair[i].side===turn){selected=i;hoverSpot=null;aim=null;}
    if(key==='spin'){notice='駒の黄色い端を引いて離す';hint();return;}
    if((key==='stick'||key==='bolt')&&i!==-1&&pair[i].side!==turn){notice='自分の駒を選んでください';hint();return;}
  }
  const {x,y,w,h}=view.box,pad=Math.min(80*view.s,22);
  if(!spot&&(e.clientX<x-pad||e.clientX>x+w+pad||e.clientY<y-pad||e.clientY>y+h+pad))return;
  field.setPointerCapture(e.pointerId);
  const p=selectedPiece();
  if(key==='stick'&&(p.curd||p.gel)&&Physics.distance(at,p)<Math.hypot(p.hx,p.hy))spot=Curd.local(p,at.x,at.y);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:time,spot,at};pull(e);
});
field.addEventListener('pointermove',e=>{
  if(fingerMove(e))return;
  if(phase==='ready'&&pickKey()==='spot'&&!pointer&&!aim)
    hoverSpot=Hands.spot(handLayout(),selectedPiece(),e.clientX,e.clientY,Shape);
  pull(e);
});
field.addEventListener('pointerup',e=>{
  if(fingerMove(e,true))return;
  if(pointer&&pointer.id===e.pointerId){pull(e);fire();}
});
for(const type of ['lostpointercapture','pointercancel']){
  field.addEventListener(type,e=>{if(fingers.has(e.pointerId)||pointer?.id===e.pointerId)cancelAim();});
}
field.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',cancelAim);
document.addEventListener('keydown',e=>{
  if(panel.open||phase!=='ready'||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){selectAction(null);return;}
  if(pointer||fingers.size)return;
  if(/^[1-4]$/.test(e.key)){
    const i=pair.findIndex(p=>p.slot===+e.key-1&&p.side===turn&&!p.out);
    if(i>=0){selected=i;cancelAim();Camera.center();field.focus({preventScroll:true});
}return;
  }
  if(!Physics.available(world,pickKey()))return;
  if(pickKey()==='spot'&&/^[wasd]$/i.test(e.key)){
    const p=selectedPiece(),a=angleOnScreen(p.a),u=hoverSpot||{x:0,y:0},k=e.key.toLowerCase();
    const x=k==='a'?-8:k==='d'?8:0,y=k==='w'?-8:k==='s'?8:0;
    hoverSpot=Shape.spot(p,u.x+x*Math.cos(a)+y*Math.sin(a),u.y-x*Math.sin(a)+y*Math.cos(a));
    if(aim)aim.spot=hoverSpot;e.preventDefault();return;
  }
  if(pickKey()==='spin'&&/^[qe]$/i.test(e.key)){
    e.preventDefault();if(e.repeat)return;wake();
    const p=selectedPiece(),q=Physics.survivors(pair,1-turn)[0];
    aim={angle:aim?.angle??Math.atan2(q.y-p.y,q.x-p.x),power:.08,release:e.key.toLowerCase()==='q'?-1:1,held:time,left:.18,right:.18};
    return;
  }
  if(e.key===' ' && e.target instanceof HTMLButtonElement)return;
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))return;
  e.preventDefault();wake();field.focus({preventScroll:true});notice='';
  if(e.key===' '){if(!e.repeat&&aim)fire();return;}
  const p=selectedPiece();
  const q=Physics.survivors(pair,1-turn).sort((a,b)=>Physics.distance(a,p)-Physics.distance(b,p))[0];
  const sign=e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1;
  const sideways=e.key==='ArrowLeft'||e.key==='ArrowRight';
  if(deploy()){
    const pos=placing||{x:world.stage.w/2,y:world.stage.h/2};
    const angle=skill.angle||0,delta=(e.shift?3:24)*sign;
    let dx=sideways?delta:0,dy=sideways?0:-delta;
    if(view.tall)[dx,dy]=[-dy,dx];
    const x=clamp(pos.x+dx,0,world.stage.w),y=clamp(pos.y+dy,0,world.stage.h);
    placing=Physics.marker(world,pickKey(),x,y,angle);
    aim={x,y,angle,power:1};
  }else{
    aim??={power:.76,angle:Math.atan2(q.y-p.y,q.x-p.x)};
    if(pickKey()==='spot')aim.spot=hoverSpot||Shape.spot(p,0,0);
    if(pickKey()==='spin'&&!aim.release)Object.assign(aim,{release:1,left:aim.power,right:aim.power});
    if(sideways)aim.angle+=sign*(e.shift?.005:.045);
    else aim.power=clamp(aim.power+sign*(e.shift?.01:.05),.08,1);
    if(pickKey()==='spin')aim.left=aim.right=Math.max(.18,aim.power);
  }
  hint();
});

document.addEventListener('keyup',e=>{
  if(phase==='ready'&&pickKey()==='spin'&&aim?.held!=null&&/^[qe]$/i.test(e.key))fire();
});
let draft,screen;
function openPanel(key,page='match'){
  cancelAim();screen=key;
  panel.dataset.anchor=phase==='end'?'center':key;
  panel.dataset.page=key;
  $('openBook').hidden=key!=='settings';
  const [heading,primary,secondary]={
    settings:['対戦設定','対戦開始','戻る'],
    rules:['遊び方','閉じる',''],
    question:['やり直しますか？','やり直す','戻る'],
    kit:['技・道具','','通常に戻す'],
    result:[who(winner)+'の勝ち！','もう一度','対戦設定']
  }[key];
  for(const id of ['settings','rules','question','result','kit'])$(id).hidden=id!==key;
  $('heading').textContent=heading;
  $('primary').hidden=!primary;$('primary').textContent=primary;
  $('secondary').hidden=!secondary;$('secondary').textContent=secondary;
  $('closePanel').hidden=key==='result';
  if(!panel.open)panel.showModal();
  if(key==='settings')draft=Menu.open(config,mode,level,page);
  if(key==='rules'){
    $('curdRule').hidden=!pair.some(p=>p.curd);
    $('currentRules').textContent=world.stage.name+'　縦横'+config.span+'倍　'+config.size+'対'+config.size+'　'+config.goal+'本先取。'+Menu.winText[config.win]+world.stage.desc;
  }
  if(key==='result'){
    const spans=$('result').querySelectorAll('span');
    spans[0].textContent=score[0];spans[1].textContent=score[1];
  }
  if(key==='kit')Menu.kit(world,k=>{selectAction({key:k,clicks:1,angle:0});closePanel();});
  if(key==='question')$('secondary').focus();
  else if(key==='settings')$('tabs').querySelector('[aria-pressed=true]').focus();
  else if(primary)$('primary').focus({preventScroll:true});
  else $('closePanel').focus({preventScroll:true});
  panel.scrollTop=0;
}
function closePanel(){
  panel.close();field.focus({preventScroll:true});
}
function back(){
  if(phase==='end'){
    if(screen==='result')openPanel('settings');
    else openPanel('result');
  }else closePanel();
}
$('primary').onclick=()=>{
  wake();
  if(screen==='settings'){
    ({mode,level,...config}=draft);save();
  }
  if(screen!=='rules')restart();
  closePanel();
};
$('secondary').onclick=()=>{
  if(screen==='kit')selectAction(null);
  back();
};
$('closePanel').onclick=back;
for(const b of $('methods').children)b.onclick=()=>{
  if(phase!=='ready'||pointer||!Physics.available(world,b.value))return;
  Camera.aim();
  selectAction(b.value==='normal'?null:{key:b.value});
  if(b.value!=='normal'&&view.zoom>1)Camera.center();
  field.focus({preventScroll:true});
};
$('rest').onclick=()=>{
  if(phase!=='ready'||panel.open||pointer||fingers.size||!Physics.available(world,'rest'))return;
  cancelAim();skill={key:'rest'};aim={angle:0,power:1};fire();
};
$('skill').onclick=()=>{
  if(phase!=='ready'||pointer)return;
  if(pickKey()==='pen'){
    if(skill.clicks<3){skill.clicks++;wake();effect(730,190,.1,.14,true);noise(.04,.3,4500);}
    controls();return;
  }
  if(pickKey()==='ruler'){
    skill.angle=(skill.angle+Math.PI/4)%Math.PI;
    if(placing){placing.a=skill.angle;aim.angle=skill.angle;}
    field.focus({preventScroll:true});return;
  }
  openPanel('kit');
};
$('cancelSkill').onclick=()=>selectAction(null);
panel.addEventListener('cancel',e=>{
  e.preventDefault();if(screen!=='result')back();
});
panel.addEventListener('click',e=>{
  if(e.target!==panel || screen==='result')return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back();
});
$('reset').onclick=()=>openPanel('question');
$('help').onclick=()=>openPanel('rules');
$('mode').onclick=()=>openPanel('settings');
$('changeBoard').onclick=()=>openPanel('settings','arenas');
$('audio').onclick=()=>{
  sound=!sound;save();updateSound();wake();effect(680,520,.13,.06);
};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { $('full').hidden=true; }
};
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  setIcon('full',full?'reduce':'expand',full?'全画面を終了':'全画面');
});
let last=0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!panel.open && !document.hidden){
    update(dt);draw();
  }
  requestAnimationFrame(frame);
}
Camera.init({selected:selectedPiece,point,locked:()=>!!pointer||!!fingers.size||panel.open,blocks:()=>world.blocks,pools:()=>world.pools,cancel:cancelAim});
updateSound();Art.logo($('logo'));restart();
window.addEventListener('resize',resize);
requestAnimationFrame(frame);
})();
