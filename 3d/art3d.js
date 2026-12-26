'use strict';
const T = THREE,
  R = RAPIER,
  $ = (id) => document.getElementById(id),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  vec = (v) => V(v.x, v.y, v.z),
  PI = Math.PI,
  TAU = 2 * PI;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  rand = (a, b) => a + (b - a) * Math.random();
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const mat = (color, opt = {}) =>
  color?.isMaterial ? color : new T.MeshStandardMaterial({ color, roughness: 0.68, ...opt });
function mesh(parent, geo, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat(color));
  parent.add(m);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function box(g, w, h, d, c, x = 0, y = 0, z = 0, r = 0.04) {
  return mesh(g, r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z);
}
function cyl(g, r, h, c, x = 0, y = 0, z = 0, n = 32, top = r) {
  return mesh(g, new T.CylinderGeometry(top, r, h, n), c, x, y, z);
}
function ball(g, r, c, x = 0, y = 0, z = 0) {
  return mesh(g, new T.SphereGeometry(r, 28, 20), c, x, y, z);
}
function torus(g, r, t, c, x = 0, y = 0, z = 0) {
  const o = mesh(g, new T.TorusGeometry(r, t, 6, 44), c, x, y, z);
  o.rotation.x = PI / 2;
  return o;
}
function plane(g, w, d, c, x, y, z) {
  const m = mesh(g, new T.PlaneGeometry(w, d), c, x, y, z);
  m.rotation.x = -PI / 2;
  m.castShadow = false;
  return m;
}
function label(g, w, d, t, x, y, z) {
  return plane(g, w, d, mat(0xffffff, { map: t, transparent: true, depthWrite: false }), x, y, z);
}
function lettering(str, fg = '#fff', bg = null) {
  return paint(512, 160, (c, w, h) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.font = 'italic 1000 123px Arial,sans-serif';
    c.textAlign = 'center';
    c.fillStyle = fg;
    c.fillText(str, w / 2, 126, 460);
  });
}
const timber = {};
function wood(floor = false, ice = false) {
  const k = floor ? 'floor' : ice ? 'ice' : 'oak';
  if (timber[k]) return timber[k];
  const tex = paint(2048, 1280, (c, w, h) => {
    c.fillStyle = floor ? '#896047' : ice ? '#afd6e0' : '#e7ae6c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < (floor ? 10 : 5); i++) {
      let y = (i * h) / (floor ? 10 : 5),
        s = h / (floor ? 10 : 5);
      c.fillStyle = 'rgba(100,43,8,' + rand(0.01, 0.065) + ')';
      c.fillRect(0, y, w, s);
      if (floor) {
        for (let j = -1; j < 6; j++) {
          let x = j * 425 + (i % 2) * 212;
          c.fillStyle = 'rgba(255,203,140,' + rand(0.025, 0.26) + ')';
          c.fillRect(x, y, 425, s);
          c.strokeStyle = '#51372a';
          c.lineWidth = 4;
          c.strokeRect(x, y, 425, s);
        }
      }
    }
    for (let j = 0; j < 2850; j++) {
      const x = rand(-500, w),
        y = rand(0, h),
        l = rand(90, 1500),
        b = Math.sin(y / 23) * rand(2, 20);
      c.strokeStyle = (Math.random() < 0.5 ? 'rgba(255,247,191,' : 'rgba(126,61,6,') + rand(0.02, 0.15) + ')';
      c.lineWidth = rand(0.25, 3.2);
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + l * 0.42, y + b, x + l * 0.61, y - b * 0.6, x + l, y + rand(-7, 7));
      c.stroke();
    }
    if (!floor) {
      for (let i = 0; i < 38000; i++) {
        c.fillStyle = i % 2 ? '#fff6bf2a' : '#73331718';
        c.fillRect(Math.random() * w, Math.random() * h, rand(0.5, 4), 1);
      }
      for (let i = 0; i < 75; i++) {
        let x = rand(10, w),
          y = rand(10, h);
        c.lineWidth = 1.3;
        c.strokeStyle = '#63340828';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + rand(-49, 49), y + rand(-30, 30));
        c.stroke();
      }
    }
  });
  tex.shared = true;
  timber[k] = tex;
  return tex;
}
function dispose(g) {
  g.traverse((m) => {
    if (m.geometry) m.geometry.dispose();
    if (m.material)
      for (const a of [].concat(m.material)) {
        if (a.map && !a.map.shared) a.map.dispose();
        a.dispose();
      }
  });
  g.removeFromParent();
}
function decor(parent, w, d) {
  const s = Math.max(w / 18, 1),
    g = group(parent);
  g.scale.setScalar(s);
  const floor = wood(true);
  floor.wrapS = floor.wrapT = T.RepeatWrapping;
  floor.repeat.set(8, 8);
  const pl = plane(g, 175, 175, mat('#b4aab2', { map: floor }), 0, -10, 0);
  pl.rotation.z = 0.22;
  const teal = '#315660',
    oak = '#ab6937',
    tube = '#5b8586';
  function leg(g, x, z) {
    cyl(g, 0.17, 9.6, tube, x, -5, z, 12);
    cyl(g, 0.22, 0.55, '#18353c', x, -9.66, z, 12);
  }
  function desk(x, z, a) {
    const desk = group(g, x, -0.5, z);
    desk.rotation.y = a;
    box(desk, 17.2, 0.6, 10.6, oak, 0, 0, 0, 0.26);
    box(desk, 17.14, 0.13, 10.5, '#dca876', 0, 0.28, 0, 0.07);
    box(desk, 15, 1.7, 8, teal, 0, -1.05, 0, 0.18);
    for (const i of [-1, 1]) for (const j of [-1, 1]) leg(desk, i * 7, j * 3.6);
    const book = group(desk, -3, 0.5, 0.65);
    book.rotation.y = -0.16;
    box(book, 5, 0.34, 6.7, '#497a8a', 0, 0, 0);
    box(book, 4.7, 0.13, 6.5, '#fff9db', 0.13, 0, 0);
    box(book, 3.3, 0.01, 1.26, '#f2e9ce', 0, 0.18, -1.37);
    box(book, 0.16, 0.025, 6.58, '#22405b', -2.1, 0.19, 0);
  }
  function chair(x, z, a) {
    const ch = group(g, x, -3.5, z);
    ch.rotation.y = a;
    box(ch, 7.6, 0.37, 6.2, '#aa6230', 0, 0, 0, 0.17);
    box(ch, 7.6, 2.6, 0.36, '#ba713a', 0, 3.4, 3, 0.18);
    for (const i of [-1, 1]) {
      cyl(ch, 0.16, 10, tube, i * 3, -1.28, 3);
      cyl(ch, 0.16, 6, tube, i * 3, -3, -2.45);
    }
  }
  for (const sign of [-1, 1]) {
    desk(22 * sign, -1.2, sign * 0.08);
    chair(21 * sign, 6.8, -sign * 0.07);
    desk(sign * 0.8, 20 * sign, -sign * 0.05);
  }
  chair(1, -11.8, 0.08);
  chair(-1, 10.6, -0.07);
  const shadow = paint(128, 128, (c) => {
    let gr = c.createRadialGradient(64, 64, 5, 64, 64, 64);
    gr.addColorStop(0, '#21122080');
    gr.addColorStop(1, '#21122000');
    c.fillStyle = gr;
    c.fillRect(0, 0, 128, 128);
  });
  plane(
    g,
    33,
    23,
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    1.4,
    -9.95,
    1
  );
}
// Split triangles at the crest before bending the top, rim and the walls
// of carved openings. The renderer and the contact mesh use these same vertices.
function foldAtCrest(geo) {
  const source = geo.attributes.position,
    output = [],
    groups = [];
  for (const part of geo.groups) {
    const start = output.length / 3;
    for (let n = part.start; n < part.start + part.count; n += 3) {
      const tri = [0, 1, 2].map((i) => V().fromBufferAttribute(source, n + i));
      for (const sign of [-1, 1]) {
        const poly = [];
        for (let i = 0; i < 3; i++) {
          const a = tri[i],
            b = tri[(i + 1) % 3];
          if (sign * a.x >= 0) poly.push(a);
          if (a.x * b.x < 0) poly.push(a.clone().lerp(b, a.x / (a.x - b.x)));
        }
        for (let i = 2; i < poly.length; i++)
          for (const v of [poly[0], poly[i - 1], poly[i]]) output.push(v.x, v.y + height(v.x), v.z);
      }
    }
    groups.push({ ...part, start, count: output.length / 3 - start });
  }
  geo.groups = groups;
  geo.setAttribute('position', new T.Float32BufferAttribute(output, 3));
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array((output.length * 2) / 3), 2));
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
}
function tablet(g, w, d, holes, ice, ridge) {
  const surface = mat(0xffffff, { map: wood(false, ice), roughness: 0.61 }),
    edge = mat(ice ? '#658088' : '#b76c34');
  // Round perimeter and cut actual openings through the slab.
  const a = w / 2,
    b = d / 2,
    r = 0.36,
    sh = new T.Shape();
  sh.moveTo(-a + r, -b);
  for (const [x, y, s, t] of [
    [a, -b, 1, 1],
    [a, b, -1, 1],
    [-a, b, -1, -1],
    [-a, -b, 1, -1]
  ]) {
    if (x * y < 0) {
      sh.lineTo(x - s * r, y);
      sh.quadraticCurveTo(x, y, x, y + t * r);
    } else {
      sh.lineTo(x, y - t * r);
      sh.quadraticCurveTo(x, y, x + s * r, y);
    }
  }
  for (const hole of holes) {
    const p = new T.Path();
    p.absarc(hole.x, -hole.z, hole.r, 0, TAU, true);
    sh.holes.push(p);
  }
  const geo = new T.ExtrudeGeometry(sh, { depth: 0.56, bevelEnabled: false, curveSegments: 20 });
  geo.rotateX(-PI / 2);
  geo.translate(0, -0.56, 0);
  if (ridge) foldAtCrest(geo);
  const p = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, 0.5 + p.getX(i) / w, 0.5 - p.getZ(i) / d);
  }
  const slab = mesh(g, geo, edge);
  slab.material = [surface, edge];
  for (const q of holes) {
    const lip = torus(g, q.r + 0.024, 0.029, '#865136', q.x, 0.004, q.z);
    if (ridge) {
      const a = lip.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + height(q.x + a.getX(i)));
      a.needsUpdate = true;
    }
    for (let i = 0; i < 18; i++) {
      const a = rand(0, TAU),
        r = q.r + rand(0.04, 0.18);
      box(
        g,
        0.045,
        0.02,
        rand(0.05, 0.2),
        i % 2 ? '#c37f40' : '#f3c28a',
        q.x + Math.sin(a) * r,
        height(q.x + Math.sin(a) * r) + 0.009,
        q.z + Math.cos(a) * r,
        0
      ).rotation.y = a + rand(-0.2, 0.2);
    }
  }
  for (let sign of [-1, 1]) {
    if (!ridge) box(g, w - 0.65, 0.1, 0.05, '#8c4a29', 0, -0.38, sign * b, 0, 0);
    for (let j of [-1, 1]) {
      const x = sign * (a - 0.45),
        z = j * (b - 0.43),
        y = ridge ? -Math.abs(x) * 0.08 : 0;
      cyl(g, 0.101, 0.026, '#825533', x, y, z, 16);
      cyl(g, 0.08, 0.033, '#cbc2ac', x, y, z, 12);
      box(g, 0.114, 0.008, 0.022, '#675849', x, y + 0.018, z, 0).rotation.y = sign * 0.67;
      cyl(g, 0.225, 9.3, '#628483', sign * (a - 1.17), -5.17, j * (b - 0.97), 14);
    }
  }
  return geo;
}
function wire(g, points, t, color) {
  const path = new T.CatmullRomCurve3(points.map((p) => V(...p)));
  return mesh(g, new T.TubeGeometry(path, points.length * 4, t, 7, false), color);
}
function prop(g, k, w, h, d) {
  const metal = mat('#b7cbd4', { metalness: 0.38, roughness: 0.25 });
  if (k === 'pencil' || k === 'bolt') {
    const axis = group(g);
    axis.rotation.z = -PI / 2;
    cyl(axis, d / 2, w * 0.76, k === 'bolt' ? '#28c3ce' : '#ffd12d', 0, -0.04 * w, 0, 6);
    cyl(axis, d / 2, w * 0.128, '#ffd498', 0, w * 0.404, 0, 6, d * 0.135);
    cyl(axis, d * 0.135, w * 0.032, '#24354e', 0, w * 0.484, 0, 8, 0.001);
    cyl(axis, d * 0.54, w * 0.062, metal, 0, -w * 0.42, 0, 12);
    cyl(axis, d * 0.51, w * 0.053, '#ff887a', 0, -w * 0.474, 0, 12);
    box(axis, 0.015, w * 0.62, 0.03, '#e79013', d * 0.48, 0, 0, 0);
  } else if (k === 'ruler') {
    box(g, w, h, d, mat('#ffce6e', { roughness: 0.31 }), 0, 0, 0, 0.035);
    label(
      g,
      w * 0.975,
      d * 0.92,
      paint(1024, 180, (c) => {
        c.fillStyle = '#4b372b';
        c.font = 'bold 38px Arial';
        for (let i = 0; i <= 100; i++) {
          const x = 12 + i * 10;
          c.fillRect(x, 0, i % 5 ? 2 : 3, i % 10 ? (i % 5 ? 26 : 45) : 66);
          if (i % 10 === 0) c.fillText(i / 10, x - 10, 110);
        }
        c.fillRect(10, 143, 1002, 3);
      }),
      0,
      h / 2 + 0.006,
      0
    );
  } else if (k === 'sharpener') {
    box(g, w, h, d, '#268d89', 0, 0, 0, 0.115);
    box(g, w * 0.78, 0.047, d * 0.47, metal, -0.04, h / 2, 0, 0.024).rotation.y = 0.18;
    box(g, w * 0.7, 0.028, 0.055, '#284051', 0, h / 2 + 0.02, 0.18).rotation.y = 0.18;
    cyl(g, 0.1, 0.042, '#e4e4d8', 0, h / 2 + 0.035, 0, 14);
    box(g, 0.143, 0.013, 0.026, '#4d596a', 0, h / 2 + 0.06, 0, 0).rotation.y = 0.57;
    cyl(g, h * 0.31, 0.023, '#112933', w / 2, 0, 0).rotation.z = PI / 2;
    for (let i = -2; i <= 2; i++) box(g, 0.07, h * 0.58, 0.03, '#16636a', i * 0.15, 0, d / 2);
  } else if (k === 'case') {
    box(g, w, h, d, '#283a69', 0, 0, 0, h * 0.41);
    box(g, w * 0.994, h * 0.105, d * 1.003, '#ffa743', 0, 0.063, 0, 0.04);
    box(g, 0.23, 0.05, d * 0.59, '#f5d373', -w * 0.36, h / 2, 0);
    label(g, 1.49, 0.46, lettering('SKETCH', '#f1d7a1'), 0.45, h / 2 + 0.015, 0.04);
    box(g, 0.48, 0.05, 0.14, metal, w * 0.36, 0.06, d / 2 + 0.015);
  } else if (k === 'clip') {
    box(g, w * 0.69, h, d, '#213c50', -w * 0.126, 0, 0, 0.05);
    for (const sign of [-1, 1])
      wire(
        g,
        [
          [-0.38, sign * 0.15, 0.32],
          [0.09, sign * 0.166, 0.26],
          [0.52, sign * 0.166, 0.29],
          [0.6, sign * 0.16, 0],
          [0.52, sign * 0.166, -0.29],
          [0.09, sign * 0.166, -0.26],
          [-0.38, sign * 0.15, -0.32]
        ],
        0.032,
        metal
      );
  } else if (k === 'roll' || k === 'nut') {
    const s = new T.Shape(),
      n = k === 'roll' ? 36 : 6;
    for (let i = 0; i <= n; i++)
      s[i ? 'lineTo' : 'moveTo'](Math.cos((i * TAU) / n) * w * 0.5, Math.sin((i * TAU) / n) * d * 0.5);
    let p = new T.Path();
    p.absarc(0, 0, w * 0.275, 0, TAU, true);
    s.holes.push(p);
    const geo = new T.ExtrudeGeometry(s, {
      depth: h - 0.04,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.02,
      bevelSegments: 2
    });
    geo.rotateX(-PI / 2);
    mesh(g, geo, k === 'roll' ? '#fee7bc' : metal, 0, -h / 2 + 0.02, 0);
  } else if (k === 'bumper') {
    cyl(g, w / 2, h, '#243456');
    cyl(g, w * 0.448, h * 0.96, '#ed5751', 0, 0.094);
    torus(g, w * 0.344, 0.055, '#ffdf6e', 0, h / 2 + 0.12);
  } else cap(g, w, h, '#eb5e44', false);
}
function cap(g, w, h, c, open) {
  const m = group(g);
  if (open) m.rotation.x = PI;
  const side = mesh(m, new T.CylinderGeometry(w / 2, w / 2, h, 40, 1, true), mat(c, { side: T.DoubleSide }));
  cyl(m, w / 2, 0.075, c, 0, h / 2 - 0.0375);
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32;
    box(m, 0.024, h * 0.79, 0.033, c, Math.sin(a) * w * 0.501, 0, Math.cos(a) * w * 0.501, 0).rotation.y = a;
  }
  torus(m, w * 0.474, 0.03, c, 0, -h * 0.45);
  torus(m, w * 0.408, 0.028, c, 0, h * 0.493);
  label(m, w * 0.71, w * 0.32, lettering('POP!'), 0, h * 0.51, 0);
}
function prism(g, pts, h, col) {
  const shape = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
  const geo = new T.ExtrudeGeometry(shape, {
    depth: h - 0.05,
    bevelSize: 0.019,
    bevelThickness: 0.025,
    bevelSegments: 3
  });
  geo.rotateX(-PI / 2);
  return mesh(g, geo, col, 0, -h * 0.5 + 0.025, 0);
}
function toy(o) {
  const { skin: g, p, w, h, d, side } = o,
    id = p.id,
    k = p.model,
    c = side ? '#e6353b' : '#056be2';
  const metal = mat(p.color || '#758595', { roughness: 0.24, metalness: 0.44 });
  if (k === 'magnet') {
    for (const s of [-1, 1]) {
      box(g, w / 2, h, d, s > 0 ? '#ef3744' : '#2275ef', (s * w) / 4, 0, 0, 0.047);
      label(g, w * 0.33, d * 0.63, lettering(s > 0 ? 'N' : 'S'), s * w * 0.255, h / 2 + 0.009, 0);
    }
    box(g, w * 0.08, h + 0.006, d + 0.008, '#f7f2e4');
  } else if (k === 'cap') cap(g, w, h, id === 175 ? p.color : c, p.open);
  else if (o.hulls) {
    if (id === 168) prop(g, 'nut', w, h, d);
    else for (const poly of o.hulls) prism(g, poly, h, k === 'metal' ? metal : p.color);
    if (k === 'eraser' && p.shape !== 'L')
      label(g, w * 0.51, d * 0.22, lettering('KESH!'), 0, h * 0.5 + 0.006, p.shape === 'tri' ? d * 0.2 : 0);
  } else if (o.sphere) {
    const m = ball(
      g,
      w / 2,
      mat(
        p.color ||
          {
            134: '#fdf9dd',
            135: '#dd6422',
            136: '#fff5d7',
            137: '#b8d32d',
            141: '#1b2332',
            142: '#70f2f7',
            144: '#287abd'
          }[id] ||
          '#fa9d39',
        { roughness: 0.26 }
      )
    );
    if (id === 134 || id === 135 || id === 137)
      for (let i = 0; i < 3; i++) {
        let ring = torus(g, w * 0.497, 0.013, id === 137 ? '#fff' : '#262943');
        ring.rotation.set(i === 1 ? PI / 2 : 0, i === 2 ? PI / 2 : 0, 0);
      }
    if (id === 134)
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const a = cyl(g, w * 0.135, 0.035, '#242b3e', i * w * 0.483, 0, j * w * 0.483, 5);
        a.rotation.set((j * PI) / 2, 0, (i * PI) / 2);
      }
    if (id === 141) label(g, w * 0.6, w * 0.3, lettering('8'), 0, w * 0.504, 0);
  } else if (o.tofu) {
    const pores = paint(256, 256, (ctx) => {
      ctx.fillStyle = id === 13 ? '#ddad73' : '#fffce4';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 820; i++) {
        ctx.fillStyle = i % 3 ? '#c9b29246' : '#ffffffaf';
        ctx.beginPath();
        ctx.arc(rand(0, 256), rand(0, 256), rand(0.4, 3.7), 0, TAU);
        ctx.fill();
      }
      if (id === 12)
        for (let i = 2; i < 256; i += 9) {
          ctx.fillStyle = '#ae997633';
          ctx.fillRect(i, 0, 1, 256);
          ctx.fillRect(0, i, 256, 1);
        }
    });
    const curd = mat(id === 21 ? '#b9da83' : id === 22 ? '#82705e' : '#fffdf2', { map: pores });
    for (const cell of o.cells)
      cell.mesh = box(g, w / 3 + 0.002, h, d / 3 + 0.002, curd, cell.x, 0, cell.z, 0.027);
  } else if (id === 116 || o.pud || id === 111 || id === 58) {
    const slime = id === 116,
      egg = id === 111;
    const col = slime
      ? '#10cf93'
      : egg
        ? '#fffacd'
        : id === 58
          ? '#f0445e'
          : id === 86
            ? '#ffae26'
            : '#ffdf81';
    const r = w * 0.5,
      profile =
        slime || egg
          ? [
              [0, 0],
              [0.73, 0],
              [0.97, 0.07],
              [1, 0.22],
              [0.91, 0.47],
              [0.71, 0.71],
              [0.45, 0.89],
              [0.29, 0.94],
              [0, 1]
            ]
          : [
              [0, 0],
              [0.93, 0],
              [1, 0.09],
              [0.992, 0.19],
              [0.818, 0.84],
              [0.78, 0.926],
              [0, 0.926]
            ];
    mesh(
      g,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x * r, h * (y - 0.5))),
        44
      ),
      mat(col, {
        roughness: 0.14,
        transparent: true,
        opacity: slime ? 0.84 : egg ? 0.62 : 0.98,
        side: T.DoubleSide
      })
    );
    if (o.pud) {
      cyl(g, r * 0.8, h * 0.105, mat('#843012', { roughness: 0.1 }), 0, 0.45 * h, 0, 48, r * 0.74);
      for (let i = 0; i < 5; i++) {
        let a = i * 2.18;
        ball(g, 0.06, '#a64216', Math.sin(a) * r * 0.798, 0.381 * h, Math.cos(a) * r * 0.798).scale.y =
          1 + Math.cos(i) * 0.83;
      }
    }
    if (slime)
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          f = rand(0.16, 0.79);
        ball(
          g,
          0.02 + 0.04 * Math.random(),
          '#b8fff1',
          Math.cos(a) * r * f,
          h * (0.3 - f * 0.69),
          Math.sin(a) * r * f
        );
      }
    if (egg) ball(g, 0.265, '#ff9b0a', 0, h * 0.26, 0).scale.y = 0.75;
  } else if (p.group === 11) {
    const wrap = id === 0 ? c : p.color;
    if (o.round) {
      cyl(g, w * 0.5, h, '#fff8df');
      cyl(g, w * 0.425, h + 0.016, wrap);
      label(g, w * 0.7, d * 0.32, lettering('KESH!'), 0, h / 2 + 0.014, 0);
    } else {
      box(
        g,
        w - 0.02,
        h - 0.04,
        d - 0.037,
        mat(p.clear ? '#7eeaff' : '#fffdf0', { transparent: !!p.clear, opacity: p.clear ? 0.51 : 1 }),
        0,
        0,
        0,
        0.084
      );
      const x = -w * 0.055,
        sw = w * 0.651;
      box(g, sw, h, d, wrap, x, 0, 0, 0.054);
      for (const a of [-1, 1]) {
        box(g, w * 0.02, h + 0.007, d + 0.007, '#fffaff', x + a * sw * 0.421, 0, 0, 0.008);
        const l = label(g, sw * 0.76, d * 0.59, lettering('KESH!'), x, a * (h / 2 + 0.006), 0);
        if (a === -1) l.rotation.x = PI / 2;
        box(g, sw * 0.82, h * 0.1, 0.008, '#ebf2ff', x, -h * 0.12, (a * d) / 2, 0.002);
      }
      if (id === 159) cyl(g, 0.121, 0.016, metal, w * 0.348, h * 0.5, 0, 20);
    }
  } else {
    const food = id < 116 || (id >= 122 && id < 148);
    const col = food
      ? [
          '#fff4cb',
          '#e4ccad',
          '#ffca7a',
          '#ae9c95',
          '#f4e7d2',
          '#fbd686',
          '#eda56c',
          '#a8ba59',
          '#eef5fa',
          '#d59141'
        ][p.group]
      : p.group === 13
        ? metal
        : p.color || { 117: '#acf2ff', 118: '#e9bb6b', 120: '#ed3748', 121: '#babda9' }[id] || '#ffb24b';
    if (o.round) cyl(g, w / 2, h, col);
    else box(g, w, h, d, col, 0, 0, 0, 0.093);
    if (food) {
      const atlas = $('atlas'),
        cell = atlas.naturalWidth / 14;
      const t = paint(256, 256, (ctx) =>
        ctx.drawImage(
          atlas,
          ((id - 1) % 14) * cell,
          Math.floor((id - 1) / 14) * cell,
          cell,
          cell,
          0,
          0,
          256,
          256
        )
      );
      label(g, w * 0.93, d * 0.93, t, 0, h / 2 + 0.007, 0);
    } else if (k === 'metal' || id === 119) {
      if (o.round) torus(g, w * 0.38, 0.018, '#cfdae3', 0, h / 2);
      if (id === 172) box(g, w * 0.18, 0.02, d * 0.76, '#213147', -w * 0.3, h / 2, 0);
    } else if (k === 'glue' || k === 'wax') {
      box(g, w * 0.62, h + 0.016, d + 0.014, '#faf4d6');
      label(g, w * 0.59, d * 0.51, lettering(k === 'glue' ? 'GLUE' : 'WAX', p.color), 0, h / 2 + 0.02, 0);
    }
  }
}
function puddle(g, q) {
  const colors = {
    fire: '#612317',
    water: '#1db2ef',
    glue: '#ffe292',
    oil: '#523851',
    wax: '#ffec95',
    slime: '#29ce86',
    sand: '#dfa442',
    magnet: '#3c608c',
    tape: '#fff8ca',
    egg: '#ffc531'
  };
  const c = colors[q.kind],
    m = group(g, q.x, 0.014 + Math.random() * 0.005, q.z);
  q.mesh = m;
  m.scale.set(q.a, 1, q.b);
  if (q.kind === 'magnet') {
    for (const r of [0.33, 0.66, 1]) torus(m, r, 0.007, mat(c, { transparent: true, opacity: 0.48 }));
    for (const i of [-1, 1])
      box(m, 0.11, 0.019, 0.09, i === 1 ? '#df4144' : '#2772c8', i * 0.055, 0.016, 0, 0.007);
  } else {
    const tex = paint(384, 384, (ctx) => {
      const k = q.kind,
        sand = k === 'sand',
        oil = k === 'oil';
      const grad = ctx.createRadialGradient(172, 160, 30, 192, 192, 190);
      grad.addColorStop(0, c + 'a8');
      grad.addColorStop(0.86, c + 'c9');
      grad.addColorStop(1, sand ? '#e2b26100' : oil ? '#59375ad9' : c + 'ed');
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const a = (i * TAU) / 90,
          r = 176 + Math.sin(3 * a) * 6 + Math.cos(a * 5) * 9;
        ctx.lineTo(192 + r * Math.cos(a), 192 + r * Math.sin(a));
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.clip();
      if (!sand) {
        ctx.strokeStyle = '#ffffffaf';
        ctx.lineWidth = 7;
        ctx.stroke();
      }
      if (oil)
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.arc(120, 226, 48 + 17 * i, 0.05, 4.6);
          ctx.strokeStyle = 'hsla(' + i * 37 + ',80%,73%,.48)';
          ctx.lineWidth = 8;
          ctx.stroke();
        }
      for (let i = 0; i < (sand ? 4800 : 24); i++) {
        ctx.fillStyle = sand ? (i % 2 ? '#fff0aaad' : '#73472195') : '#ffffff99';
        ctx.fillRect(rand(10, 374), rand(10, 374), sand ? 3 : rand(3, 15), rand(2, 5));
      }
      if (!sand) {
        ctx.beginPath();
        ctx.arc(179, 192, 142, 3.58, 4.66);
        ctx.strokeStyle = '#fff9';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    });
    plane(
      m,
      2,
      2,
      mat('#ffffff', { transparent: true, map: tex, roughness: 0.1, depthWrite: false }),
      0,
      0,
      0
    );
  }
}

