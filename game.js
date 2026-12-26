(() => {
'use strict';
const $=id=>document.getElementById(id);
const field=$('field'), ctx=field.getContext('2d'), panel=$('panel');
const {W,H,A,B,DT,clamp}=Physics;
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
let view, pair, score, round, turn, phase, elapsed, aim, pointer, cpuPlan;
let trails, dust, shake, freeze, fraction, lastHit, winner;
let time=0;
function resize(){
  cancelAim();
  const {width,height}=$('game').getBoundingClientRect();
  const top=document.querySelector('header').getBoundingClientRect().bottom;
  const bottom=document.querySelector('footer').getBoundingClientRect().top;
  const tall=height>width*1.18;
  const dpr=Math.min(devicePixelRatio||1,2);
  const w=tall?H:W,h=tall?W:H;
  const margin=Math.min(width*.045,40);
  const s=Math.min((width-2*margin)/w,(bottom-top-8)/(h+25));
  const x=(width-s*w)/2,y=top+(bottom-top-s*(h+20))/2;
  view={width,height,dpr,tall,s,x,y,w,h, pull:clamp(s*155,57,215)};
  for(const el of [field,$('room')]) {
    el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);
  }
  Art.background($('room'),view);
  draw();
}
const point=(x,y)=>view.tall?{x:y,y:W-x}:{x,y};
const angleOnScreen=a=>view.tall?a-Math.PI/2:a;
function setIcon(button,icon,label){
  $(button).querySelector('use').setAttribute('href','#'+icon);
  $(button).title=label;$(button).setAttribute('aria-label',label);
}
function updateSound(){setIcon('audio',sound?'sound':'mute',sound?'効果音を切る':'効果音を入れる');}
function scores(justWon=null){
  $('blueName').textContent=name(0);$('redName').textContent=name(1);
  ['blueStars','redStars'].forEach((id,i)=>{
    $(id).innerHTML=[0,1,2].map(j=>'<svg aria-hidden="true" class="'+(j<score[i]?'won':'')+
                       (i===justWon && score[i]===j+1?' pop':'')+'"><use href="#star"/></svg>').join('');
    $(id).setAttribute('aria-label',score[i]+'本');
  });
  $('score').setAttribute('aria-label',name(0)+' '+score[0]+'本、'+name(1)+' '+score[1]+'本。3本先取');
  $('opponent').textContent=mode==='cpu'?'CPU・'+lv[level]:'2人対戦';
}
function hint(){
  const showPower=phase==='ready' && !!aim;
  field.className=phase!=='ready'?'busy':aim?'aiming':'';
  $('power').hidden=!showPower;
  $('hint').hidden=showPower;
  if(showPower) {
    const power=Math.round(aim.power*100)+'%';
    $('power').querySelector('output').textContent=power;
    $('power').querySelector('i').style.width=power;
    return;
  }
  let text;
  if(phase==='ready') {
    const who=mode==='local'?name(turn)+' の番！':turn?'赤い消しゴムを':'青い消しゴムを';
    text=who+'<em>引っぱって</em>、はなそう！';
  } else if(phase==='thinking')text='CPU が狙っています…';
  else if(phase==='moving')text=name(turn)+' のショット！';
  else if(winner==='draw')text='両方落下！ もう一本';
  else text=(winner===0?'赤':'青')+'の消しゴムが落下！';
  $('hint').querySelector('strong').innerHTML=text;
  $('hint').querySelector('svg').style.display=phase==='ready'?'':'none';
}
function setPhase(value) {
  phase=value;elapsed=0;hint();
}
function startTurn(){
  aim=pointer=null;
  if(mode==='cpu' && turn===1){
    cpuPlan=Physics.plan(pair,level);
    setPhase('thinking');
  } else setPhase('ready');
}
function startRound(){
  $('callout').hidden=true;
  pair=Physics.setup(round);
  turn=round%2;
  trails=[[],[]];dust=[];
  fraction=freeze=shake=0;lastHit=-1;
  startTurn();
}
function restart(){
  round=0;score=[0,0];
  scores();startRound();
}
function fire(){
  if(!aim || aim.power<.06){cancelAim();return;}
  Physics.shoot(pair[turn],aim.angle,aim.power);
  noise(.21,.12+aim.power*.24,2600);
  effect(385,90,.09,.12,true);
  pointer=aim=null;fraction=0;
  setPhase('moving');
}
function cancelAim(){
  if(phase!=='ready') return;
  if(pointer && field.hasPointerCapture(pointer.id))field.releasePointerCapture(pointer.id);
  pointer=aim=null;hint();
}
function settle(){
  shake=0;
  winner=Physics.outcome(pair);
  if(winner===null){turn=1-turn;startTurn();return;}
  if(winner!=='draw')score[winner]++;
  scores(winner);
  $('callout').innerHTML=winner==='draw'?'引き分け！':name(winner)+'の<span>一本！</span>';
  $('callout').hidden=false;
  effect(winner==='draw'?350:650,winner==='draw'?140:1250,.26,.09,true);
  setPhase('point');
}
function hit({x,y},speed){
  if(time-lastHit<.06) return;
  lastHit=time;
  const intensity=Math.min(1,speed/1200);
  effect(290,62,.16,.22*intensity,true);noise(.13,.7*intensity,4600);
  if(reduce.matches) return;
  shake=intensity*5;freeze=.043*intensity;
  const count=8+Math.floor(intensity*16);
  for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2, speed=60+Math.random()*470;
    dust.push({x,y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),age:0,
       life:.17+Math.random()*.35,color:['#fff7c8','#ffffff','#ffb12c'][i%3],size:2+Math.random()*4});
  }
}
function fall(p){
  p.fall=0;effect(410,53,.4,.13,true);
}
function update(dt){
  time+=dt;elapsed+=dt;
  if(phase==='thinking'){
    if(elapsed>.27)aim={...cpuPlan,power:cpuPlan.power*clamp((elapsed-.27)/.6,0,1)};
    if(elapsed>1.21)fire();
    return;
  }
  if(phase==='point'){
    if(elapsed>1.32) {
      if(Math.max(...score)===3){
        $('callout').hidden=true;
        setPhase('end');openPanel('result');
      } else {round++;startRound();}
    }
    return;
  }
  if(phase!=='moving')return;
  shake=Math.max(0,shake-dt*40);
  if(freeze>0){freeze-=dt;return;}
  for(const d of dust){
    d.x+=d.dx*dt;d.y+=d.dy*dt;
    d.dx*=Math.exp(-4*dt);d.dy*=Math.exp(-4*dt);d.age+=dt;
  }
  dust=dust.filter(d=>d.age<d.life);
  fraction+=dt;
  while(fraction>=DT){
    const rolling=Physics.step(pair,hit,fall);
    fraction-=DT;
    for(const [i,p] of pair.entries()){
      if(p.out)p.fall+=DT;
      const trail=trails[i];
      if(!p.out && Math.hypot(p.vx,p.vy)>500 && !reduce.matches)trail.push({x:p.x,y:p.y,a:p.a});
      else if(trail.length)trail.shift();
      if(trail.length>12)trail.shift();
    }
    if(!rolling && !pair.some(p=>p.out && p.fall<.53)){settle();return;}
    if(freeze>0)break;
  }
}
function rounded(x,y,w,h,r,fill,edge,line){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(edge){ctx.lineWidth=line;ctx.strokeStyle=edge;ctx.stroke();}
}
function piece(p,i){
  const {x,y}=point(p.x,p.y);
  const f=p.out?Math.min(1,p.fall/.5):0;
  if(f===1)return;
  const v=point(p.x+p.vx*.115*f,p.y+p.vy*.115*f);
  const a=angleOnScreen(p.a);
  const lift=aim && turn===i?3+aim.power*4:0;
  ctx.save();ctx.translate(v.x,v.y+130*f*f-lift);
  ctx.globalAlpha=1-f*f;
  ctx.rotate(a+f*(p.spin*.16+1));
  ctx.scale(1-.58*f,(1-.58*f)*Math.cos(f*Math.PI*1.4));
  if(!p.out){
    const k=view.s*view.dpr;
    ctx.shadowBlur=(lift*1.6+10)*k;ctx.shadowColor='#54240698';
    ctx.shadowOffsetX=(5+lift)*k;ctx.shadowOffsetY=(7+lift)*k;
  }
  ctx.drawImage(sprites[i],-95,-54,190,108);
  ctx.restore();
}
function active(p,i){
  const {x,y}=point(p.x,p.y),a=angleOnScreen(p.a);
  const pulse=reduce.matches?0:Math.sin(time*3.9);
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  const gap=19+pulse*3;
  if(!aim){
    ctx.globalAlpha=.14;
    rounded(-A-gap,-B-gap,A*2+gap*2,B*2+gap*2+8,23,colors[i]);
    ctx.globalAlpha=.92;
    rounded(-A-gap,-B-gap,A*2+gap*2,B*2+gap*2+8,23,null,'#fffefa',6);
    ctx.setLineDash([13,8]);
    rounded(-A-gap,-B-gap,A*2+gap*2,B*2+gap*2+8,23,null,colors[i],3.8);
  }
  ctx.restore();
}
function tag(p,i){
  const a=angleOnScreen(p.a);
  const {x,y}=point(p.x,p.y), other=point(pair[1-i].x,pair[1-i].y);
  const h=Math.abs(A*Math.sin(a))+Math.abs(B*Math.cos(a));
  const active=i===turn;
  const k=Math.max(1,Math.min(1.52,.68/view.s))*(active?1:.89);
  const gap=active?34:15;
  let dir=-1;
  if(y-h-gap-49*k<0 || (Math.abs(x-other.x)<136 && other.y<y && y-other.y<h+155))dir=1;
  if(y+h+gap+49*k>view.h && y-h-gap-49*k>0)dir=-1;
  const offset=active&&!reduce.matches?Math.sin(time*4)*3:0;
  const tx=clamp(x,55*k,view.w-55*k);
  ctx.save();ctx.translate(tx,y+dir*(h+gap+24*k+offset+(dir>0?9:0)));
  ctx.scale(k,k);ctx.lineJoin='round';
  const text=name(i);
  const half=text==='あなた'?52:38;
  ctx.beginPath();
  const n=-dir, tip=clamp((x-tx)/k,-half+18,half-18);
  ctx.moveTo(tip-10,16*n);ctx.lineTo(tip,29*n);ctx.lineTo(tip+10,16*n);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=6;ctx.stroke();
  ctx.fillStyle=colors[i];ctx.fill();
  rounded(-half,-18,half*2,36,15,colors[i],'white',3);
  ctx.beginPath();ctx.moveTo(tip-10,15*n);ctx.lineTo(tip,28*n);ctx.lineTo(tip+10,15*n);ctx.fill();
  ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 22px Arial,"Noto Sans CJK JP",sans-serif';ctx.fillText(text,0,1);
  ctx.restore();
}
function guide(p) {
  const {x,y}=point(p.x,p.y);
  const a=angleOnScreen(aim.angle);
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  const len=94+aim.power*139;
  const pale=aim.power<.06;
  ctx.lineJoin=ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,0);
  let limit=0;
  const vx=Math.cos(a), vy=Math.sin(a);
  while(limit<1200 && x+vx*limit>=0 && x+vx*limit<view.w && y+vy*limit>=0 && y+vy*limit<view.h)limit+=6;
  ctx.lineTo(limit,0);ctx.setLineDash([2,15]);ctx.lineWidth=6;
  ctx.strokeStyle='#ffffffed';ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(len-35,-9);ctx.lineTo(len-35,-22);
  ctx.lineTo(len+7,0);ctx.lineTo(len-35,22);ctx.lineTo(len-35,9);ctx.lineTo(0,9);
  ctx.closePath();ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.stroke();
  ctx.strokeStyle='#fffdf1';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle=pale?'#b4bec4':aim.power>.95?'#ff902f':'#ffda3d';ctx.fill();
  ctx.restore();
  if(pointer){
    const px=(pointer.x-view.x)/view.s,py=(pointer.y-view.y)/view.s;
    const ex=(pointer.endX-view.x)/view.s,ey=(pointer.endY-view.y)/view.s;
    ctx.save();
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(ex,ey);
    ctx.strokeStyle='#18344ea1';ctx.lineWidth=4;ctx.setLineDash([6,6]);ctx.stroke();
    ctx.setLineDash([]);ctx.beginPath();ctx.arc(ex,ey,10,0,Math.PI*2);
    ctx.fillStyle='#ffffffda';ctx.fill();ctx.lineWidth=3;ctx.stroke();
    ctx.restore();
  }
}
function draw(){
  if(!view || !pair)return;
  const {s,x,y,dpr}=view;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,field.width,field.height);
  ctx.setTransform(s*dpr,0,0,s*dpr,x*dpr,y*dpr);
  if(shake)ctx.translate(Math.sin(time*129)*shake,Math.cos(time*101)*shake);
  if(phase==='ready' || phase==='thinking'){
    active(pair[turn],turn);
    if(aim)guide(pair[turn]);
  }
  if(phase==='moving'){
    for(let i=0;i<2;i++) {
      const trail=trails[i];
      for(let j=0;j<trail.length;j+=3) {
        const item=trail[j],pos=point(item.x,item.y);
        ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(angleOnScreen(item.a));
        ctx.globalAlpha=.02+.008*j;rounded(-A,-B,2*A,2*B,8,colors[i]);ctx.restore();
      }
    }
  }
  piece(pair[1-turn],1-turn);piece(pair[turn],turn);
  if((phase==='ready'||phase==='thinking')&&!aim) {
    tag(pair[1-turn],1-turn);tag(pair[turn],turn);
  }
  if(phase==='moving')for(const d of dust){
    const pos=point(d.x,d.y);
    ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(d.age*19);
    ctx.globalAlpha=1-d.age/d.life;
    rounded(-d.size,-d.size/2,d.size*2,d.size,2,d.color);ctx.restore();
  }
}

