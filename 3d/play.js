'use strict';
const icons = {
  sound: 'M4 9h4l5-4v14l-5-4H4z M16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M4 9h4l5-4v14l-5-4H4z M17 9l5 6m0-6-5 6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1',
  adjust: 'M3 6h7m4 0h7M3 18h3m4 0h11M3 12h12m4 0h2M10 4h4v4h-4zM6 16h4v4H6zM15 10h4v4h-4z',
  x: 'M5 5l14 14M19 5L5 19',
  tile: 'M2 9l10-6 10 6-10 6z M2 14l10 6 10-6',
  cube: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  rotate: 'M20 10a8 8 0 0 0-15-3L3 10m0-6v6h6M4 14a8 8 0 0 0 15 3l2-3m0 6v-6h-6',
  pull: 'M3 12h15M8 7l-5 5 5 5M17 8l4-4v16l-4-4z',
  hit: 'M3 9l12-6 6 12-12 6-6-12zM8 13l6-3 3 6-6 3zM3 21l4-4M2 15h2M9 22v-1',
  spin: 'M18 4l3 6-6-1M21 10A9 9 0 1 0 20 16M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6',
  case: 'M2 7h20v13H2zM8 7V4h8v3M2 12h20M8 11v3m8-3v3'
};
const icon = (k) =>
  '<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="' + icons[k] + '"/></svg>';
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
const red = () => (cfg.ai ? 'CPU' : '2P'),
  human = () => phase === 'aim' && !(active && cfg.ai),
  modal = () => !!document.querySelector('dialog[open]');
let mute = false,
  ac,
  noteTime = 0,
  winner;
function sound(k, n = 10) {
  if (mute || !ac) return;
  const g = ac.createGain(),
    wave = ac.createOscillator(),
    now = ac.currentTime;
  const [f, t, d] = {
    hit: [390, 52, 0.088],
    launch: [180, 620, 0.11],
    out: [490, 60, 0.41],
    land: [148, 45, 0.1],
    click: [750, 1090, 0.06]
  }[k];
  wave.type = k === 'hit' ? 'triangle' : 'sine';
  wave.frequency.setValueAtTime(f, now);
  wave.frequency.exponentialRampToValueAtTime(t, now + d);
  g.gain.setValueAtTime(Math.min(0.15, n * 0.009), now);
  g.gain.exponentialRampToValueAtTime(0.001, now + d);
  wave.connect(g);
  g.connect(ac.destination);
  wave.start(now);
  wave.stop(now + d + 0.02);
}
addEventListener('pointerdown', () => {
  if (!mute && window.AudioContext) {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
  }
});
$('audio').onclick = () => {
  mute = !mute;
  $('audio').innerHTML = icon(mute ? 'mute' : 'sound');
  sound('click');
};
function note(s) {
  $('toast').textContent = s;
  $('toast').style.opacity = 1;
  noteTime = 1.5;
}
let dirty = true,
  yaw,
  pitch,
  zoom,
  center,
  over = false,
  orbit = false,
  portrait,
  sx,
  sy;
const view = $('view'),
  ctx = $('overlay').getContext('2d'),
  ray = new T.Raycaster();