// Inclined plywood wedges. The six endpoints also define the convex collider.
function ramp(side) {
  const L = 2.58,
    H = 0.97,
    D = 3.28,
    inner = 1.87,
    cx = side * (inner + L / 2);
  const parent = group(stage, cx, 0, 0);
  const path = new T.Shape();
  path.moveTo((side * L) / 2, -0.015);
  path.lineTo((-side * L) / 2, -0.015);
  path.lineTo((-side * L) / 2, H);
  path.closePath();
  const geo = new T.ExtrudeGeometry(path, { depth: D, bevelEnabled: false });
  geo.translate(0, 0, -D / 2);
  mesh(parent, geo, '#b97333');
  const face = group(parent, 0, H / 2 - 0.007, 0);
  face.rotation.z = -side * Math.atan2(H + 0.015, L);
  const width = Math.hypot(H + 0.015, L);
  const t = paint(512, 512, (c) => {
    c.fillStyle = '#32546c';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#fbd04a';
    for (const j of [0, 484]) c.fillRect(0, j, 512, 28);
    c.lineWidth = 27;
    c.strokeStyle = '#fff5ca';
    c.lineJoin = 'round';
    if (side > 0) {
      c.translate(512, 0);
      c.scale(-1, 1);
    }
    for (const x of [65, 208, 351]) {
      c.beginPath();
      c.moveTo(x, 128);
      c.lineTo(x + 86, 256);
      c.lineTo(x, 384);
      c.stroke();
    }
  });
  plane(face, width, D, mat('#fff', { map: t }), 0, 0.009, 0);
  const body = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(cx, 0, 0));
  world.createCollider(
    R.ColliderDesc.convexHull(geo.attributes.position.array)
      .setFriction(0.24)
      .setRestitution(0.025)
      .setRestitutionCombineRule(R.CoefficientCombineRule.Min),
    body
  );
}