function pull(e){
  if(!pointer || pointer.id!==e.pointerId)return;
  const dx=pointer.x-e.clientX,dy=pointer.y-e.clientY;
  pointer.endX=e.clientX;pointer.endY=e.clientY;
  aim={angle:Math.atan2(dy,dx)+(view.tall?Math.PI/2:0),power:clamp(Math.hypot(dx,dy)/view.pull,0,1)};
  hint();
}
field.addEventListener('pointerdown',e=>{
  if(phase!=='ready' || pointer || panel.open || e.button!==0 || !e.isPrimary) return;
  const {x,y,w,h,s}=view;
  // Allow the overhanging end of an eraser to be grabbed, too.
  const pad=Math.min(80*s,40);
  if(e.clientX<x-pad || e.clientX>x+w*s+pad || e.clientY<y-pad || e.clientY>y+h*s+pad)return;
  e.preventDefault();wake();
  field.focus({preventScroll:true});
  field.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY};pull(e);
});
field.addEventListener('pointermove',pull);
field.addEventListener('pointerup',e=>{
  if(pointer && pointer.id===e.pointerId){pull(e);fire();}
});
for(const type of ['lostpointercapture','pointercancel']){
  field.addEventListener(type,e=>{if(pointer?.id===e.pointerId)cancelAim();});
}
field.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',cancelAim);
document.addEventListener('keydown',e=>{
  if(panel.open || phase!=='ready' || e.altKey || e.ctrlKey || e.metaKey)return;
  if(e.key==='Escape'){cancelAim();return;}
  if(pointer)return;
  if(e.key===' ' && e.target instanceof HTMLButtonElement) return;
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))return;
  e.preventDefault();wake();field.focus({preventScroll:true});
  if(e.key===' '){if(!e.repeat && aim)fire();return;}
  const p=pair[turn],q=pair[1-turn];
  aim??={power:.76,angle:Math.atan2(q.y-p.y,q.x-p.x)};
  const sign=e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1;
  if(['ArrowLeft','ArrowRight'].includes(e.key))aim.angle+=sign*(e.shift?.005:.045);
  else aim.power=clamp(aim.power+sign*(e.shift?.01:.05),.08,1);
  hint();
});

