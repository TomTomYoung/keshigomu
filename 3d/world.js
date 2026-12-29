'use strict';
const dt = 1 / 120,
  U = 0.014,
  tableScale = 0.0176;
const studio = {
  id: 17,
  name: '放課後の机',
  desc: '鉛筆や定規も動きます。相手を机の外へ弾き出しましょう。',
  w: 1000,
  h: 620,
  friction: 1,
  zones: [],
  holes: [],
  blocks: [
    { kind: 'pencil', x: 297, y: 116, a: -0.28, hx: 146, hy: 12 },
    { kind: 'sharpener', x: 624, y: 96, a: 0.24, hx: 49, hy: 39 },
    { kind: 'ruler', x: 577, y: 512, a: -0.12, hx: 155, hy: 22 },
    { kind: 'clip', x: 240, y: 467, a: 0.42, hx: 42, hy: 31 },
    { kind: 'cap', x: 845, y: 419, a: 0, hx: 34, hy: 34 }
  ]
};
const runway = {
  id: 18,
  name: 'ジャンプ台',
  desc: '矢印の坂を駆け上がって中央の穴を越えよう。弱いと届かず、強いと机の外へ。',
  w: 1200,
  h: 744,
  friction: 0.96,
  zones: [],
  holes: [{ x: 600, y: 372, r: 75 }],
  blocks: [
    { kind: 'pencil', x: 450, y: 151, a: 0.21, hx: 133, hy: 12 },
    { kind: 'roll', x: 801, y: 554, a: 0, hx: 49, hy: 49 }
  ]
};
const maps = [studio, runway, ...Arenas];
const props = {
  case: [0.77, 2.8, 0.8],
  pencil: [0.34, 0.37, 0.39],
  ruler: [0.133, 0.47, 0.51],
  cap: [0.48, 0.25, 0.27],
  sharpener: [0.67, 0.89, 0.64],
  clip: [0.34, 0.34, 0.58],
  roll: [0.58, 0.62, 0.47],
  bumper: [0.84, 0, 1],
  bolt: [0.23, 0.29, 0.4],
  crumb: [0.25, 0.09, 0.92]
};
const cfg = {
  map: 17,
  scale: 1,
  ai: 2,
  n: 1,
  goal: 1,
  rule: 'all',
  pinned: false,
  ids: [
    [0, 116, 11, 178],
    [0, 84, 172, 159]
  ],
  allow: Object.keys(Skills)
};
let penModel,
  scene,
  renderer,
  cam,
  stage,
  ground,
  world,
  queue,
  sun,
  desk,
  W,
  D,
  holes,
  zones,
  pieces,
  byBody,
  trail,
  fx,
  sparks,
  shade,
  clock = 0,
  round = 0,
  active = 0,
  chosen,
  turn = 1,
  points = [0, 0],
  used,
  hands,
  mode = 'pull',
  skill = '',
  clicks = 0,
  phase = 'aim',
  endTime = 0,
  playTime = 0,
  quiet = 0,
  aiTime = 0,
  penalty = 0;
const quat = (axis, a) => new T.Quaternion().setFromAxisAngle(axis, a),
  turnQ = (a) => quat(V(0, 1, 0), a),
  rot = (o) => new T.Quaternion().copy(o.b.rotation()),
  pos = (o) => vec(o.b.translation()),
  live = (side) => pieces.filter((o) => !o.out && o.side === side),
  height = (x) => (desk.id === 7 ? -Math.abs(x) * 0.08 : 0);