function resetCamera() {
  portrait = innerWidth < innerHeight * 0.82;
  yaw = portrait ? -PI / 2 + 0.048 : 0.105;
  pitch = portrait ? 1.05 : 0.805;
  zoom = 1;
  center = V();
  over = false;
  orbit = false;
  cameraFit();
}
let cameraRevision = 0;
function cameraFit() {
  cameraRevision++;
  dirty = true;
  const top = sy <= 500 ? 39 : sx <= 740 ? 161 : 78,
    bottom = sy <= 500 ? 113 : 153;
  center = zoom === 1 ? V() : chosen.out ? center : pos(chosen);
  center.y = 0;
  const dir = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const corners = [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => V(i * W * 0.5, 0, j * D * 0.5).applyQuaternion(stage.quaternion))
  );
  cam.clearViewOffset();
  cam.aspect = sx / sy;
  cam.fov = portrait ? 26 : 31;
  cam.updateProjectionMatrix();
  const size = Math.max(0.23, (sy - top - bottom) / sy),
    margin = sy < 500 ? 0.847 : 0.957;
  let lo = 1,
    hi = W * 7;
  for (let i = 0; i < 19; i++) {
    const a = (lo + hi) / 2;
    cam.position.copy(dir).multiplyScalar(a);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    const points = corners.map((p) => p.clone().project(cam)),
      height = Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y));
    if (points.every((p) => Math.abs(p.x) < margin) && height < 2 * size) hi = a;
    else lo = a;
  }
  const ys = corners.map((p) => p.clone().project(cam).y),
    shift = (sy * (Math.min(...ys) + Math.max(...ys))) / 4;
  cam.position
    .copy(dir)
    .multiplyScalar(hi / zoom)
    .add(center);
  cam.lookAt(center);
  cam.updateMatrixWorld();
  cam.setViewOffset(sx, sy, 0, -(top - bottom) / 2 - shift / zoom, sx, sy);
  $('camera').innerHTML = icon(over ? 'cube' : 'tile') + (over ? '低め' : pitch < 0.54 ? '斜め' : '真上');
  $('orbit').classList.toggle('on', orbit);
  $('closer').disabled = zoom >= cfg.scale * 2.9;
  $('farther').disabled = zoom <= 1;
}
function sizeView() {
  sx = innerWidth;
  sy = innerHeight;
  const scale = Math.min(devicePixelRatio || 1, 1.65);
  renderer.setPixelRatio(scale);
  renderer.setSize(sx, sy, false);
  $('overlay').width = sx * scale;
  $('overlay').height = sy * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
function screen(v) {
  const p = vec(v).applyQuaternion(stage.quaternion).project(cam);
  return { x: ((1 + p.x) * sx) / 2, y: ((1 - p.y) * sy) / 2 };
}
function aimRay(a) {
  ray.setFromCamera({ x: (a.x / sx) * 2 - 1, y: 1 - (a.y / sy) * 2 }, cam);
  return ray;
}
function floorAt(a, y = 0) {
  const r = aimRay(a)
    .ray.clone()
    .applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(stage.quaternion.clone().invert()));
  return r.intersectPlane(new T.Plane(V(0, 1, 0), -y), V()) || V();
}
function zoomBy(k) {
  if (phase === 'done' || chosen.out) return;
  zoom = clamp(zoom * k, 1, cfg.scale * 2.9);
  cameraFit();
}
$('closer').onclick = () => zoomBy(1.46);
$('farther').onclick = () => zoomBy(1 / 1.46);
$('camera').onclick = () => {
  const low = over;
  over = !over && pitch >= 0.54;
  pitch = over ? PI / 2 - 0.0001 : low ? (portrait ? 0.48 : 0.39) : portrait ? 1.05 : 0.805;
  yaw = portrait ? -PI / 2 : over ? 0 : low ? -0.22 : 0.105;
  zoom = 1;
  orbit = false;
  cameraFit();
  refresh();
};
$('orbit').onclick = () => {
  orbit = !orbit;
  cameraFit();
  refresh();
};
view.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.16 : 1 / 1.16);
  },
  { passive: false }
);
view.oncontextmenu = (e) => e.preventDefault();
const asOption = (v, label) => '<option value="' + v + '">' + label + '</option>';
$('arena').innerHTML = maps.map((m) => asOption(m.id, m.name)).join('');
$('size').innerHTML = [1, 1.5, 2, 3, 5, 8, 12]
  .map((v) => asOption(v, v === 1 ? '標準' : '縦横 ' + v + ' 倍'))
  .join('');
$('count').innerHTML = [1, 2, 3, 4].map((v) => asOption(v, v + ' 対 ' + v)).join('');
$('allow').innerHTML = Object.entries(Skills)
  .map(
    ([id, [name]]) => '<label class="check"><input id="opt-' + id + '" type="checkbox">' + name + '</label>'
  )
  .join('');
const rosterHTML =
  '<optgroup label="おすすめ">' +
  Roster.featured.map((id) => asOption(id, Roster.list[id].name)).join('') +
  '</optgroup>' +
  [15, 11, 12, 13, 14, 8, 0, 1, 2, 3, 4, 5, 6, 7, 9, 10]
    .map(
      (i) =>
        '<optgroup label="' +
        Roster.groups[i] +
        '">' +
        Roster.list
          .filter((p) => p.group === i)
          .map((p) => asOption(p.id, p.name))
          .join('') +
        '</optgroup>'
    )
    .join('');
