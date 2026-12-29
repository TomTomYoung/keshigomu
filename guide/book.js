// One guide for the standalone page, 2D settings and 3D settings.
const PlayerGuide = (() => {
  'use strict';
  const {list, groups, featured} = Roster;
  const byId = id => list[id];
  const no = id => String(id+1).padStart(3,'0');
  const tints = ['#f9e9c7','#f6e8d8','#ffe4ce','#d6ecec','#ffdfdf','#f7e7cc','#ffe5be',
    '#e0efce','#c6eee6','#fce4da','#e1e3fa','#d5eaf9','#f7ddeb','#dee5f3','#d9ece1','#ffead1'];
  const paths = {
    search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',
    star:'M12 2l3.1 6.2 6.9 1-5 4.9 1.2 6.9-6.2-3.3L5.8 21 7 14.1l-5-4.9 6.9-1Z',
    flat:'M4 5h16v14H4ZM9 5v14M15 5v14',
    cube:'M12 2l10 5v10l-10 5-10-5V7ZM2 7l10 5 10-5m-10 5v10',
    vs:'M10 5H3v14h7ZM14 5h7v14h-7Z',
    go:'M4 12h16m-7-7 7 7-7 7',
    back:'M20 12H4m7-7-7 7 7 7',
    close:'M5 5l14 14M19 5 5 19'
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${paths[name]}"/></svg>`;
  const brand = '<svg aria-hidden="true" viewBox="0 0 50 50" stroke="#102b40" stroke-width="2.5"><path fill="#d0e3e5" d="M5 17l6-6h34v23l-6 6H5z"/><path fill="#fff" d="M5 17h34v23H5z"/><path fill="#ffe172" d="M13 17l6-6h20l-6 6z"/><path fill="#1864ab" d="M13 17h20v23H13z"/><path stroke="white" d="M18 25h10m-10 6h6"/></svg>';
  const portrait = id => byId(id).sushi
    ? `<i aria-hidden="true" class="photo" style="background: url('${Sushi.url(byId(id).sushi.i)}') center/contain no-repeat"></i>`
    : `<i aria-hidden="true" class="photo" style="background-position:${(id%14)*100/13}% ${Math.floor(id/14)*100/12}%"></i>`;
  const option = (value,label) => `<option value="${value}">${label}</option>`;
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/消し/g,'けし').replace(/豆腐/g,'とうふ').replace(/磁石/g,'じしゃく').replace(/蓋/g,'ふた')
    .replace(/金属/g,'きんぞく').replace(/卵/g,'たまご').replace(/片重り/g,'かたおもり').replace(/\s/g,'');
  const aliases = {0:'標準 基本 ノーマル',11:'きぬ 絹ごし きぬごし',12:'もめん',116:'slime',119:'はがね 鉄',
    159:'重心 偏心',162:'跳ねる',166:'テフロン 低摩擦',172:'重心 片重り',173:'キャップ',174:'キャップ',
    176:'糊',177:'蝋 ワックス',178:'マグネット magnet'};
  const first = [...new Set([0,116,11,84,178,173,159,162,167,176,111,53,2,153,155,172,166,12,140,177,...featured,...list.map(p=>p.id)])];
  const labels = {all:'すべて',fav:'お気に入り',tofu:'欠ける豆腐',mark:'跡を残す',mag:'磁力',off:'偏心',glide:'低摩擦'};
  const kind = (p,d) => EraserTrials[p.id][d===2?0:4];
  const marks = (p,d) => p.trail || (d===3 && p.id===111);
  const offset = p => !!(p.cx || p.cy);
  const families = {
    slime:'大きく伸びて衝撃を吸収。通った直後の跡は滑り、2手後からは粘りに変わります。',
    pudding:'底が動いた後から上面が揺れます。強く当たると端がちぎれます。',
    konjac:'押された部分がへこみ、弾力で元の形に戻ります。強い衝撃には注意。',
    strand:'細い束が衝撃でほぐれます。正面衝突を避け、横から端を狙いましょう。',
    egg:'衝撃で大きく広がり、強く当たると黄身が破れます。',
    mochi:'粘りながら引き伸ばされる素材。角に当たると輪郭が大きく変わります。',
    foam:'押し込まれた所がへこみます。強く当たるとその部分がちぎれます。',
    paste:'押し込まれても弾力で戻る、比較的ちぎれにくい素材です。',
    veg:'輪郭の変形は小さめ。強く打ち込まれると端が欠けます。',
    jelly:'当たった所から震えが広がり、強い衝撃でちぎれます。',
    cream:'衝撃を受けるとつぶれやすい素材。短い距離から押し出しを狙いましょう。',
    ball:'弾力で素早く形が戻ります。跳ね返った先の机の端にも注意。',
    glass:'形を保って滑りますが、大きな衝撃には弱く、破片が飛び散ります。',
    rigid:'輪郭が崩れない硬い駒。打点を中心から外すほど回転をかけられます。',
    sphere:'球体なので机の上を転がります。障害物や傾斜で向きが変わる先を読みましょう。',
    gel:'衝撃でつぶれ、接地する面も変形します。揺れながら元の形に戻ります。',
    yield:'当たると表面がたわみます。衝突判定の形は保ったままです。'
  };
  function profileTip(p,d) {
    const [mass,bounce,,reach,push]=values(p,d);
    const [,,,baseReach,basePush]=values(byId(0),d);
    if(reach>baseReach*1.22 && push<basePush*.72) return '遠くまで届きますが、正面から押す力は控えめ。机の端にいる相手を狙いましょう。';
    if(reach>baseReach*1.18) return '標準より遠くまで滑ります。ふちに近い相手には弱めの一打を。';
    if(push>basePush*1.03) return '正面からの試射で標準より相手を遠くへ押せました。中央をまっすぐ狙いましょう。';
    if(reach<baseReach*.88) return '標準より手前で止まるので、相手との間合いを詰めてから打ちましょう。';
    if(mass>1.25) return '重さは標準の'+mass.toFixed(2)+'倍。軽い駒が並ぶ場所に正面から打ち込んでみましょう。';
    if(mass<.8) return '標準の8割に満たない軽さ。押し返されても机に残れるよう中央を取りましょう。';
    if(bounce>=70) return '弾みやすいため、正面からぶつけるときは自分の背後にも余白を。';
    if(bounce<=35) return '反発が小さめ。相手の動きを止めたいときは正面で受けましょう。';
    return p.r?'丸い縁で少し外側をかすめると、相手を斜めに押せます。':'支点スピンで角を振り、横にいる相手を狙いましょう。';
  }
  function describe(p,d) {
    if(p.sushi){
      const r=p.sushi;
      return Sushi.groups[r.category]+'・'+r.tag+'。'+(d===2?'シャリが衝撃で変形します。':'立体の外形で当たり方が変わります。')+'　参考　'+[...r.stores].map(k=>Sushi.shops[k]).join('・')
    }
    const k=kind(p,d), h=EraserTrials[p.id][1];
    if (!p.id) return '重さも滑りも基準になる一枚。まっすぐ押すなら中央、回転をかけるなら端を狙いましょう。';
    if (k==='tofu') return d===2
      ? (h<.36?'やわらかく、端から欠けやすい豆腐。':h>.61?'硬めで崩れにくい豆腐。':'ほどよく弾力のある豆腐。')+'こぼれたかけらを踏んだ相手は減速します。'
      : '9つの部分でできた豆腐。強く当たった側からかけらが外れ、残った部分で戦います。';
    if (d===3) {
      if (p.id===116) return '衝突でぷるんと広がり、接地面も変形。通った跡に乗ると粘って減速します。';
      if (p.id===111) return '衝撃で広がる生卵。移動した跡は滑りやすくなるので、相手の進路を横切ってみましょう。';
      if (k==='sphere') return p.id===162?'球体の中でも反発が強く、机にたたきつけられると高く跳ねます。':families.sphere;
      if (k==='gel' && p.id>=84 && p.id<=89) return '底がつぶれて横に広がり、上の層が遅れて揺れます。揺れに合わせて当たり判定も変わります。';
    }
    if (p.model==='magnet') return '赤がN極、青がS極。鉄を引き寄せ、棒磁石同士では同極が反発し、異極が引き合います。';
    if (offset(p)) return p.trait+'。重心が中心からずれているため、打つ場所で回転が変わります。'+(p.magnet?'磁力にも反応します。':'');
    if (p.trail==='glue') return '通った跡に粘着するのりが残ります。相手の進路を横切るように打って、勢いを削りましょう。';
    if (p.trail==='wax') return '通った跡はろうで滑りやすくなります。次の一手で味方を滑らせる道も作れます。';
    if (p.magnet) return p.trait+'。相手の棒磁石や、机にある磁場に進路を曲げられます。';
    if (p.trait) return p.trait+'。'+(k==='gel'?families.gel:p.drag<=.65?'少し弱めに打つと、机からの飛び出しを抑えられます。':
      p.drag>1.3?'短い距離から相手に当てましょう。':p.r?'丸い縁で相手の側面をかすめ、斜めに押し出せます。':'角を当てて相手の向きを変えることもできます。');
    if(k==='yield'){
      return '衝撃で表面がたわみます。'+profileTip(p,d);
    }
    if(k==='rigid') return '形が崩れない硬い駒。'+profileTip(p,d);
    return families[k];
  }
  const values = (p,d) => {
    const v=EraserTrials[p.id], i=d===2?2:5;
    return [+p.mass.toFixed(2),Math.round(100*p.bounce),Math.round(100/p.drag),v[i],v[i+1]];
  };
  const readId = (q,key) => {
    const s=q.get(key);
    return /^\d{1,3}$/.test(s) && list[+s] ? +s : null;
  };
  function applyLink(teams) {
    const q=new URLSearchParams(location.search);
    const id=readId(q,'fighter');
    if(id===null) return;
    teams[0][0]=id;
    teams[1][0]=readId(q,'rival')??0;
  }
  function matchLink(dim,id,rival) {
    const published='https://tomtomyoung.github.io/physics/keshigomu'+(dim===3?'-3d':'')+'/';
    const local=document.querySelector('script[src="../roster.js"]');
    const address=new URL(local?(dim===3?'../3d/index.html':'../index.html'):published,location.href);
    address.searchParams.set('fighter',id);
    address.searchParams.set('rival',rival??0);
    return address.href;
  }
  function mount(host,game) {
    const root=host.attachShadow({mode:'open'}), $=s=>root.querySelector(s);
    const q=new URLSearchParams(location.search);
    let dim=game?.dim ?? (q.get('view')==='3'?3:2), place=game?.place||0;
    let current=game?game.teams[place>>2][place%4]:readId(q,'id')??0;
    let pin=game?null:readId(q,'vs'),filter='all',show=[],scores=[];
    const mobile=matchMedia('(max-width:755px)');
    const favorites=new Set();
    try { for(const id of JSON.parse(localStorage.getItem('keshigomu.favorite.v1')||'[]')) if(list[id])favorites.add(id); } catch {}
    const placeList=game?.teams.map((side,s)=>side.map((id,i)=>option(s*4+i,`${s?'赤':'青'} ${i+1}番　${byId(id).name}`)).join('')).join('');
    root.append(document.getElementById('bookStyle').content.cloneNode(true));
    const art=document.createElement('style');
    root.append(art);
    const shell=document.createElement('div');
    shell.className='shell';
    root.append(shell);
    shell.innerHTML=`
      <div class="top"><div class="bar">
        <div class="brand">${brand}</div>
        <button class="back" data-action="back">${icon('back')}一覧</button>
        <div><div class="eyebrow">消しゴム落とし</div><h1>出撃選手名鑑</h1></div>
        <div class="edition"><b>${list.length}</b> 選手<br>${groups.length} 分類</div>
        ${game?`<div class="fixedview">${dim}D</div><button aria-label="名鑑を閉じる" class="close" data-action="close">${icon('close')}</button>`:
          `<div class="versions" aria-label="ゲームの種類"><button data-dim="2">${icon('flat')}2D</button><button data-dim="3">${icon('cube')}3D</button></div>`}
      </div></div>
      <div class="split">
        <section class="catalog" aria-label="選手一覧">
          <div class="filters">
            <label class="lookup">${icon('search')}<input aria-label="選手を検索" type="search" placeholder="選手名・番号で検索" autocomplete="off"></label>
            <select id="category" aria-label="分類">${option(-1,'すべての分類')+groups.map((g,i)=>option(i,g)).join('')}</select>
            <select id="order" aria-label="並び順">${['おすすめ順','名鑑番号順','進んだ順','押した順','重い順','軽い順','反発が高い順','滑りやすい順'].map((label,i)=>option(i,label)).join('')}</select>
          </div>
          <div class="tabs">${Object.entries(labels).map(([k,l])=>`<button data-filter="${k}">${k==='fav'?icon('star'):''}${l}</button>`).join('')}</div>
          <div class="tally" aria-live="polite"></div><div class="pin" hidden></div>
          <div class="grid"></div>
        </section>
        <section class="profile" aria-label="選手の詳細">
          <div class="bio"></div>
          <div class="bottom">
            ${game?`<label class="place">交代する枠<select id="place">${placeList}</select></label>`:''}
            <div class="row"><button class="outline" data-action="compare"></button>
            ${game?'<button class="outline" data-action="choose">編成に入れる</button>':''}</div>
            ${game?`<button class="go" data-action="launch">この選手で出撃 ${icon('go')}</button>`:'<a class="go"></a>'}
          </div>
        </section>
      </div>`;
    const search=$('input'), group=$('#category'), order=$('#order'),grid=$('.grid'),bio=$('.bio');
    if(game) $('#place').value=place;
    const is = (p,k) => ({
      all:true,fav:favorites.has(p.id),tofu:kind(p,dim)==='tofu',mag:p.magnet>0,
      off:offset(p),mark:!!marks(p,dim),glide:p.drag<=.65
    })[k];
    function sync() {
      if(game) return;
      try{
        const u=new URL(location.href);
        u.searchParams.set('id',current);u.searchParams.set('view',dim);
        if(pin===null) u.searchParams.delete('vs');else u.searchParams.set('vs',pin);
        history.replaceState(null,'',u.href);
      }catch{}
    }
    function setDim(d) {
      dim=d;
      art.textContent='.photo{background-image:url("'+document.getElementById('portraits'+d).src+'")}';
      root.querySelectorAll('[data-dim]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.dim===dim));
      scores=list.map(p=>values(p,dim));
      renderList(true);
      detail();
      if(!mobile.matches)$(`[data-id="${current}"]`)?.scrollIntoView({block:'nearest'});
    }
    const thumbs=new IntersectionObserver(rows=>{
      for(const {isIntersecting,target} of rows)if(isIntersecting){
        target.style.background='url("'+Sushi.url(+target.dataset.recipe)+'") center/contain no-repeat';
        thumbs.unobserve(target)
      }
    },{root:grid,rootMargin:'140px'});
    function renderList(reset=false,selectFirst=false) {
      thumbs.disconnect();
      const needle=normalize(search.value.trim()), g=+group.value, sort=+order.value;
      show=first.filter(id=>{
        const p=byId(id);
        if(!is(p,filter) || (g!==-1&&p.group!==g)) return false;
        if(!needle) return true;
        if(/^#?\d+$/.test(needle))return (id+1)===Number(needle.replace('#','')) || normalize(p.name).includes(needle);
        if(p.sushi&&Sushi.matches(p.sushi,search.value))return true;
        const terms=[p.name,groups[p.group],p.trait||'',aliases[id]||'',...Object.keys(labels).slice(2).filter(k=>is(p,k)).map(k=>labels[k])];
        return terms.some(t=>normalize(t).includes(needle));
      });
      const f=[0,0,3,4,0,0,1,2][sort];
      if(sort===1)show.sort((a,b)=>a-b);
      else if(sort>1)show.sort((a,b)=>(scores[b][f]-scores[a][f])*(sort===5?-1:1)||a-b);
      if(selectFirst && show.length && (!show.includes(current)||sort>1)) current=show[0];
      root.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.filter===filter));
      const resettable=filter!=='all'||g!==-1||sort||needle;
      $('.tally').innerHTML=`<b>${show.length}</b> / ${list.length} 選手 ${resettable?'<button data-action="clear">条件をリセット</button>':''}`;
      $('.pin').hidden=pin===null;
      if(pin!==null)$('.pin').innerHTML=`${portrait(pin)}<span>比較元　${byId(pin).name}</span><button data-action="unpin">解除</button>`;
      grid.innerHTML=show.map(id=>{
        const p=byId(id);
        const badge=sort>1?(['重さ ','反発 ','滑り ','進 ','押 '][f]+scores[id][f].toFixed(f===1||f===2?0:2)):'#'+no(id);
        return `<button class="tile" data-id="${id}" aria-label="${p.name}" aria-pressed="${current===id}" style="--tint:${tints[p.group]}">
          <span class="field"><span class="mini num">${badge}</span>${favorites.has(id)?`<span class="star">${icon('star')}</span>`:''}${p.sushi?'<i aria-hidden="true" class="photo" style="background:none" data-recipe="'+p.sushi.i+'"></i>':portrait(id)}${pin===id?'<span class="pinned">比較元</span>':''}</span>
          <span class="name">${p.name}</span></button>`;
      }).join('')||`<div class="empty"><strong>${filter==='fav'&&!favorites.size?'選手の詳細で星を押すと、ここに登録されます。':'条件に合う選手がいません。'}</strong><button class="outline" data-action="clear">全選手に戻る</button></div>`;
      grid.querySelectorAll('[data-recipe]').forEach(el=>thumbs.observe(el));
      if(reset)grid.scrollTop=0;
    }
    function detail(keepPosition=false) {
      const p=byId(current), compare=pin!==null&&pin!==current;
      const vs=compare?byId(pin):null, data=scores[current], fav=favorites.has(current);
      const stat=(i,k)=>`<div><span>${k}</span><b>${data[i].toFixed(i?0:2)}</b>${compare?`<small class="compare">${scores[pin][i].toFixed(i?0:2)}</small>`:''}</div>`;
      function record(i,label) {
        const max=Math.max(...scores.map(v=>v[i]));
        const rank=1+scores.filter(v=>v[i]>data[i]).length;
        const bar=id=>`<i class="${id===current?'a':'b'}" style="width:${100*scores[id][i]/max}%"></i>`;
        return `<div class="records"><div class="label">${label}</div><div class="track">${bar(current)}${compare?bar(pin):''}</div>
          <b>${data[i].toFixed(2)}${compare?`<em class="compare">${scores[pin][i].toFixed(2)}</em>`:''}</b><small>${rank}位</small></div>`;
      }
      const open=keepPosition&&bio.querySelector('details')?.open;
      bio.innerHTML=`
        <div class="stage" style="--tint:${tints[p.group]}">
          ${portrait(current)}
          ${typeof InspectPlayer==='undefined'?'':'<button class="inspect" data-action="inspect">'+icon('cube')+(p.sushi?'立体を見る':'立体・図面')+'</button>'}
          <div class="stamp"><b>#${no(current)}</b></div>
          <button data-action="favorite" class="fav" aria-label="お気に入り" aria-pressed="${fav}">${icon('star')}</button>
        </div>
        <div class="info">
          <div class="group">${groups[p.group]}　/　${dim}D</div>
          <h2 aria-live="polite">${p.name}</h2>
          <p class="blurb">${describe(p,dim)}</p>
          ${compare?`<div class="legend"><strong>${game?'上':'青・上'}　${p.name}</strong><span>${game?'下':'赤・下'}　${vs.name}</span></div>`:''}
          <div class="stats">${stat(0,'重さ')}${stat(1,'反発')}${stat(2,'滑り')}</div>
          <div class="bench">${dim}D 試射記録 <span>通常打ち 60%　単位／消しゴム1個分</span></div>
          ${record(3,'自分が進む')}${record(4,'相手を押す')}
          <details ${open?'open':''}><summary>数値の見方と測定条件</summary>
          <p>重さは標準の消しゴムを1、滑りは100とした目安。反発は設定値を100倍、滑りは100を抵抗値で割った数です。数値が大きいほど、重い・弾みやすい・滑りやすいことを示します。</p>
          <p>各版のゲーム内で、水平な机を広げて障害物を取り除き、横向きの選手を右へ発射。何もない場所で自分が進んだ距離と、中心を2個分離して置いた標準の消しゴムを押した距離を別々に測りました。単位は標準の消しゴムの長辺です。</p>
          <p>停止時の進行方向の変位を小数第2位に丸め、全${list.length}選手中の順位を表示。0.00には届かなかった場合も含みます。机の状態や当たり方で結果は変わります。低摩擦の絞り込みは抵抗値0.65以下です。</p></details>
        </div>`;
      if(!keepPosition){bio.scrollTop=0;$('.profile').scrollTop=0;}
      const cmp=$('[data-action="compare"]');
      cmp.innerHTML=icon('vs')+(pin===null?'この選手と比較する':compare?'比較を終了':'別の選手を選ぶ');
      if(!game){
        const a=$('.go');
        a.title='青　'+p.name+' ／ 赤　'+(vs?.name??list[0].name);
        a.href=matchLink(dim,current,vs?.id);
        a.innerHTML=(compare?dim+'Dでこの2人を対戦させる':dim+'Dで出撃')+' '+icon('go');
      }
      sync();
    }
    function listView(){
      shell.classList.remove('detail');
      const tile=$(`[data-id="${current}"]`);
      if(tile){tile.focus({preventScroll:true});tile.scrollIntoView({block:'nearest'});}
      else search.focus();
    }
    function choose(id){
      current=id;
      root.querySelectorAll('.tile').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.id===id));
      shell.classList.add('detail');
      detail();
      if(mobile.matches)$('.back').focus({preventScroll:true});
    }
    function refresh(){ renderList(true,true); detail(); }
    search.addEventListener('input',refresh);
    group.onchange=order.onchange=refresh;
    if(game)$('#place').onchange=e=>{place=+e.target.value;};
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const a=b.dataset.action;
      if(b.dataset.dim)setDim(+b.dataset.dim);
      else if(b.dataset.filter){
        filter=filter===b.dataset.filter?'all':b.dataset.filter;
        refresh();
      }
      else if(b.dataset.id!==undefined)choose(+b.dataset.id);
      else if(a==='clear'){
        group.value=-1;order.value=0;search.value='';filter='all';refresh();
      }
      else if(a==='inspect')InspectPlayer.open(root,current,show,id=>{
        if(id!==current){choose(id);if(!mobile.matches)$(`[data-id="${id}"]`)?.scrollIntoView({block:'nearest'});}
      });
      else if(a==='back')listView();
      else if(a==='favorite'){
        if(favorites.has(current))favorites.delete(current);else favorites.add(current);
        try{localStorage.setItem('keshigomu.favorite.v1',JSON.stringify([...favorites]));}catch{}
        renderList();detail(true);$('.fav').focus({preventScroll:true});
      }
      else if(a==='compare'||a==='unpin'){
        const selecting=a==='compare'&&(pin===null||pin===current);
        pin=selecting?current:null;
        renderList();detail(true);
        if(selecting)listView();
      }
      else if(a==='close')game.close();
      else if(a==='launch'||a==='choose'){
        game.close();
        game.pick(place>>2,place%4,current,a==='launch');
      }
    });
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&shell.classList.contains('detail')&&mobile.matches){
        e.preventDefault();listView();
      }else if(e.key==='Enter'&&e.target===search&&show.length) choose(show[0]);
    });
    setDim(dim);
    if(!game&&q.has('id')&&mobile.matches)choose(current);
  }
  function open(options) {
    const dialog=document.createElement('dialog');
    dialog.setAttribute('aria-label','出撃選手名鑑');
    dialog.style.cssText='margin:0;padding:0;width:100vw;height:100dvh;max-width:none;max-height:none;inset:0;border:none;border-radius:0;overflow:hidden;touch-action:auto';
    const host=document.createElement('div');
    host.style.height='100%';
    dialog.append(host);
    document.body.append(dialog);
    dialog.onclose=()=>dialog.remove();
    mount(host,{...options,close:()=>dialog.close()});
    dialog.showModal();
  }
  return {mount,open,applyLink};
})();