function init3D() {
  renderer = new T.WebGLRenderer({
    canvas: $('view'),
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  cam = new T.PerspectiveCamera(33, 1, 0.1, 2800);
  shade = paint(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 15, 48, 48, 48);
    g.addColorStop(0, '#160e16af');
    g.addColorStop(0.64, '#30181166');
    g.addColorStop(1, '#22141600');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  shade.shared = true;
}
function makeTable() {
  if (ground) {
    dispose(ground);
    world.removeRigidBody(ground.body);
  }
  ground = group(stage);
  const geo = tablet(ground, W, D, holes, desk.id === 4, desk.id === 7);
  const base = (ground.body = world.createRigidBody(R.RigidBodyDesc.fixed()));
  function add(x, y, ang, w) {
    world.createCollider(
      R.ColliderDesc.cuboid(w / 2, 0.28, D / 2)
        .setTranslation(x, y, 0)
        .setRotation(quat(V(0, 0, 1), ang))
        .setFriction(0.55)
        .setRestitution(0.017)
        .setRestitutionCombineRule(R.CoefficientCombineRule.Min),
      base
    );
  }
  if (holes.length) {
    const v = geo.attributes.position,
      idx = new Uint32Array(v.count);
    for (let j = 0; j < v.count; j++) idx[j] = j;
    world.createCollider(
      R.ColliderDesc.trimesh(v.array, idx)
        .setFriction(0.55)
        .setRestitution(0.01)
        .setRestitutionCombineRule(R.CoefficientCombineRule.Min),
      base
    );
  } else if (desk.id === 7) {
    for (const s of [-1, 1]) add((s * W) / 4, -0.28 - W * 0.02, -s * Math.atan(0.08), (W / 2) * 1.0032);
  } else add(0, -0.28, 0, W);
}
function start(fresh = true) {
  if (world) {
    world.free();
    queue.free();
    sun.shadow.dispose();
    dispose(scene);
  }
  world = new R.World(V(deskSlope(), -31, 0));
  world.timestep = dt;
  world.maxCcdSubsteps = 4;
  world.numSolverIterations = 7;
  queue = new R.EventQueue(true);
  pieces = [];
  byBody = new Map();
  fx = [];
  sparks = [];
  trail = [];
  zones = [];
  holes = [];
  ground = null;
  desk = maps.find((s) => s.id === cfg.map);
  W = desk.w * tableScale * cfg.scale;
  D = desk.h * tableScale * cfg.scale;
  scene = new T.Scene();
  scene.background = new T.Color('#9f876c');
  scene.fog = new T.FogExp2(0xb6ad97, 0.0062 / cfg.scale);
  stage = group(scene);
  penModel = group(stage);
  const barrel = group(penModel);
  barrel.rotation.z = -PI / 2;
  cyl(barrel, 0.123, 2.98, '#fffbef', 0, -2.01, 0, 20);
  cyl(barrel, 0.126, 0.99, '#0b526b', 0, -1.02, 0, 18);
  cyl(barrel, 0.123, 0.41, '#a8b4bc', 0, -0.32, 0, 18, 0.032);
  cyl(barrel, 0.025, 0.12, '#191c32', 0, -0.06, 0, 10);
  const button = cyl(barrel, 0.089, 0.35, '#ee5e33', 0, -3.65, 0, 16);
  box(barrel, 0.084, 1.24, 0.04, '#246c9b', -0.147, -2.82, 0.01, 0.02);
  penModel.userData.knob = button;
  penModel.visible = false;
  if (deskSlope()) stage.rotation.z = -Math.atan(deskSlope() / 31);
  scene.add(new T.HemisphereLight(0xfff8ec, 0xbaaab2, 1.72));
  sun = new T.DirectionalLight(0xfff0d6, 2.03);
  sun.position.set(-W * 0.56, W * 0.94, -W * 0.48);
  sun.castShadow = true;
  const s = W * 0.65;
  Object.assign(sun.shadow.camera, { left: -s, right: s, bottom: -s, top: s, near: 0.2, far: W * 3 });
  const n = innerWidth < 900 ? 1024 : 1536;
  sun.shadow.mapSize.set(n, n);
  sun.shadow.bias = -0.00019;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3;
  scene.add(sun);
  decor(scene, W, D);
  const scaled = (v, l) => v / l,
    tx = (x) => (scaled(x, desk.w) - 0.5) * W,
    tz = (z) => (scaled(z, desk.h) - 0.5) * D;
  for (const q of desk.holes)
    holes.push({ x: tx(q.x), z: tz(q.y), r: q.r * 0.022 * (desk.id === 18 ? 1 : Math.sqrt(cfg.scale)) });
  makeTable();
  if (desk.id === 18) {
    ramp(-1);
    ramp(1);
  }
  for (const q of desk.zones)
    zone(q.type, tx(q.x), tz(q.y), q.rx * tableScale * cfg.scale, q.ry * tableScale * cfg.scale);
  for (const q of desk.blocks)
    spawn({
      kind: q.kind,
      x: tx(q.x),
      z: tz(q.y),
      yaw: -q.a,
      w: q.hx * 0.03,
      d: q.hy * 0.03,
      fixed: cfg.pinned || q.kind === 'bumper'
    });
  if (cfg.map === 17 && cfg.scale >= 2) {
    for (let i = 1; i < cfg.scale; i++)
      for (let s of [-1, 1]) {
        spawn({
          kind: i % 2 ? 'pencil' : 'roll',
          x: W * (i / cfg.scale - 0.5),
          z: s * D * 0.229,
          yaw: 0.63 * s * i,
          w: i % 2 ? 4 : 1.42,
          d: i % 2 ? 0.36 : 1.42,
          fixed: cfg.pinned
        });
      }
  }
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < cfg.n; i++) {
      const k = side ? 1 : -1,
        z = cfg.n === 1 ? -k * 0.16 : (i - (cfg.n - 1) / 2) * Math.min(4, (D * 0.75) / (cfg.n - 1)),
        x = k * (cfg.n > 1 ? 0.336 : 0.267) * W;
      spawn({ x, z, p: Roster.list[cfg.ids[side][i]], side, num: i, yaw: k * 0.085 });
    }
  // Place loose stationery away from occupied spawn lanes in team matches.
  if (cfg.n > 1) {
    const blockers = pieces.filter((o) => o.side >= 0);
    for (const o of pieces.filter((o) => o.side < 0)) {
      const v = pos(o),
        valid = (x, z) =>
          !blockers.some((b) => {
            const at = pos(b);
            return (
              Math.abs(x - at.x) < (o.w + b.w) * 0.5 + 0.13 && Math.abs(z - at.z) < (o.d + b.d) * 0.5 + 0.19
            );
          });
      if (!valid(v.x, v.z)) {
        const opts = [];
        for (let i = 1; i < 21; i++)
          for (let j = 1; j < 14; j++) {
            const x = W * (i / 22 - 0.5),
              z = D * (j / 14 - 0.5);
            if (
              Math.abs(x) + o.w / 2 < W / 2 - 0.2 &&
              Math.abs(z) + o.d / 2 < D / 2 - 0.2 &&
              valid(x, z) &&
              onDesk(x, z) &&
              !pieces.some(
                (b) =>
                  b !== o &&
                  b.side < 0 &&
                  Math.abs(pos(b).x - x) < (o.w + b.w) * 0.5 &&
                  Math.abs(pos(b).z - z) < (o.d + b.d) * 0.5
              )
            )
              opts.push({ x, z, r: Math.hypot(x - v.x, z - v.z) });
          }
        if (opts.length) {
          const { x, z } = opts.sort((a, b) => a.r - b.r)[0];
          o.b.setTranslation(V(x, height(x) + o.h * 0.5 + 0.006, z), true);
          sync(o);
        }
      }
    }
  }
  noteTime = 0;
  $('toast').style.opacity = 0;
  if (fresh) {
    points = [0, 0];
    round = 0;
  }
  turn = 1;
  active = round % 2;
  chosen = live(active)[0];
  used = [new Set(), new Set()];
  hands = Damage.hands();
  phase = 'aim';
  resetInput();
  resetCamera();
  refresh();
  aiTime = 1.12;
}
function deskSlope() {
  return cfg.map === 2 ? 4.15 : cfg.map === 8 ? -3.4 : 0;
}
function zone(kind, x, z, a, b = a) {
  const q = { kind, x, z, a, b, flame: kind === 'fire' ? Infinity : 0 };
  zones.push(q);
  puddle(stage, q);
  q.mesh.position.y += height(x);
  if (kind === 'fire') {
    const light = new T.PointLight(0xff671c, 4, 5);
    light.position.set(x, 0.81, z);
    stage.add(light);
    q.light = light;
  }
  return q;
}
function spawn({
  x,
  z,
  p = null,
  side = -1,
  num = -1,
  kind = 'player',
  w,
  d,
  h,
  yaw = 0,
  fixed = false,
  y,
  mass
}) {
  const id = p?.id,
    round = (p?.r && (p.section||Sections[id])[0] === (p.section||Sections[id])[2]) || ['bumper', 'roll', 'cap'].includes(kind),
    sphere = id === 162 || (id >= 134 && id <= 145);
  const tofu = id === 8 || (id >= 11 && id <= 16) || (id >= 21 && id <= 25),
    pud = id >= 84 && id <= 89,
    gel = pud || [2, 53, 58, 111, 116].includes(id) || p?.model === 'rubber';
  if (p) {
    [w,h,d] = (p.section||Sections[id]).slice(0,3).map(mm => mm / 20);
    mass = p.mass;
  } else {
    h = h || props[kind][0];
    mass = mass || props[kind][1];
  }
  const friction = clamp(p ? p.drag * 0.53 : props[kind][2], 0.095, 1.29),
    bounce = p?.bounce ?? (kind === 'bumper' ? 1.22 : kind === 'crumb' ? 0.05 : 0.58);
  const root = group(stage),
    skin = group(root),
    o = {
      root,
      skin,
      w,
      h,
      d,
      side,
      num,
      p,
      kind,
      round,
      sphere,
      tofu,
      pud,
      gel,
      fixed,
      mass,
      friction,
      bounce,
      cells: [],
      cols: [],
      deform: V(),
      rate: V(),
      strain: 0,
      wet: 0,
      fire: 0,
      heat: 0,
      oil: 0,
      stick: 0,
      life: 1,
      cracks: 0,
      scale: 1,
      infl: 0,
      mag: p?.magnet || { clip: 1.2, sharpener: 0.4 }[kind] || 0,
      metal: p?.group === 13 || kind === 'clip' || id === 175,
      anchored: false,
      trail: null
    };
  const rotation = turnQ(yaw);
  if (desk.id === 7) rotation.premultiply(quat(V(0, 0, 1), -Math.sign(x) * Math.atan(0.08)));
  let desc = (fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic())
    .setTranslation(x, y ?? height(x) + h * 0.5 + 0.006, z)
    .setRotation(rotation);
  const body = (o.b = world.createRigidBody(
    desc
      .setLinearDamping(0.065)
      .setAngularDamping(sphere ? 0.74 : 1.34)
      .setCcdEnabled(!fixed)
  ));
  function collider(t, m = mass) {
    const a = world.createCollider(
      t
        .setFriction(friction)
        .setMass(m || 1)
        .setRestitution(bounce)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
      body
    );
    o.cols.push(a);
    return a;
  }
  const organic = p && !tofu && !sphere && !gel && id>0 && (id<148 || p.sushi);
  if (organic) {
    const solid = toy(o);
    // Use supporting vertices of the rendered surface. Holes and very small recesses
    // remain visual details within the convex envelope. Keep original points for burning.
    o.support = PlayerSolids.support(solid);
    // Smooth the small ridges of the rice grains at the desk contact. Keep the outside dimensions.
    if(p.sushi){
      const border=.024;
      const span=[w,h,d];
      o.support=o.support.map((v,i)=>v*(1-2*border/span[i%3]));
      collider(R.ColliderDesc.roundConvexHull(o.support,border));
    }else collider(R.ColliderDesc.convexHull(o.support));
  } else if (tofu) {
    for (let ix = -1; ix <= 1; ix++)
      for (let iz = -1; iz <= 1; iz++) {
        const a = (ix * w) / 3,
          b = (iz * d) / 3;
        o.cells.push({
          x: a,
          z: b,
          c: collider(R.ColliderDesc.cuboid(w / 6, h / 2, d / 6).setTranslation(a, 0, b), mass / 9)
        });
      }
  } else if (p?.hulls && p.shape !== 'box') {
    o.hulls = p.hulls.map((poly) => poly.map(([a, b]) => [(a + (p.cx || 0)) * U, (b + (p.cy || 0)) * U]));
    for (const poly of o.hulls) {
      const data = poly.flatMap(([x, z]) => [x, -h / 2, z, x, h / 2, z]);
      collider(R.ColliderDesc.convexHull(new Float32Array(data)), mass / o.hulls.length);
    }
  } else if (sphere) collider(R.ColliderDesc.ball(w * 0.5));
  else if (round) collider(R.ColliderDesc.cylinder(h / 2, w / 2));
  else {
    const a = collider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2));
    if (p?.cx || p?.cy)
      a.setMassProperties(
        mass,
        V((p.cx || 0) * U, 0, (p.cy || 0) * U),
        V(h * h + d * d, w * w + d * d, w * w + h * h).multiplyScalar(mass / 12),
        turnQ(0)
      );
  }
  if (p) { if (!organic) toy(o); }
  else if (kind === 'crumb') box(skin, w, h, d, '#fffce0', 0, 0, 0, 0.032);
  else prop(skin, kind, w, h, d);
  o.shadow = plane(
    stage,
    w * 1.67,
    d * 1.84,
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity: 0.72 }),
    x,
    0.009,
    z
  );
  pieces.push(o);
  byBody.set(body.handle, o);
  sync(o);
  return o;
}
function sync(o) {
  const v = pos(o);
  o.root.position.copy(v);
  o.root.quaternion.copy(rot(o));
  const y = height(v.x);
  o.shadow.position.set(v.x, y + 0.009, v.z);
  o.shadow.rotation.order = 'YXZ';
  o.shadow.rotation.y = new T.Euler().setFromQuaternion(rot(o), 'YXZ').y;
  o.shadow.material.opacity = 0.67 / (1 + Math.max(0, v.y - o.h / 2 - y) * 2);
  o.shadow.visible = onDesk(v.x, v.z) && v.y > y - 0.2;
}
function onDesk(x, z) {
  return Math.abs(x) < W / 2 && Math.abs(z) < D / 2 && !holes.some((q) => Math.hypot(q.x - x, q.z - z) < q.r);
}
function remove(o) {
  if (o.out) return;
  o.out = true;
  byBody.delete(o.b.handle);
  world.removeRigidBody(o.b);
  dispose(o.root);
  dispose(o.shadow);
}
function pulse(o, dv) {
  if (o.fixed || o.anchored || !o.p?.soft) return;
  const v = dv.clone().applyQuaternion(rot(o).invert()),
    k = clamp(o.p.soft, 0, 1.4);
  o.rate.addScaledVector(v, -0.56 * k).clampLength(0, 10);
  o.infl = clamp(o.infl + dv.length() * 0.015 * k, 0, 0.36);
}
function deform(o) {
  if (!o.p?.soft || o.p.soft < 0.09) return;
  const slime = o.p.id === 116;
  const k = slime ? 54 : o.pud ? 121 : o.gel ? 94 : 186,
    a = o.deform;
  o.rate.addScaledVector(a, -k * dt).multiplyScalar(1 - (slime ? 5.5 : o.pud ? 3.94 : o.gel ? 4.4 : 9) * dt);
  a.addScaledVector(o.rate, dt).clampLength(0, 0.48);
  o.infl *= slime ? 0.973 : o.pud ? 0.934 : 0.953;
  const flat = clamp(
    o.infl + Math.abs(a.y) * 0.21 + Math.hypot(a.x, a.z) * 0.24,
    0,
    slime ? 0.44 : o.pud ? 0.32 : 0.37
  );
  const s = o.scale,
    f = 1 - flat,
    g = 1 / Math.sqrt(f);
  o.skin.matrixAutoUpdate = false;
  o.skin.matrix.set(
    s * g,
    s * a.x,
    0,
    (s * a.x * o.h) / 2,
    0,
    s * f,
    0,
    0,
    0,
    s * a.z,
    s * g,
    (s * a.z * o.h) / 2,
    0,
    0,
    0,
    1
  );
  o.skin.matrixWorldNeedsUpdate = true;
  // Couple compression to the collision envelope. Deformed pieces spread out.
  if (o.gel && !o.sphere && Math.abs((o.flat || 0) - flat) > 0.007) {
    o.flat = flat;
    if (o.round) {
      o.cols[0].setRadius(o.w * 0.5 * g * s);
      o.cols[0].setHalfHeight(o.h * 0.5 * f * s);
    } else o.cols[0].setHalfExtents(V((o.w * g * s) / 2, (o.h * f * s) / 2, (o.d * g * s) / 2));
    o.cols[0].setMass(o.mass * o.life);
  }
}
function fracture(o, toward, speed) {
  if (!o.tofu || speed < 4.9 || o.cells.length < 2 || o.cool > 0) return;
  o.cool = 0.19;
  const dir = toward.clone().applyQuaternion(rot(o).invert());
  let n = Math.min(o.cells.length - 1, Math.ceil((speed - 4.85) / (o.p.id === 12 ? 4.6 : 3.25)));
  while (n-- > 0) {
    const adjacent = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < Math.max(o.w, o.d) * 0.35;
    // A chip must be removable without splitting the remaining player into islands.
    const cell = o.cells
      .slice()
      .sort((a, b) => (b.x - a.x) * dir.x + (b.z - a.z) * dir.z)
      .find((a) => {
        const rest = o.cells.filter((b) => b !== a),
          seen = new Set([rest[0]]);
        for (const c of seen) for (const d of rest) if (adjacent(c, d)) seen.add(d);
        return seen.size === rest.length;
      });
    if (!cell) break;
    o.cells.splice(o.cells.indexOf(cell), 1);
    o.cols.splice(o.cols.indexOf(cell.c), 1);
    world.removeCollider(cell.c, true);
    cell.mesh.visible = false;
    const at = V(cell.x, 0, cell.z).applyQuaternion(rot(o)).add(pos(o));
    const chip = spawn({
      x: at.x,
      z: at.z,
      y: at.y + 0.15,
      kind: 'crumb',
      w: o.w * 0.27,
      h: o.h * 0.45,
      d: o.d * 0.27,
      mass: o.mass * o.life / 9
    });
    chip.b.setLinvel(
      vec(o.b.linvel())
        .multiplyScalar(0.4)
        .add(V(rand(-3, 3), rand(1, 4), rand(-3, 3))),
      true
    );
    chip.b.setAngvel(V(5, 3, 3), true);
    particles(at, '#fffce4', 8);
  }
}
function contact(a, b, hit) {
  if (!a || !b || a.out || b.out) return;
  const diff = pos(b).sub(pos(a)),
    dir = diff.clone().normalize(),
    mid = pos(a).addScaledVector(diff, 0.5);
  if ((a.fire || b.fire) && !(a.wet || b.wet)) {
    ignite(a);
    ignite(b);
  }
  if (a.wet || b.wet) {
    const t = Math.max(a.wet, b.wet);
    for (const o of [a, b]) {
      o.wet = Math.max(o.wet, t * 0.58);
      o.fire = 0;
    }
  }
  if (a.oil || b.oil) {
    const t = Math.max(a.oil, b.oil);
    for (const o of [a, b]) o.oil = Math.max(o.oil, t * 0.72);
  }
  if (hit < 1.35) return;
  pulse(a, dir.clone().multiplyScalar(-hit));
  pulse(b, dir.clone().multiplyScalar(hit));
  if (hit > 3) {
    burst(mid, a.tofu || b.tofu ? 17 : hit > 14 ? 2 : 0, 1.56 + hit * 0.105);
    particles(mid, '#ffe77e', 9);
    sound('hit', hit);
  }
  fracture(a, dir, hit);
  fracture(b, dir.negate(), hit);
  for (const [x, y] of [
    [a, b],
    [b, a]
  ])
    if (x.kind === 'crumb' && y.side >= 0) y.b.setLinvel(vec(y.b.linvel()).multiplyScalar(0.64), true);
}
function ignite(o) {
  if (o.wet > 0.02 || o.kind === 'bumper') return;
  if (o.metal && !o.oil) {
    o.heat = 2;
    return;
  }
  if (!o.fire && o.side >= 0) burst(pos(o), 8, 2.45);
  o.fire = Math.max(o.fire, o.oil ? 4.4 : 2.9);
}
function remaining(o) {
  return o.life * (o.tofu ? o.cells.length / 9 : 1);
}
function broken(o) {
  return o.retiredDamage ?? Damage.damage(remaining(o), o.cracks);
}
function retire(o, dir) {
  if (o.out || !o.p || !Damage.retired(broken(o))) return false;
  const v = pos(o), tofu = Damage.tofu(o.p.id);
  o.retiredDamage = broken(o);
  const loss = Damage.percent(o.retiredDamage);
  if (tofu && onDesk(v.x, v.z)) {
    const radius = 0.86 + 0.9 * Math.sqrt(remaining(o));
    const patch = zone('curd', v.x, v.z, radius);
    if (desk.id === 7) patch.mesh.rotation.z = -Math.sign(v.x) * Math.atan(0.08);
    // Keep existing detached chips moving. On a launch failure, shear off
    // a few edge cells before the rest collapses onto the desk.
    if (dir && o.tofu) fracture(o, dir.clone().negate(), 14);
  }
  burst(v, 17, 3);
  particles(v, tofu ? '#fffbe8' : '#ffcc78', 30);
  sound('hit', 18);
  note(o.p.name + '　破損 ' + loss + '%でリタイア' + (tofu ? '！ 白い跡で減速' : ''));
  penalty = 0.68;
  remove(o);
  dirty = true;
  return true;
}
function surface(o) {
  const v = pos(o),
    low = v.y - height(v.x) < o.h * 0.6 + 0.16 && v.y > height(v.x) - 0.25;
  let grip = desk.friction,
    k = 0,
    bath = false,
    curd = false,
    hot = false;
  for (const state of ['wet', 'fire', 'oil', 'heat', 'stick', 'cool'])
    o[state] = Math.max(0, (o[state] || 0) - dt);
  if (low && onDesk(v.x, v.z)) {
    for (const q of [...zones, ...trail]) {
      if (q.author === o && playTime - q.born < 0.19 && q.turn === turn) continue;
      if (((v.x - q.x) / (q.a + 0.15)) ** 2 + ((v.z - q.z) / (q.b + 0.15)) ** 2 > 1) continue;
      switch (q.kind) {
        case 'water':
          bath = true;
          break;
        case 'tape':
        case 'glue':
        case 'slime':
          o.stick = q.kind === 'tape' ? 1.25 : 0.32;
          break;
        case 'wax':
        case 'egg':
          grip = 0.26;
          break;
        case 'curd':
          curd = true;
          break;
        case 'sand':
          grip = 2.6;
          k = 4.3;
          break;
        case 'oil':
          o.oil = 4.6;
          break;
        case 'magnet':
          if (o.mag && !o.fixed) pullAt(o, V(q.x, 0.3, q.z), v, 1.9 * o.mag);
          break;
      }
      if (q.flame > 0) hot = true;
      if (o.fire && q.kind === 'oil' && !q.spent) q.flame = 5.2;
    }
    if (bath) {
      if (o.fire || o.heat) burst(v, 9, 2.6);
      if (!o.wet) particles(v, '#88e9ff', 12);
      o.wet = 3.3;
      o.fire = o.heat = o.oil = 0;
    } else if (hot) {
      o.wet = Math.max(0, o.wet - dt * 2.25);
      ignite(o);
    }
    if (grip < 2) {
      if (o.wet) grip *= 0.32;
      if (o.oil) grip *= 0.16;
    }
    if (o.stick && !o.wet && !o.oil) {
      grip = 3.4;
      k = 7.2;
    }
    if (curd) {
      grip = Math.max(grip, 3.1);
      k = Math.max(k, 5.3);
      if (!o.inCurd && o.p && vec(o.b.linvel()).length() > 0.6)
        note(o.p.name + '　崩れた豆腐で減速');
    }
    const type = o.wet ? 'water' : o.oil ? 'oil' : o.p?.trail || (o.p?.id === 111 ? 'egg' : '');
    if (
      type &&
      o.b.linvel() &&
      vec(o.b.linvel()).length() > 1 &&
      (!o.trail || o.trail.distanceTo(v) > 0.51) &&
      !bath
    ) {
      o.trail = v;
      const q = {
        kind: type,
        x: v.x,
        z: v.z,
        a: 0.38,
        b: 0.36,
        author: o,
        born: playTime,
        turn,
        expires: turn + 3,
        flame: o.fire && o.oil ? 3 : 0
      };
      if (!o.trailMat || o.trailType !== type) {
        o.trailType = type;
        o.trailMat = mat(
          {
            water: '#45c3ed',
            slime: '#27c890',
            wax: '#fff2ca',
            glue: '#ffe368',
            oil: '#60376c',
            egg: '#ffc456'
          }[type],
          { transparent: true, opacity: 0.44, depthWrite: false }
        );
      }
      q.mesh = cyl(stage, 0.37, 0.003, o.trailMat, v.x, height(v.x) + 0.013, v.z, 13);
      q.mesh.castShadow = false;
      trail.push(q);
      if (trail.length > 98) dispose(trail.shift().mesh);
    }
  }
  o.inCurd = curd;
  if (o.fire > 0) {
    if (o.metal) {
      o.heat = 2;
      if (!o.oil) o.fire = 0;
    } else o.life -= dt * (o.oil ? 0.44 : 0.245);
    if (!o.metal && o.life < Math.pow(o.scale, 3) - 0.03) {
      o.scale = Math.cbrt(Math.max(0.04, o.life));
      o.skin.scale.setScalar(o.scale);
      for (const a of o.cols) {
        a.setMass((o.mass * o.life) / (o.tofu ? 9 : 1));
        if (o.tofu) {
          const cell = o.cells.find((c) => c.c === a);
          a.setHalfExtents(V(o.w / 6, o.h / 2, o.d / 6).multiplyScalar(o.scale));
          a.setTranslationWrtParent(V(cell.x, 0, cell.z).multiplyScalar(o.scale));
        } else if (o.support) {
          const points=o.support.map(v=>v*o.scale);
          a.setShape((o.p?.sushi?R.ColliderDesc.roundConvexHull(points,.024*o.scale):R.ColliderDesc.convexHull(points)).shape);
        } else if (o.hulls) {
          const coords = o.hulls[o.cols.indexOf(a)]
            .flatMap(([x, z]) => [x, -o.h / 2, z, x, o.h / 2, z])
            .map((f) => f * o.scale);
          a.setShape(R.ColliderDesc.convexHull(new Float32Array(coords)).shape);
        } else if (o.round && !o.sphere) {
          a.setRadius(o.w * o.scale * 0.5);
          a.setHalfHeight(o.h * o.scale * 0.5);
        } else if (o.sphere) a.setRadius(o.w * o.scale * 0.5);
        else if (!o.tofu && !o.hulls) a.setHalfExtents(V(o.w, o.h, o.d).multiplyScalar(o.scale * 0.5));
      }
      o.skin.traverse((m) => {
        if (m.material?.color) m.material.color.multiplyScalar(0.966);
      });
    }
  }
  if (o.fixed || o.anchored) return;
  const f = clamp(o.friction * grip, 0.022, 2.4);
  if (o.lastF !== f) {
    for (const c of o.cols) c.setFriction(f);
    o.lastF = f;
  }
  const damping = (o.sphere ? 0.7 : 0.065) + k + (playTime > 4 ? Math.min(6, (playTime - 4) * 2) : 0);
  o.b.setLinearDamping(damping);
  o.b.setAngularDamping(damping + 1.24);
  if (!curd && low && vec(o.b.linvel()).length() > 0.4 && o.heat) o.b.setLinearDamping(0.031);
}
function pullAt(o, at, from, power) {
  if (o.fixed || o.anchored) return;
  const d = at.clone().sub(from),
    r = d.length();
  if (r > 0.01 && r < 6.5)
    o.b.applyImpulseAtPoint(
      d.multiplyScalar((clamp((9 * power) / (0.4 + r * r), -14, 14) * dt) / r),
      from,
      true
    );
}
function magnetic() {
  const set = pieces.filter((o) => !o.out && o.mag);
  const poles = (o) =>
    o.p?.model === 'magnet'
      ? [-1, 1].map((s) => [
          V(o.w * 0.41 * s, 0, 0)
            .applyQuaternion(rot(o))
            .add(pos(o)),
          s
        ])
      : [[pos(o), 0]];
  for (let i = 0; i < set.length; i++)
    for (let j = i + 1; j < set.length; j++) {
      const a = set[i],
        b = set[j];
      if (a.p?.model !== 'magnet' && b.p?.model !== 'magnet') continue;
      for (const [v, s] of poles(a))
        for (const [u, t] of poles(b)) {
          const f = s * t ? -s * t * 2.55 : 1.38 * a.mag * b.mag;
          pullAt(a, u, v, f);
          pullAt(b, v, u, f);
        }
    }
}
function step() {
  playTime += dt;
  for (const q of zones.concat(trail)) {
    if (q.flame > 0 && Number.isFinite(q.flame)) {
      q.flame -= dt;
      if (q.flame <= 0) {
        q.spent = true;
        q.flame = 0;
        q.kind = 'soot';
      }
    }
  }
  if (Math.floor(playTime / dt) % 10 === 0) {
    const all = zones.concat(trail),
      hot = all.filter((q) => q.flame > 0);
    for (const a of all)
      if (
        a.kind === 'oil' &&
        !a.flame &&
        hot.some((q) => ((a.x - q.x) / (a.a + q.a)) ** 2 + ((a.z - q.z) / (a.b + q.b)) ** 2 < 1.02)
      )
        a.flame = 4.1;
  }
  for (const o of pieces)
    if (!o.out) {
      o.before = vec(o.b.linvel());
      surface(o);
      deform(o);
    }
  magnetic();
  world.step(queue);
  const hits = [];
  queue.drainCollisionEvents((a, b, start) => {
    if (!start) return;
    const x = byBody.get(world.getCollider(a)?.parent()?.handle),
      y = byBody.get(world.getCollider(b)?.parent()?.handle);
    if (x && y) hits.push([x, y, x.before.distanceTo(y.before)]);
    else if ((x || y)?.before?.y < -3) {
      const o = x || y;
      pulse(o, V(0, -o.before.y, 0));
      if (o.side >= 0) sound('land', -o.before.y);
      if (o.sphere && o.p?.id === 162 && o.before.y < -5)
        o.b.setLinvel(V(o.b.linvel().x, -o.before.y * 0.73, o.b.linvel().z), true);
    }
  });
  const touched = new Set();
  for (const [x, y, hit] of hits) {
    const key = [x.b.handle, y.b.handle].sort().join('_');
    if (!touched.has(key)) {
      touched.add(key);
      contact(x, y, hit);
    }
  }
  let motion = false;
  for (const o of pieces)
    if (!o.out) {
      const v = pos(o);
      if (retire(o)) continue;
      if (v.y < Math.min(-2.7, height(v.x) - 1.7) || o.life <= 0.06) {
        if (o.side >= 0) {
          burst(v, 11, 3);
          particles(v, o.side ? '#ff5043' : '#139fff', 22);
          sound('out');
          note(
            (o.side ? red() : '1P') + ' の' + o.p.name + (o.life <= 0.06 ? 'が燃え尽きた！' : 'が落ちた！')
          );
          penalty = 0.58;
        }
        remove(o);
        continue;
      }
      sync(o);
      if (o.fixed || o.anchored) continue;
      const vel = vec(o.b.linvel()),
        spin = vec(o.b.angvel());
      if (
        vel.length() > 0.129 ||
        spin.length() > 0.27 ||
        v.y < height(v.x) - 0.1 ||
        v.y > height(v.x) + Math.max(o.w, o.d, o.h) * 0.69
      )
        motion = true;
      if (spin.length() > 47) o.b.setAngvel(spin.setLength(47), true);
    }
  penalty -= dt;
  quiet = motion ? 0 : quiet + dt;
  if (((quiet > 0.24 && playTime > 0.44) || playTime > 7.4) && penalty <= 0) finish();
}
function finish() {
  slow = false;
  for (const o of pieces)
    if (!o.out && !o.fixed) {
      if (o.anchored && o.side !== active) {
        o.b.setBodyType(R.RigidBodyType.Dynamic, true);
        o.anchored = false;
      }
      o.b.setLinvel(V(), true);
      o.b.setAngvel(V(), true);
      if (o.expires <= turn || o.kind === 'bolt') remove(o);
      else if (o.p) {
        o.infl = 0;
        o.deform.set(0, 0, 0);
        o.rate.set(0, 0, 0);
        deform(o);
      }
    }
  const lost = (s) =>
    cfg.rule === 'chief'
      ? !live(s).some((o) => o.num === 0)
      : live(s).length < (cfg.rule === 'first' ? cfg.n : 1);
  if (lost(0) || lost(1)) {
    const win = lost(0) && lost(1) ? -1 : lost(0) ? 1 : 0;
    if (win !== -1) points[win]++;
    phase = 'done';
    refresh();
    endTime = 0.56;
    winner = win;
    return;
  }
  active = 1 - active;
  turn++;
  chosen = live(active)[0];
  phase = 'aim';
  aiTime = 1.08;
  resetInput();
  for (const set of [trail, zones])
    for (let i = set.length - 1; i >= 0; i--)
      if (set[i].expires < turn) {
        dispose(set[i].mesh);
        set.splice(i, 1);
      }
  if (zoom > 1) cameraFit();
  refresh();
}
function begin(power = 0) {
  phase = 'moving';
  quiet = playTime = penalty = 0;
  hands[active] = Damage.handAfter(hands[active], chosen.p, skill, power);
  if (skill && skill !== 'rest') used[active].add(skill);
  $('tools').hidden = true;
  releaseAll();
  refresh();
}
function canUse(key) {
  return Damage.allowed(hands[active], key) &&
    (!key || key === 'rest' || (cfg.allow.includes(key) && !used[active].has(key)));
}
function restTurn() {
  if (phase !== 'aim' || !canUse('rest')) return;
  skill = 'rest';
  begin();
}
function boost() {
  return skill === 'dash' ? 1.33 : skill === 'pen' ? 1.04 + clicks * 0.145 : 1;
}
function forecast(o, power) {
  return Damage.predict(hands[active], o.p, skill, power, power * boost(), remaining(o), o.cracks);
}
function maxSpeed(o) {
  return 25.4 * Math.pow(cfg.scale, 0.47) * Math.pow(o.b.mass(), -0.255);
}
function shoot(o, dir, power, point = null, pivot = null, contact = false) {
  if (phase !== 'aim' || o.out || o.side !== active || !canUse(skill) ||
      !['', 'jump', 'dash', 'pen', 'bolt'].includes(skill) || !Number.isFinite(power) || power <= 0) return false;
  const next = forecast(o, power);
  o.cracks = next.cracks;
  if (Damage.retired(next.damage)) {
    begin(power);
    retire(o, dir);
    return true;
  }
  const v = maxSpeed(o) * power * boost();
  const at = vec(o.b.worldCom());
  const aim = dir.clone().multiplyScalar(v);
  if (skill === 'jump') aim.y = 9.25;
  if (skill === 'bolt') {
    const start = at.clone().addScaledVector(dir, Math.max(o.w, o.d) * 0.5 + 0.69);
    const own = spawn({
      kind: 'bolt',
      x: start.x,
      z: start.z,
      y: at.y,
      w: 1.18,
      d: 0.23,
      yaw: -Math.atan2(dir.z, dir.x)
    });
    own.b.setLinvel(aim.multiplyScalar(1.53), true);
  } else {
    o.stick = 0;
    let lever = point ? point.clone().sub(at) : V();
    if (pivot) lever = at.clone().sub(pivot).multiplyScalar(1.62);
    if (!point && !pivot && o.p?.cx) lever = pos(o).sub(at);
    if (contact) aim.multiplyScalar(impactScale(o.b, lever, dir));
    const impulse = aim.clone().multiplyScalar(o.b.mass());
    o.b.applyImpulseAtPoint(impulse, at.clone().add(lever), true);
    pulse(o, aim);
    if (pivot) {
      const tangent = V().crossVectors(vec(o.b.angvel()), at.clone().sub(pivot));
      tangent.y = 0;
      o.b.setLinvel(
        aim
          .multiplyScalar(0.51)
          .addScaledVector(tangent, 0.23)
          .clampLength(0, v * 1.05),
        true
      );
    }
  }
  sound('launch', v);
  burst(point || at, skill === 'jump' ? 9 : pivot ? 4 : skill === 'pen' ? 7 : 6, 1.64);
  begin(power);
  return true;
}
function cpu() {
  const enemies = live(0);
  let best = Infinity,
    b;
  for (const a of live(1))
    for (const e of enemies) {
      const delta = pos(e).sub(pos(a));
      delta.y = 0;
      const r = delta.length(),
        dir = delta.clone().normalize();
      const blocked = pieces.some((t) => {
        if (t.out || t === a || t === e || t.kind === 'crumb') return false;
        const v = pos(t).sub(pos(a)),
          u = v.dot(dir);
        v.y = 0;
        return u > 0 && u < r && v.addScaledVector(dir, -u).length() < Math.min(t.w, t.d) * 0.67 + 0.5;
      });
      const score = r + (blocked ? 4 : 0) + (cfg.rule === 'chief' && e.num !== 0 ? 6 : 0);
      if (score < best) {
        best = score;
        chosen = a;
        b = { dir, r, blocked };
      }
    }
  const err = [0, 0.15, 0.064, 0.017][cfg.ai];
  b.dir.applyAxisAngle(V(0, 1, 0), rand(-err, err));
  if (hands[active].locked) {
    if (canUse('bolt')) skill = 'bolt';
    else if (canUse('pen')) { skill = 'pen'; clicks = 1; }
    else return restTurn();
  } else if (b.blocked && cfg.ai > 1 && canUse('jump')) skill = 'jump';
  const strength = clamp(
    Math.sqrt((b.r + 2) * 31 * chosen.friction * 1.9) / maxSpeed(chosen) + [0, 0.012, 0.107, 0.166][cfg.ai],
    0.33,
    0.982
  );
  const safe = skill === 'bolt' ? strength :
    Damage.safePower(chosen.p, remaining(chosen), chosen.cracks, boost(), strength);
  shoot(chosen, b.dir, safe);
}