function settingsInfo() {
  const info = maps.find((m) => m.id === $('arena').value * 1);
  $('desc').textContent =
    info.id === 7
      ? '左右に下る二つの斜面。中央の尾根で跳ねます。'
      : info.id === 6
        ? '穴を越えるには勢いと幅が必要です。'
        : info.desc;
  const n = Number($('count').value);
  $('lineup')
    .querySelectorAll('.cols')
    .forEach((x, i) => (x.hidden = i >= n));
  $('lineup')
    .querySelectorAll('span')
    .forEach((x, i) => {
      x.textContent =
        (i % 2 ? (+$('opponent').value ? 'CPU' : '2P') : '1P') +
        '　' +
        (Math.floor(i / 2) + 1) +
        '番' +
        (i < 2 && $('rule').value === 'chief' ? '（大将）' : '');
    });
}
function selectTrait(id) {
  const p = Roster.list[id],
    desc =
      p.trait ||
      (p.id === 116
        ? '衝撃で広がり、粘る跡が残る'
        : p.group === 0
          ? '衝撃で端から欠ける'
          : p.soft > 0.7
            ? '衝撃で変形する'
            : '');
  $('traits').textContent =
    p.name + '　重さ ' + p.mass.toFixed(2) + '　反発 ' + p.bounce.toFixed(2) + '　' + desc;
  const limit = Damage.limits(p.id);
  if (limit) $('traits').textContent += '　通常打ち ' + Math.round(limit[0] * 100) + '%までひびなし';
  else if (p.group === 13) $('traits').textContent += '　全力で指＋' + Damage.handAfter(Damage.hands()[0], p, '', 1).pain;
}
$('lineup').innerHTML = Array.from(
  { length: 4 },
  (_, i) =>
    '<div class="cols">' +
    [0, 1]
      .map(
        (s) =>
          '<label style="color:var(--' +
          (s ? 'red' : 'blue') +
          ')"><span></span><select id="p' +
          s +
          i +
          '">' +
          rosterHTML +
          '</select></label>'
      )
      .join('') +
    '</div>'
).join('');
$('ironPair').onclick = () => {
  $('count').value = '2';
  $('rule').value = 'all';
  $('p00').value = $('p10').value = '167';
  $('p01').value = '11';
  $('p11').value = '12';
  $('traits').textContent = '鉄は指に注意。豆腐は強打で崩れ、白い跡に乗った駒は減速します。';
  settingsInfo();
};
$('lineup').onchange = (e) => selectTrait(+e.target.value);
for (const id of ['count', 'arena', 'opponent', 'rule']) $(id).onchange = settingsInfo;
const fields = { arena: 'map', size: 'scale', opponent: 'ai', count: 'n', rule: 'rule', goal: 'goal' };
let bookPlace = 0;
const sushiPick=document.createElement('button');
sushiPick.type='button';
sushiPick.id='pickSushi';
sushiPick.textContent='寿司を選ぶ　447種';
sushiPick.style.cssText='width:100%;min-height:36px;font-size:15px;background:#ffdcaa;color:#773023;border:1px solid #d6a970;box-shadow:none;margin:0 0 6px';
$('ironPair').after(sushiPick);
sushiPick.onclick=()=>{
  const count=+$('count').value;
  const targets=[0,1].flatMap(s=>Array.from({length:count},(_,i)=>{
    const el=$('p'+s+i),p=Roster.list[+el.value];
    return {label:(s?'赤':'青')+(i+1)+'番　'+p.name,el,place:s*4+i,i:p.sushi?.i};
  }));
  Sushi.pick({targets,place:Math.max(0,targets.findIndex(t=>t.place===bookPlace)),caption:'両軍を寿司にする',
    choose(r,t){bookPlace=t.place;t.el.value=Roster.sushiStart+r.i;selectTrait(+t.el.value);settingsInfo()},
    preset(rs){
      for(const t of targets)t.el.value=Roster.sushiStart+rs[(t.place%4)*2+(t.place>>2)].i;
      bookPlace=0;selectTrait(+$('p00').value);settingsInfo()
    }
  })
};
$('lineup').addEventListener('focusin', e => {
  if (/^p[01][0-3]$/.test(e.target.id)) bookPlace = +e.target.id[1]*4 + +e.target.id[2];
});
$('openBook').onclick = () => {
  const count = +$('count').value;
  PlayerGuide.open({
    dim: 3,
    place: bookPlace % 4 < count ? bookPlace : 0,
    teams: [0,1].map(s => Array.from({length:count}, (_,i) => +$('p'+s+i).value)),
    pick(s,i,id,launch) {
      bookPlace = s*4+i;
      $('p'+s+i).value = id;
      selectTrait(id);
      if (launch) $('applySettings').click();
      else $('p'+s+i).focus();
    }
  });
};
function settings() {
  bookPlace = 0;
  releaseAll();
  for (const [id, key] of Object.entries(fields)) $(id).value = cfg[key];
  $('pinned').checked = cfg.pinned;
  cfg.ids.forEach((arr, s) => arr.forEach((v, i) => ($('p' + s + i).value = v)));
  for (const id in Skills) $('opt-' + id).checked = cfg.allow.includes(id);
  $('traits').textContent = '';
  settingsInfo();
  $('settings').showModal();
  $('settings').querySelector('.scroll').scrollTop = 0;
}
$('setup').onclick = $('change').onclick = settings;
$('how').onclick = () => {
  releaseAll();
  $('help').showModal();
};
document.querySelectorAll('button.close').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
// Embedded previews may permit JavaScript but block form submission before
// a submit handler runs. Start the local game directly on button activation.
$('applySettings').onclick = () => {
  if (!$('settings').open) return;
  for (const [id, key] of Object.entries(fields)) cfg[key] = key === 'rule' ? $(id).value : +$(id).value;
  cfg.pinned = $('pinned').checked;
  cfg.ids = cfg.ids.map((arr, s) => arr.map((_, i) => +$('p' + s + i).value));
  cfg.allow = Object.keys(Skills).filter((id) => $('opt-' + id).checked);
  $('settings').close();
  $('result').close();
  start();
  const rule = $('rule').selectedOptions[0].textContent.split('（')[0];
  note(`${$('map').querySelector('span').textContent}　${cfg.n}対${cfg.n}　${rule}・${cfg.goal}本先取`);
};
$('again').onclick = () => {
  $('result').close();
  round++;
  start(points.some((p) => p >= cfg.goal));
};
$('result').oncancel = (e) => e.preventDefault();
function showResult() {
  const done = points.some((p) => p >= cfg.goal);
  $('result').querySelector('h2').textContent =
    winner < 0 ? '引き分け' : (winner ? red() : '1P') + (done ? ' の勝ち！' : ' が一本！');
  $('result').querySelector('p').textContent =
    desk.name + '　　1P　' + points[0] + ' − ' + points[1] + '　' + red();
  $('again').textContent = done ? 'もう一度' : '次の一本へ';
  $('result').showModal();
}
const tips = {
  pull: '自分の駒に線を重ね、飛ばす方向と逆に引く',
  hit: '自分の駒を横切るように払う。緑の輪が打点',
  spin: '駒の片端を引いて離す。反対の端が支点',
  stick: '駒を長押しして机に固定する',
  ruler: '空いた場所でドラッグして定規を置く',
  tape: '空いた場所をタップして粘着罠を置く',
  oil: '机をなぞって油を引く',
  carve: '穴の中心から外へ引く',
  bolt: '逆に引いて鉛筆の芯を発射'
};
function showDamage() {
  let next = null;
  if (human() && drag && !drag.cam) {
    const shot = action(drag);
    if (!shot.miss && (drag.special || skill === 'stick' || shot.dist >= 6))
      next = forecast(shot.hit?.o || chosen, shotPower(drag, shot));
  }
  const preview = drag?.strike?.hit?.o;
  const target = preview?.side === active ? preview : chosen;
  Condition.show(active, hands[active], broken(target), next, human() && !drag, skill, target.out);
}
function refresh() {
  showDamage();
  const team = (s) =>
    '<div class="team ' +
    (active === s ? 'turn ' : '') +
    (s ? 'last' : '') +
    '">' +
    (s ? red() : '1P') +
    '<small>残り ' +
    live(s).length +
    '</small>' +
    (cfg.goal > 1
      ? '<strong>' + '●'.repeat(points[s]) + '○'.repeat(cfg.goal - points[s]) + '</strong>'
      : '') +
    '</div>';
  $('score').innerHTML = team(0) + '<b>' + turn + ' 手目</b>' + team(1);
  $('map').querySelector('span').textContent = desk.name + (cfg.scale !== 1 ? ' ×' + cfg.scale : '');
  const manual = human();
  for (const b of document.querySelectorAll('[data-mode]')) {
    b.classList.toggle('on', b.dataset.mode === mode && !tips[skill] && canUse(skill));
    b.disabled = !manual || (hands[active].locked && skill !== 'pen');
  }
  $('kit').classList.toggle('on', !!skill || !$('tools').hidden);
  $('kit').disabled = !manual || !cfg.allow.some(canUse);
  $('kit').innerHTML =
    icon('case') + (skill && skill !== 'rest' ? (skill === 'pen' ? 'ノック ×' + clicks : Skills[skill][0]) : '技・道具');
  $('tools').innerHTML = cfg.allow
    .map(
      (k) =>
        '<button data-skill="' +
        k +
        '" ' +
        (!canUse(k) ? 'disabled' : '') +
        ' class="' +
        (skill === k ? 'on' : '') +
        '">' +
        (used[active].has(k) ? '済　' : !canUse(k) ? '回復中　' : '') +
        Skills[k][0] +
        '</button>'
    )
    .join('');
  const h = orbit
    ? 'ドラッグで見回す。もう一度回転ボタンで打法に戻る'
    : phase === 'done'
      ? '勝負あり！'
      : phase === 'moving'
        ? slow
          ? 'スロー再生中　・　離すと元の速さに戻る'
          : matchMedia('(pointer:coarse)').matches
            ? '盤面を長押しでスロー'
            : '右ドラッグで視点を回転　・　長押しでスロー'
        : !manual
          ? 'CPU が狙っています'
          : !canUse(skill)
            ? (cfg.allow.some(canUse) ? '指を休めるか、技・道具を選ぼう' : '「指を休める」で交代')
          : (tips[skill] || tips[mode]) + (skill === 'pen' ? '　駒をタップで追加ノック' : '');
  $('hint').innerHTML = (manual && !orbit ? '<b>' + (active ? '2P' : '1P') + ' の番</b>' : '') + h;
}
$('rest').onclick = () => {
  if (human() && !modal() && !drag) restTurn();
};
$('kit').onclick = () => {
  releaseAll();
  $('tools').hidden = !$('tools').hidden;
  refresh();
};
$('tools').onclick = (e) => {
  const k = e.target.dataset.skill;
  if (!k || !human() || !canUse(k)) return;
  releaseAll();
  skill = skill === k ? '' : k;
  clicks = skill === 'pen' ? 1 : 0;
  $('tools').hidden = true;
  orbit = false;
  if (skill && !tips[skill]) note(Skills[skill][1]);
  cameraFit();
  refresh();
};
for (const b of document.querySelectorAll('[data-mode]'))
  b.onclick = () => {
    releaseAll();
    mode = b.dataset.mode;
    if (tips[skill]) skill = '';
    orbit = false;
    $('tools').hidden = true;
    cameraFit();
    refresh();
  };
