const Menu=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const winText={all:'相手を全員落とせば一本。',captain:'相手の大将（1番）を落とせば一本。',first:'相手を誰か1人落とせば一本。'};
  const keys=Object.keys(Skills);
  const preset={none:[],tech:keys.filter(k=>!Damage.items.includes(k)),items:Damage.items,all:keys};
  const rubbers=[Art.eraser(0),Art.eraser(1)];
  let form,side,slot;
  function init(){
    const sushi=document.createElement('button');
    sushi.id='pickSushi';sushi.textContent='寿司 447';sushi.style.cssText='background:#ffddaa;color:#773023;padding:0 2px';
    $('openBook').before(sushi);
    const style=document.createElement('style');
    style.textContent='#panel:not([data-page=settings]) #pickSushi{display:none}#panel[data-page=settings] .actions button{min-width:0;padding:0 2px}#panel[data-page=settings] .actions{gap:5px}#entries .pick span,.slot span{overflow:hidden;text-overflow:ellipsis}#entries .pick span{font-size:12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;white-space:normal;line-height:1.12}';
    document.head.append(style);
    sushi.onclick=()=>{
      const targets=form.sides.flatMap((team,s)=>team.slice(0,form.size).map((id,j)=>({label:(s?'赤':'青')+(j+1)+'番　'+Roster.list[id].name,s,j,i:Roster.list[id].sushi?.i})));
      Sushi.pick({targets,place:side*form.size+Math.min(form.size-1,slot),caption:'両軍を寿司にする',
        choose(r,t){side=t.s;slot=t.j;form.sides[side][slot]=Roster.sushiStart+r.i;tab('fighters')},
        preset(rs){for(const t of targets)form.sides[t.s][t.j]=Roster.sushiStart+rs[t.j*2+t.s].i;tab('match')}
      })
    };
    $('spans').innerHTML=Board.sizes.map(n=>'<button value="'+n+'">'+n+'倍</button>').join('');
    $('stages').innerHTML=Arenas.map(a=>'<button value="'+a.id+'"><canvas></canvas>'+a.name+'</button>').join('');
    $('group').innerHTML=['おすすめ','全選手',...Roster.groups].map((n,i)=>'<option value="'+(i-2)+'">'+n+'</option>').join('');
    $('atlas').addEventListener('load',paintIcons);
  }
  function buttons(container,handler){
    $(container).onclick=e=>{
      const b=e.target.closest('button');
      if(b&&!b.disabled)handler(b.value,b,e);
    };
  }
  function mark(container,value){
    for(const b of $(container).children)b.setAttribute('aria-pressed',b.value===String(value));
  }
  function icon(id,who=0){
    return '<canvas width="120" height="120" data-pic="'+id+'" data-side="'+who+'" class="thumbPic"></canvas>';
  }
  const iconLoader=new IntersectionObserver(rows=>{
    for(const {isIntersecting,target} of rows)if(isIntersecting){
      target.getContext('2d').drawImage(Sushi.icon(+target.dataset.recipe),0,0,120,120);
      iconLoader.unobserve(target)
    }
  },{root:$('entries'),rootMargin:'110px'});
  function paintIcons(){
    document.querySelectorAll('canvas[data-pic]').forEach(el=>{
      if(!el.offsetWidth)return;
      const c=el.getContext('2d'),id=Number(el.dataset.pic);
      c.clearRect(0,0,120,120);
      if(Roster.list[id].model){
        const p=Roster.list[id],scale=53/Math.max(p.hx,p.hy);
        c.save();c.translate(60,58);c.rotate(-.15);c.scale(scale,scale);c.translate(p.cx,p.cy);
        Supplies.draw(c,p);c.restore();
      }else if(Curd.level(id)){
        c.save();c.translate(60,60);c.scale(.78,.78);c.rotate(-.19);
        TofuArt.draw(c,Curd.init({...Roster.list[id]}),-.19);c.restore();
      }else if(['slime','pudding','strand','egg','konjac'].includes(Soft.kind(id))){
        c.save();c.translate(60,63);c.scale(.91,.91);c.rotate(-.13);
        GelArt.draw(c,Soft.init({...Roster.list[id],inertia:1}),-.13);c.restore();
      }else if(Roster.list[id].sushi)c.drawImage(Sushi.icon(Roster.list[id].sushi.i),0,0,120,120);
      else if(id)Extras.food(c,id,60,60,120,120);
      else c.drawImage(rubbers[el.dataset.side],0,26,120,68);
    });
  }
  function open(config,mode,level,page='match'){
    form={...structuredClone(config),mode,level};side=slot=0;
    $('group').value='-2';$('search').value='';
    tab(page);return form;
  }
  function tab(id){
    for(const page of $('pages').children)page.hidden=page.id!==id;
    mark('tabs',id);$('pages').scrollTop=0;
    if(id==='match')match();
    if(id==='arenas')arenas();
    if(id==='fighters'){squads();entries();}
    if(id==='laws')laws();
  }
  buttons('tabs',tab);
  function match(){
    mark('players',form.mode);mark('levels',form.level);mark('sizes',form.size);mark('goals',form.goal);
    for(const b of $('levels').children)b.disabled=form.mode==='local';
    const blue=form.sides[0][0],red=form.sides[1][0];
    const iron=form.size===2&&blue===167&&red===167&&form.sides[0][1]===11&&form.sides[1][1]===12;
    mark('duel',iron?'iron':form.size>1?'':blue===159&&red===173?'core':blue===116&&red===84?'soft':blue===11&&red===12?'tofu':!blue&&!red?'rubber':'');
    const s=Arenas[form.arena];
    const win={all:'全滅戦',first:'先落とし',captain:'大将戦'}[form.win];
    const tech=form.allowed.filter(key=>preset.tech.includes(key)).length;
    $('ruleSummary').textContent=win+'　技 '+tech+'種・道具 '+(form.allowed.length-tech)+'種　変更 ›';
    $('summary').innerHTML='<button class="sample" value="arenas"><canvas></canvas>'+s.name+'　'+form.span+'倍</button>'+
      form.sides.map((ids,i)=>'<button class="squadMini" value="'+i+'"><b>'+['青','赤'][i]+'</b>'+
         ids.slice(0,form.size).map(id=>icon(id,i)).join('')+'</button>').join('');
    Extras.preview($('summary').querySelector('canvas'),s.id,form.span);paintIcons();
  }
  buttons('duel',v=>{
    slot=0;
    if(v==='iron'){
      form.size=2;form.win='all';
      form.sides.forEach((team,side)=>{
        const ids=[167,11+side];
        form.sides[side]=[...new Set([...ids,...team,0,116,84,2])].slice(0,4);
      });
      match();return;
    }
    form.size=1;
    const pair=v==='core'?[159,173]:v==='tofu'?[11,12]:v==='soft'?[116,84]:[0,0];
    form.sides.forEach((team,side)=>{
      const slot=team.indexOf(pair[side]);
      if(slot>0)team[slot]=team[0];
      team[0]=pair[side];
    });
    match();
  });
  $('ruleSummary').onclick=()=>tab('laws');
  buttons('summary',(v,b,e)=>{
    if(v==='arenas')tab('arenas');
    else {
      side=+v;
      const slots=[...b.querySelectorAll('canvas')];
      slot=Math.max(0,slots.findIndex(pic=>{const box=pic.getBoundingClientRect();return e.clientX>=box.left&&e.clientX<=box.right;}));
      tab('fighters');
    }
  });
  for(const [container,key] of Object.entries({players:'mode',levels:'level',sizes:'size',goals:'goal'})){
    buttons(container,v=>{form[key]=key==='mode'?v:Number(v);slot=Math.min(slot,form.size-1);match();});
  }
  buttons('spans',v=>{form.span=Number(v);arenas();});
  function arenas(){
    const s=Board.make(form.arena,form.span);
    mark('spans',form.span);
    $('dimensions').textContent=s.w.toLocaleString('ja-JP')+' × '+s.h.toLocaleString('ja-JP')+'　面積 '+form.span**2+'倍';
    for(const [id,el] of [...$('stages').querySelectorAll('canvas')].entries()){
      if(el.dataset.span!==String(form.span))Extras.preview(el,id,form.span);
    }
    mark('stages',form.arena);$('stageNote').textContent=s.desc;
  }
  buttons('stages',v=>{form.arena=+v;arenas();});
  function squads(){
    $('squads').innerHTML=form.sides.map((team,i)=>'<div class="squad"><b>'+['青','赤'][i]+'</b>'+
      team.slice(0,form.size).map((id,j)=>{
        const label=(j===0 && form.win==='captain'?'大将':j+1)+' '+Roster.list[id].name;
        return '<button class="slot" value="'+(4*i+j)+'" aria-pressed="'+(side===i&&slot===j)+'" title="'+label+'">'+icon(id,i)+'<span>'+label+'</span></button>';
      }).join('')+'</div>').join('');
    const p=Roster.list[form.sides[side][slot]];
    $('stats').innerHTML='<strong>'+['青','赤'][side]+(slot+1)+'　'+p.name+'</strong>'+
      '<span>重さ '+p.mass.toFixed(2)+'</span><span>反発 '+Math.round(100*p.bounce)+'</span><span>滑り '+Math.round(100/p.drag)+'</span>';
    if(Curd.level(p.id)){
      const [hard]=Curd.level(p.id);
      $('stats').firstElementChild.textContent+='　'+(hard<.36?'やわらかく欠けやすい':hard>.61?'硬く崩れにくい':'適度な弾力');
    }
    else{
      const trait={slime:'伸びて衝撃を吸収',pudding:'上面が遅れて揺れる',konjac:'強い弾力',strand:'束がほぐれる',
        egg:'黄身が破れる',mochi:'粘って伸びる',foam:'押すとへこむ',paste:'弾力があり裂けにくい',veg:'強打で欠ける',
        jelly:'震えてちぎれる',cream:'つぶれやすい',ball:'弾んで復元',glass:'強打で割れる',rigid:'硬い駒'};
      $('stats').firstElementChild.textContent+='　'+(p.trait||trait[Soft.kind(p.id)]);
    }
    const limit=Damage.limits(p.id);
    if(limit)$('stats').firstElementChild.textContent+='　通常打ち '+Math.round(limit[0]*100)+'%までひびなし';
    else if(p.group===13)$('stats').firstElementChild.textContent+='　全力で指＋'+Damage.handAfter(Damage.hands()[0],p,'normal',1).pain;
    mark('entries',p.id);paintIcons();
  }
  function entries(){
    const text=$('search').value.trim(),group=Number($('group').value);
    const pool=group===-2&&!text?Roster.featured.map(id=>Roster.list[id]):Roster.list;
    const show=pool.filter(p=>(group<0||p.group===group)&&(p.sushi?Sushi.matches(p.sushi,text):p.name.includes(text)));
    iconLoader.disconnect();
    const thumb=p=>p.sushi?'<canvas width="120" height="120" class="thumbPic" data-recipe="'+p.sushi.i+'"></canvas>':icon(p.id,side);
    $('entries').innerHTML=show.map(p=>'<button class="pick" value="'+p.id+'" title="'+p.name+'">'+thumb(p)+'<span>'+p.name+'</span></button>').join('')||'<p>該当する選手がいません。</p>';
    $('entries').querySelectorAll('[data-recipe]').forEach(el=>iconLoader.observe(el));
    mark('entries',form.sides[side][slot]);$('entries').scrollTop=0;paintIcons();
  }
  $('search').oninput=$('group').onchange=entries;
  buttons('squads',value=>{
    side=Math.floor(+value/4);slot=+value%4;
    for(const pic of $('entries').querySelectorAll('canvas'))pic.dataset.side=side;
    squads();
  });
  buttons('entries',id=>{form.sides[side][slot]=+id;squads();});
  $('shuffle').onclick=()=>{
    for(let j=0;j<form.size;j++)form.sides[side][j]=Math.floor(Math.random()*Roster.list.length);
    squads();
  };
  function tile(key,flag,used,pin){
    const [name,base,icon]=Skills[key];
    const desc=key==='ruler'?(pin?'固定。':'衝突で動く。')+base:base;
    const text=used==='locked'?'指を回復中':used?'使用済み':flag===undefined?'':flag?'✓':'';
    return '<button class="skillTile '+(preset.items.includes(key)?'item':'tech')+'" value="'+key+'" '+(used?'disabled ':'')+
        (flag===undefined?'':'aria-pressed="'+flag+'"')+'><i>'+icon+'</i><div><b>'+name+'</b><small>'+desc+'</small></div><mark>'+text+'</mark></button>';
  }
  function laws(){
    mark('fixtures',form.pin?'pin':'free');
    mark('wins',form.win);$('winNote').textContent=winText[form.win]+(form.size===1?' 1対1ではどのルールでも1人で決着。':'');
    const selected=Object.keys(preset).find(k=>preset[k].length===form.allowed.length&&preset[k].every(key=>form.allowed.includes(key)));
    mark('presets',selected);
    $('permissions').innerHTML=keys.map(k=>tile(k,form.allowed.includes(k),false,form.pin)).join('');
  }
  buttons('fixtures',v=>{form.pin=v==='pin';laws();});
  buttons('wins',v=>{form.win=v;laws();});
  buttons('presets',v=>{form.allowed=[...preset[v]];laws();});
  buttons('permissions',key=>{
    form.allowed=form.allowed.includes(key)?form.allowed.filter(k=>k!==key):[...form.allowed,key];laws();
  });
  function kit(m,selected){
    $('moves').innerHTML=keys.filter(key=>m.config.allowed.includes(key)).map(k=>tile(k,undefined,m.used[m.turn].includes(k)?true:!Physics.available(m,k)?'locked':false,m.config.pin)).join('');
    buttons('moves',selected);
  }

  init();
  $('openBook').onclick=()=>PlayerGuide.open({
    dim:2,place:side*4+slot,
    teams:form.sides.map(s=>s.slice(0,form.size)),
    pick(s,i,id,launch){
      side=s;slot=i;form.sides[s][i]=id;
      if(launch)$('primary').click();
      else tab('fighters');
    }
  });
  return {open,kit,paintIcons,winText};
})();