let formMode,formLevel,screen;
function settings(){
  for(const b of $('players').children)b.setAttribute('aria-pressed',formMode===b.value);
  for(const b of $('levels').children){
    b.setAttribute('aria-pressed',formMode==='cpu' && formLevel===Number(b.value));
    b.disabled=formMode==='local';
  }
  $('modeInfo').textContent=formMode==='local'?'1台を交代で使います。青が1P、赤が2Pです。':'CPUの強さ';
}
function openPanel(key){
  cancelAim();screen=key;
  panel.dataset.anchor=phase==='end'?'center':key;
  const result=winner===1 && mode==='cpu'?'CPUの勝ち！':name(winner)+'の勝ち！';
  const [heading,primary,secondary]={
    settings:['対戦設定','対戦開始','戻る'],
    rules:['遊び方','閉じる',''],
    question:['やり直しますか？','やり直す','戻る'],
    result:[result,'もう一度','対戦設定']
  }[key];
  for(const id of ['settings','rules','question','result'])$(id).hidden=id!==key;
  $('heading').textContent=heading;
  $('primary').textContent=primary;
  $('secondary').hidden=!secondary;
  $('secondary').textContent=secondary;
  $('closePanel').hidden=key==='result';
  if(key==='settings'){formMode=mode;formLevel=level;settings();}
  if(key==='result'){
    const spans=$('result').querySelectorAll('span');
    spans[0].textContent=score[0];spans[1].textContent=score[1];
  }
  if(!panel.open)panel.showModal();
  if(key==='question')$('secondary').focus();
  else if(key==='settings')$('players').querySelector('[aria-pressed=true]').focus();
  else $('primary').focus();
}
function back(){
  if(phase==='end'){
    if(screen==='result') openPanel('settings');
    else openPanel('result');
  } else panel.close();
}
$('players').onclick=e=>{if(e.target.value){formMode=e.target.value;settings();}};
$('levels').onclick=e=>{if(e.target.value){formLevel=Number(e.target.value);settings();}};
$('primary').onclick=()=>{
  wake();
  if(screen==='settings'){mode=formMode;level=formLevel;save();}
  if(screen!=='rules')restart();
  panel.close();field.focus({preventScroll:true});
};
$('secondary').onclick=$('closePanel').onclick=back;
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
updateSound();Art.logo($('logo'));restart();resize();
window.addEventListener('resize',resize);
requestAnimationFrame(frame);
})();