const pointers = new Map();
let drag = null,
  slow = false;
function releaseAll() {
  drag = null;
  slow = false;
  pointers.clear();
}
function resetInput() {
  releaseAll();
  mode = 'pull';
  skill = '';
  clicks = 0;
  $('tools').hidden = true;
}
function pick(a) {
  const r = aimRay(a);
  let pick = null,
    min = Infinity;
  for (const o of live(active)) {
    const hit = r.intersectObject(o.skin, true).find((k) => k.object.visible);
    if (hit && hit.distance < min) {
      min = hit.distance;
      pick = { o, point: stage.worldToLocal(hit.point.clone()) };
    }
  }
  if (!pick)
    for (const o of live(active)) {
      const p = screen(pos(o)),
        dist = Math.hypot(a.x - p.x, a.y - p.y);
      if (dist < Math.max(21, 20 * zoom) && dist < min) {
        min = dist;
        const at = pos(o),
          local = floorAt(a, at.y).sub(at).applyQuaternion(rot(o).invert());
        local.x = clamp(local.x, -o.w / 2, o.w / 2);
        local.z = clamp(local.z, -o.d / 2, o.d / 2);
        local.y = clamp(local.y, -o.h / 2, o.h / 2);
        pick = { o, point: local.applyQuaternion(rot(o)).add(at) };
      }
    }
  return pick;
}
function pack(e) {
  return { x: e.clientX, y: e.clientY };
}
view.onpointerdown = (e) => {
  const a = pack(e);
  view.setPointerCapture(e.pointerId);
  if (orbit || e.button === 2 || e.button === 1) {
    releaseAll();
    drag = { id: e.pointerId, a, b: a, cam: true, yaw, pitch };
    return;
  }
  if (phase === 'moving') {
    slow = true;
    refresh();
    return;
  }
  if (!human() || modal()) return;
  if (!$('tools').hidden) {
    $('tools').hidden = true;
    refresh();
    return;
  }
  if (!canUse(skill)) return;
  // A miss belongs to the previous stroke, even on an immediate retry.
  if (noteTime > 0 && /^(空振り|手前に物体)/.test($('toast').textContent)) {
    noteTime = 0;
    $('toast').style.opacity = 0;
  }
  if (drag && (mode !== 'spin' || drag.cam || skill === 'stick')) return;
  const target = pick(a),
    special = ['oil', 'ruler', 'carve', 'tape'].includes(skill);
  if (!special && target && !drag) {
    chosen = target.o;
    refresh();
  }
  if (!special && !target && (mode === 'spin' || skill === 'stick') && skill !== 'bolt') {
    note('自分の駒に触れてください');
    return;
  }
  if (drag && target?.o !== chosen) return;
  const point = target?.point || pos(chosen),
    at = pos(chosen);
  let pivot = null;
  if (mode === 'spin' && !special) {
    const v = point.clone().sub(at).applyQuaternion(rot(chosen).invert());
    const sign = v.x >= 0 ? -1 : 1;
    pivot = V(sign * chosen.w * 0.41, 0, 0)
      .applyQuaternion(rot(chosen))
      .add(at);
  }

  const q = {
    id: e.pointerId,
    a,
    b: a,
    point,
    pivot,
    start: floorAt(a),
    hold: 0,
    special,
    path: [floorAt(a)]
  };
  pointers.set(e.pointerId, q);
  if (!drag) drag = q;
};
view.onpointermove = (e) => {
  const b = pack(e);
  if (drag?.cam && drag.id === e.pointerId) {
    yaw = drag.yaw - (b.x - drag.a.x) * 0.008;
    pitch = clamp(drag.pitch + (b.y - drag.a.y) * 0.006, 0.28, 1.54);
    over = false;
    cameraFit();
    return;
  }
  const q = pointers.get(e.pointerId);
  if (!q) return;
  q.b = b;
  if (skill === 'oil' && q.path.length < 34) {
    const end = floorAt(b),
      tail = q.path.at(-1),
      dir = end.clone().sub(tail),
      n = Math.min(34 - q.path.length, Math.floor(dir.length() / 0.34));
    dir.normalize();
    for (let j = 1; j <= n; j++) {
      const p = tail.clone().addScaledVector(dir, 0.34 * j);
      if (onDesk(p.x, p.z)) q.path.push(p);
    }
  }
};
const forwardSwipe = () => mode === 'hit' && skill !== 'bolt';
function action(q) {
  const dist = Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y),
    power = clamp(dist / Math.min(173, sx * 0.285, sy * 0.26), 0, 1);
  if (dist >= 6 && !q.special && mode !== 'spin' && Damage.hitsBody(skill)) {
    if (q.lastB === q.b && q.revision === cameraRevision) return q.strike;
    q.revision = cameraRevision;
    const hit = strokeHit(q.a, q.b, forwardSwipe());
    const miss = !hit ? '空振り' : hit.o.side !== active ? '手前に物体' : '';
    q.lastB = q.b;
    return q.strike = { dist, hit, miss, power: miss ? 0 : power * hit.gain, aim: hit?.dir || V() };
  }
  q.strike = null;
  const aim = floorAt(q.b).sub(q.start);
  aim.y = 0;
  aim.normalize().multiplyScalar(forwardSwipe() ? 1 : -1);
  return { power, dist, aim };
}
function shotPower(q, shot = action(q)) {
  let power = shot.power;
  if (mode === 'spin' && !q.special)
    for (const other of pointers.values()) if (other !== q) power += action(other).power * 0.27;
  return Math.min(1.3, power);
}
function radius(q) {
  return clamp(floorAt(q.b).distanceTo(q.start), 0.72, 2.1);
}
function placeTool(q) {
  const { x, z } = q.start,
    r = skill === 'carve' ? radius(q) : skill === 'ruler' ? 1.92 : 0.78;
  if (!onDesk(x, z)) return note('机の上を選んでください');
  if (skill === 'oil') {
    for (let i = 0; i < q.path.length; i += 2) {
      const p = q.path[i];
      zone('oil', p.x, p.z, 0.52);
    }
    begin();
    return;
  }
  if (desk.id === 18 && Math.abs(x) < 4.5 + r && Math.abs(z) < 1.67 + r)
    return note('ジャンプ台から離して置いてください');
  if (
    Math.abs(x) + r > W / 2 - 0.22 ||
    Math.abs(z) + r > D / 2 - 0.22 ||
    holes.some((h) => Math.hypot(h.x - x, h.z - z) < r + h.r + 0.25) ||
    pieces.some((o) => !o.out && pos(o).distanceTo(q.start) < r + Math.hypot(o.w, o.d) / 2)
  ) {
    note('駒やふちから離れた、空いた場所に置いてください');
    return;
  }
  if (skill === 'ruler') {
    const v = floorAt(q.b).sub(q.start);
    const o = spawn({ kind: 'ruler', x, z, w: 3.65, d: 0.56, yaw: -Math.atan2(v.z, v.x) });
    o.expires = turn + 1;
  }
  if (skill === 'tape') zone('tape', x, z, 0.78).expires = turn + 1;
  if (skill === 'carve') {
    holes.push({ x, z, r });
    makeTable();
    particles(q.start, '#bf7634', 18);
  }
  begin();
}
view.onpointerup = (e) => {
  if (slow) {
    slow = false;
    refresh();
  }
  if (drag?.cam) {
    if (e.pointerId === drag.id) releaseAll();
    return;
  }
  const q = pointers.get(e.pointerId);
  if (!q || !human()) return;
  q.b = pack(e);
  const { dist, power, aim, miss, hit } = action(q);
  if (q.special) {
    releaseAll();
    placeTool(q);
    return;
  }
  if (dist < 6 || skill === 'stick') {
    if (skill === 'pen') {
      clicks = Math.min(3, clicks + 1);
      sound('click');
    }
    if (skill === 'stick') note('駒を押さえたままにしてください');
    pointers.delete(e.pointerId);
    drag = pointers.values().next().value || null;
    if (zoom > 1) cameraFit();
    refresh();
    return;
  }
  if (miss) {
    releaseAll();
    refresh();
    note(miss + '　自分の駒に線を重ねてください');
    return;
  }
  if (hit) {
    chosen = hit.o;
    shoot(chosen, aim, power, hit.point, null, true);
    return;
  }
  let pivot = q.pivot;
  if (mode === 'spin' && pointers.size >= 2) {
    const others = [...pointers.values()].filter((v) => v !== q);
    pivot = others.reduce((sum, b) => sum.add(b.point), V()).divideScalar(others.length);
    shoot(chosen, aim, shotPower(q), q.point, pivot);
    return;
  }
  shoot(chosen, aim, power, mode === 'pull' ? null : q.point, pivot);
};
view.onpointercancel = releaseAll;
addEventListener('blur', releaseAll);
addEventListener('keydown', (e) => {
  if (modal() || !human()) return;
  if (e.key === 'Escape') {
    resetInput();
    orbit = false;
    cameraFit();
    refresh();
  }
  const pick = live(active).find((o) => o.num + 1 === Number(e.key));
  if (pick) {
    chosen = pick;
    releaseAll();
    if (zoom > 1) cameraFit();
    refresh();
  }
});
function burst(v, row, w) {
  fx.push({ v: v.clone(), row, w, t: 0 });
}
function particles(v, col, n) {
  for (let i = 0; i < n; i++)
    sparks.push({ v: v.clone(), d: V(rand(-3, 3), rand(1, 6), rand(-3, 3)), t: rand(0.18, 0.61), col });
}
function px(v) {
  const p = screen(v),
    a = screen(vec(v).add(V(Math.cos(yaw), 0, -Math.sin(yaw))));
  return Math.abs(a.x - p.x);
}
function stroke(points, color, width, dash = []) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
}
function arc(v, r, c, w = 2, phase = 0, segments = 1) {
  for (let j = 0; j < segments; j++) {
    const pts = [];
    for (let i = 0; i <= 32; i++) {
      const a = ((j + (i / 32) * (segments > 1 ? 0.78 : 1)) * TAU) / segments + phase;
      pts.push(screen(v.clone().add(V(Math.sin(a) * r, 0.04, Math.cos(a) * r))));
    }
    stroke(pts, c, w);
  }
}
function tag(p, caption, color, small = false) {
  const size = small ? 11 : sx < 550 ? 12 : 14;
  ctx.font = 'bold ' + size + 'px Arial,"Noto Sans JP",sans-serif';
  const w = ctx.measureText(caption).width + size * 1.27,
    h = size + 10;
  let x = clamp(p.x, w / 2 + 2, sx - w / 2 - 2),
    y = p.y;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h, w, h, 6);
  ctx.moveTo(x - 5, y - 0.6);
  ctx.lineTo(x, y + 5);
  ctx.lineTo(x + 5, y - 0.6);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'white';
  ctx.fillText(caption, x, y - h * 0.49);
}
function flame(v, r) {
  const p = screen(v),
    s = px(v) * r;
  ctx.save();
  ctx.translate(p.x, p.y);
  const gr = ctx.createRadialGradient(0, -s * 0.45, 0, 0, -s * 0.4, s * 1.3);
  gr.addColorStop(0, '#ffda40bc');
  gr.addColorStop(1, '#ff570000');
  ctx.fillStyle = gr;
  ctx.fillRect(-s * 1.5, -s * 2, s * 3, s * 3);
  for (let i = 0; i < 10; i++) {
    const t = clock * 7 + i * 5.37,
      x = s * (i * 0.16 - 0.73),
      h = s * (0.86 + 0.41 * Math.sin(t)),
      w = s * 0.27;
    ctx.fillStyle = i % 2 ? '#ff721ddf' : '#ff390edf';
    ctx.beginPath();
    ctx.moveTo(x - w, 0);
    ctx.bezierCurveTo(x - w * 1.7, -h * 0.46, x + w * 0.6, -h * 0.57, x + w * Math.cos(t), -h * 1.19);
    ctx.bezierCurveTo(x + w * 1.67, -h * 0.4, x + 1.7 * w, h * 0.28, x - w, 0);
    ctx.fill();
    ctx.fillStyle = '#ffed72';
    ctx.beginPath();
    ctx.ellipse(x, -h * 0.24, w * 0.48, h * 0.36, 0.18, 0, TAU);
    ctx.fill();
    ctx.fillRect(x + w * Math.sin(t), -s * (0.9 + ((clock + i * 0.17) % 1.3)), 2.6, 2.6);
  }
  ctx.restore();
}
function renderOverlay(delta) {
  ctx.clearRect(0, 0, sx, sy);
  for (const q of zones.concat(trail))
    if (q.flame > 0) flame(V(q.x, height(q.x), q.z), Math.min(1.43, q.a * 0.74));
  for (const o of pieces)
    if (!o.out) {
      const v = pos(o),
        p = screen(v),
        s = px(v),
        main = o === chosen && phase === 'aim';
      if (o.wet) {
        ctx.fillStyle = '#43cafecc';
        for (let i = 0; i < 8; i++) {
          const t = i * 71.19 + o.num;
          ctx.beginPath();
          ctx.ellipse(
            p.x + s * o.w * 0.37 * Math.cos(t),
            p.y + s * (Math.sin(t) * 0.22 - 0.21),
            2.2,
            3.3,
            0.4,
            0,
            TAU
          );
          ctx.fill();
        }
      }
      if (o.fire) flame(v, 0.87);
      if (o.p?.model === 'magnet') {
        for (let j of [-1, 1]) {
          const a = V(j * o.w * 0.38, 0.02, 0)
            .applyQuaternion(rot(o))
            .add(v);
          arc(a, 0.67 + 0.22 * Math.sin(clock * 4), j > 0 ? '#ed403eab' : '#1b8cffab', 1.5, clock, 5);
        }
      }
      if (o.side < 0) continue;
      if (main) {
        const at = V(v.x, height(v.x), v.z),
          r = Math.hypot(o.w, o.d) * 0.585;
        arc(at, r, '#17589760', 5, clock * 0.56, 5);
        arc(at, r, '#fffadc', 2.8, clock * 0.56, 5);
        if (mode === 'spin')
          for (const sign of [-1, 1]) {
            const a = screen(
              V(sign * o.w * 0.41, o.h * 0.51, 0)
                .applyQuaternion(rot(o))
                .add(v)
            );
            ctx.beginPath();
            ctx.arc(a.x, a.y, 6.1, 0, TAU);
            ctx.fillStyle = '#ffdc54';
            ctx.fill();
            ctx.strokeStyle = '#263150';
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
      }
      let text = o.side ? red() : '1P';
      if (cfg.n > 1) text += ' ' + (o.num === 0 && cfg.rule === 'chief' ? '将' : o.num + 1);
      if (o.anchored) text += ' 固定';
      if (o.wet) text += ' 濡';
      else if (o.fire) text += ' 燃焼';
      else if (o.heat) text += ' 熱';
      else if (o.oil) text += ' 油';
      else if (o.stick) text += ' 粘';
      if (Damage.percent(broken(o))) text += ' 破損' + Damage.percent(broken(o)) + '%';
      if (p.x >= 0 && p.x < sx && p.y >= 0 && p.y < sy) {
        tag(
          {
            x: p.x,
            y: p.y - Math.max(14, (o.h * 0.55 * Math.cos(pitch) + o.d * 0.43 * Math.sin(pitch)) * s) - 9
          },
          text,
          o.side ? '#df343c' : '#076bdd',
          cfg.n >= 3 && !main
        );
      } else if (zoom > 1) {
        const a = Math.atan2(p.y - sy / 2, p.x - sx / 2),
          f = Math.min((sx * 0.5 - 40) / Math.abs(Math.cos(a)), (sy * 0.5 - 119) / Math.abs(Math.sin(a)));
        tag(
          { x: sx / 2 + Math.cos(a) * f, y: sy / 2 + Math.sin(a) * f },
          text + ' ' + ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round((a * 4) / PI) + 8) % 8],
          o.side ? '#e34136' : '#1264cf',
          true
        );
      }
    }
  if (drag && !drag.cam) {
    for (const q of pointers.values()) {
      const shot = action(q);
      const { dist, hit, miss } = shot;
      if (q.special) {
        if (skill === 'oil') stroke(q.path.map(screen), '#3b27578a', px(q.start) * 0.88);
        else if (skill === 'ruler') {
          const u = floorAt(q.b).sub(q.start).normalize().multiplyScalar(1.82);
          stroke(
            [screen(q.start.clone().sub(u)), screen(q.start.clone().add(u))],
            '#fff8b8af',
            px(q.start) * 0.54
          );
        } else arc(q.start, skill === 'carve' ? radius(q) : 0.78, 'white', 3);
      } else if (skill === 'stick') {
        arc(pos(chosen), q.hold * 1.52, '#ffdf43', 6);
      } else {
        if (q.pivot) {
          const p = screen(q.pivot);
          tag({ x: p.x, y: p.y - 12 }, '支点', '#1c4556', true);
        }
        const power = shotPower(q, shot), armed = dist >= 6;
        const danger = armed && !miss && Damage.retired(forecast(hit?.o || chosen, power).damage);
        DragGuide.draw(ctx, q.a, q.b, forwardSwipe(), power, armed, danger, {miss, point:hit?.pixel});
        if (armed) {
          // Offset the label to the side of a vertical swipe and above a horizontal one.
          const a = (q.a.x + q.b.x) / 2, b = (q.a.y + q.b.y) / 2;
          const steep = Math.abs(q.a.y - q.b.y) > Math.abs(q.a.x - q.b.x);
          const offset = danger ? 95 : 46;
          const x = steep ? a + (a < sx / 2 ? offset : -offset) : a;
          const y = clamp(b + (steep ? 10 : -20), 36, sy - 12);
          const label = miss || Math.round(power * 100) + '%' + (danger ? '　離すと破壊' : '');
          tag({ x, y }, label, danger ? '#b6292c' : miss ? '#475a69' : '#172c41', !danger);
        }
      }
    }
  }
  for (const f of fx) {
    const p = screen(f.v),
      w = px(f.v) * f.w,
      row = Math.floor(f.t * 39);
    if (row < 16)
      ctx.drawImage($('effects'), row * 128, f.row * 128, 128, 128, p.x - w / 2, p.y - w / 2, w, w);
    f.t += delta;
  }
  fx = fx.filter((f) => f.t < 0.41);
  for (const f of sparks) {
    f.t -= delta;
    f.d.y -= 19 * delta;
    f.v.addScaledVector(f.d, delta);
    const p = screen(f.v);
    ctx.fillStyle = f.col;
    ctx.fillRect(p.x, p.y, 4, 4);
  }
  sparks = sparks.filter((f) => f.t > 0);
}
let last,
  acc = 0;
function frame(t) {
  const delta = clamp((t - (last ?? t)) / 1000, 0, 0.096);
  last = t;
  if (!modal()) {
    clock += delta;
    if (noteTime > 0 && (noteTime -= delta) <= 0) $('toast').style.opacity = 0;
    if (phase === 'moving') {
      dirty = true;
      acc += delta * (slow ? 0.26 : 1);
      while (acc >= dt && phase === 'moving') {
        step();
        acc -= dt;
      }
      if (zoom > 1 && phase === 'moving' && !chosen.out) {
        const v = pos(chosen);
        v.y = 0;
        const move = v.sub(center).multiplyScalar(0.16);
        center.add(move);
        cam.position.add(move);
        cam.updateMatrixWorld();
      }
    } else if (phase === 'aim') {
      acc = 0;
      if (!human() && (aiTime -= delta) < 0) cpu();
      if (skill === 'stick' && drag && !drag.cam && (drag.hold += delta) > 0.69) {
        chosen.b.setBodyType(R.RigidBodyType.Fixed, true);
        chosen.anchored = true;
        burst(pos(chosen), 3, 2.37);
        begin();
      }
    } else if ((endTime -= delta) <= 0) showResult();
    if (human() && skill === 'pen' && drag && !drag.cam && !action(drag).miss) {
      const dir = action(drag).aim;
      if (dir.lengthSq() < 0.1) dir.set(active ? -1 : 1, 0, 0);
      penModel.visible = true;
      penModel.position.copy(action(drag).hit?.point || drag.point).addScaledVector(dir, -0.11);
      penModel.position.y += 0.08;
      penModel.rotation.order = 'YXZ';
      penModel.rotation.set(0, -Math.atan2(dir.z, dir.x), -0.19);
      penModel.userData.knob.position.y = -3.72 + clicks * 0.058;
      dirty = true;
    } else if (penModel.visible) {
      penModel.visible = false;
      dirty = true;
    }
    if (dirty) {
      renderer.render(scene, cam);
      dirty = false;
    }
    showDamage();
    renderOverlay(slow ? delta * 0.26 : delta);
  }
  requestAnimationFrame(frame);
}
(async () => {
  try {
    await Promise.all([R.init(), $('effects').decode()]);
    PlayerGuide.applyLink(cfg.ids);
    init3D();
    sizeView();
    start();
    $('loading').hidden = true;
    addEventListener('resize', () => {
      releaseAll();
      sizeView();
      resetCamera();
      refresh();
    });
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    $('loading').textContent =
      '起動できませんでした。WebGL 2 と WebAssembly が使えるブラウザで開いてください。 ' + e.message;
  }
})();
