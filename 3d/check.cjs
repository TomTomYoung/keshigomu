// Playwright drives the offline bundle. Step the actual fixed timestep loop
// between inputs so checks don't depend on a particular GPU's frame rate.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url'),
  path = require('node:path'),
  fs = require('node:fs');
const bundle = path.resolve(process.argv[2] || 'Keshigomu-3D.html');
const url = pathToFileURL(bundle).href;

// Exercise a preview that allows game scripts but disallows form submissions.
// Keep the real animation loop running here to verify the new match is playable.
async function checkPreview(browser) {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
    hasTouch: true
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.text().includes('Blocked form submission')) errors.push(m.text());
  });
  await page.setContent(
    '<iframe sandbox="allow-scripts" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>'
  );
  const element = await page.locator('iframe').elementHandle();
  await element.evaluate(
    (el, html) => {
      el.srcdoc = html;
    },
    fs.readFileSync(bundle, 'utf8')
  );
  const game = await element.contentFrame();
  await game.locator('#loading').waitFor({ state: 'hidden' });
  const tap = (selector) => game.locator(selector).tap();
  const select = (id, value) => game.locator('#' + id).selectOption(String(value));
  await tap('#setup');
  await select('arena', 9);
  await select('size', 3);
  await select('opponent', 0);
  await select('count', 3);
  await select('p00', 178);
  await select('p10', 84);
  await tap('#settings summary');
  await select('goal', 2);
  await select('rule', 'chief');
  await tap('#pinned');
  await tap('#opt-jump');
  await tap('#applySettings');
  assert.equal(await game.locator('#settings').isVisible(), false);
  assert.equal(await game.locator('#map span').textContent(), '文房具の山 ×3');
  await game.waitForFunction(() => !dirty && phase === 'aim');
  assert.deepEqual(
    await game.evaluate(() => [
      cfg.ai,
      cfg.rule,
      cfg.goal,
      live(0).length,
      live(1).length,
      live(0)[0].p.id,
      live(1)[0].p.id,
      pieces.find((o) => o.kind === 'ruler').b.isFixed()
    ]),
    [0, 'chief', 2, 3, 3, 178, 84, true]
  );
  await tap('#kit');
  assert.equal(await game.locator('[data-skill="jump"]').count(), 0);
  assert.equal(await game.locator('[data-skill="pen"]').isVisible(), true);
  await tap('#kit');
  const center = await game.evaluate(() => screen(pos(chosen)));
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x, center.y + 18);
  await page.mouse.up();
  await game.waitForFunction(() => turn === 2 && active === 1 && human());
  await tap('#setup');
  await select('count', 1);
  await tap('#options footer .close');
  assert.deepEqual(await game.evaluate(() => [turn, cfg.n]), [2, 3]);
  await tap('#setup');
  assert.equal(await game.locator('#count').inputValue(), '3');
  await select('count', 1);
  await tap('#applySettings');
  assert.deepEqual(await game.evaluate(() => [turn, live(0).length, live(1).length]), [1, 1, 1]);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Sandboxed preview settings, second turn, cancel and reapply OK');
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 1152, height: 720 },
      hasTouch: true
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const raf = requestAnimationFrame;
      window.requestAnimationFrame = (f) => (f.name === 'frame' ? 0 : raf(f));
    });
    await page.goto(url);
    await page.waitForFunction(() => document.querySelector('#loading').hidden, null, {
      polling: 100,
      timeout: 18000
    });
    const run = (f) => page.evaluate(f);
    await run(() => frame(0));
    await page.mouse.move(576, 360);
    await run(() => {
      window.pathLength = 0;
      let a = [576, 360];
      window.addEventListener('pointermove', (e) => {
        pathLength += Math.hypot(e.clientX - a[0], e.clientY - a[1]);
        a = [e.clientX, e.clientY];
      });
    });
    // This line ends in empty space. It must not launch a remote piece.
    await page.mouse.down();
    await page.mouse.move(396, 351, { steps: 4 });
    await page.mouse.up();
    assert.deepEqual(await run(() => [phase, turn, hands[0].pain, chosen.b.linvel().x]),
      ['aim', 1, 0, 0]);
    const [head, tail] = await run(() => {
      const p = pos(chosen), d = pos(live(1)[0]).sub(p);
      d.y = 0;
      return [screen(p), screen(p.clone().addScaledVector(d.normalize(), -3.9))];
    });
    await page.mouse.move(head.x, head.y);
    await run(() => { pathLength = 0; });
    await page.mouse.down();
    await page.mouse.move(tail.x, tail.y, { steps: 4 });
    await page.mouse.up();
    console.log("Launch",await run(() => [phase, hands[0].pain, chosen.b.linvel(), chosen.b.angvel()]));
    console.log('First shot, CSS px', await run(() => pathLength));
    const initial = await run(() => {
      while (phase === 'moving') step();
      return [winner, phase, live(0).length, live(1).length];
    });
    assert.deepEqual(initial, [0, 'done', 1, 0]);
    const log = await run(() => {
      const report = {},
        check = (v, k) => {
          if (!v) throw Error(k);
        };
      function fire(power = 0.98) {
        const d = pos(live(1)[0]).sub(pos(chosen));
        d.y = 0;
        shoot(chosen, d.normalize(), power);
      }
      function settle() {
        let k = 0;
        while (phase === 'moving' && k < 920) {
          step();
          k++;
        }
        check(k < 920 && pieces.every((o) => o.out || Number.isFinite(pos(o).length())), 'settle ' + cfg.map);
      }
      for (const map of maps) {
        cfg.map = map.id;
        start();
        fire();
        settle();
      }
      report.maps = maps.length;
      cfg.map = 0;
      cfg.ai = 2;
      start();
      fire(0.41);
      settle();
      check(active === 1, 'CPU turn');
      cpu();
      settle();
      check(phase === 'done' || active === 0, 'CPU returned control');
      for (const ability of ['pen', 'dash', 'bolt']) {
        start();
        skill = ability;
        clicks = 3;
        fire(0.58);
        check(used[0].has(ability), 'item consumed ' + ability);
        settle();
      }
      for (const ability of ['ruler', 'tape', 'oil', 'carve']) {
        start();
        skill = ability;
        const s = V(0, 0, 2.25),
          end = screen(V(0.9, 0, 2.25));
        placeTool({ start: s, b: end, path: [s] });
        check(phase === 'moving' && used[0].has(ability), 'placed ' + ability);
        settle();
      }
      cfg.n = 2;
      cfg.ids = [
        [0, 116],
        [84, 159]
      ];
      cfg.goal = 2;
      cfg.rule = 'chief';
      start();
      remove(live(1)[0]);
      begin();
      settle();
      check(winner === 0 && points[0] === 1, 'chief');
      cfg.rule = 'first';
      start();
      remove(live(0)[1]);
      begin();
      settle();
      check(winner === 1, 'first out');
      cfg.n = 1;
      cfg.goal = 1;
      cfg.rule = 'all';
      cfg.ids = [[0], [0]];

      for (const p of Roster.list) {
        const o = spawn({ x: 0, z: 0, p, side: 0 });
        check(o.b.mass() > 0, p.name);
        remove(o);
      }
      report.players = Roster.list.length;
      cfg.map = 0;
      cfg.n = 1;
      cfg.ids = [[0],[0]];
      // Both endpoints are outside the box. Verify actual post-contact body velocities.
      const hits = [];
      for (const off of [0, -0.34, 0.34]) {
        start();
        const at = pos(chosen);
        const local = x => screen(V(x, 0, off * chosen.d).applyQuaternion(rot(chosen)).add(at));
        check(!strokeHit(local(-2.1), local(-2.8), false), 'no infinite extension');
        check(!strokeHit(local(2.8), local(2.1), false), 'past the body');
        const hit = strokeHit(local(2.1), local(-2.1), false);
        check(hit?.o === chosen && hit.t > 0 && hit.t < 1, 'swept contact');
        check(hit.point.distanceTo(at) > chosen.w * 0.45, 'actual surface');
        shoot(chosen, hit.dir, 0.44 * hit.gain, hit.point, null, true);
        hits.push([vec(chosen.b.linvel()).length(), chosen.b.angvel().y]);
      }
      check(Math.abs(hits[0][1]) < 1e-3 && hits[1][1] * hits[2][1] < 0, 'signed torque');
      check(hits[0][0] > hits[1][0] && hits[0][0] > hits[2][0], 'energy shared with spin');
      report.strokes = hits;
      start();
      const p0 = pos(chosen);
      const posOn = (x,z) => screen(p0.clone().add(V(x,0,z)));
      const h = strokeHit(posOn(0,0), posOn(2,0), true);
      check(h?.o === chosen && h.point.y > p0.y && h.t < 1e-4, 'top-face swipe');
      const block = spawn({kind:'ruler',x:p0.x-2.8,z:p0.z,yaw:PI/2,w:2,d:0.4});
      check(strokeHit(posOn(0,0), posOn(-4.5,0), false)?.o === block, 'intercepted by ruler');
      cfg.map = 0;
      cfg.ai = 0;
      cfg.ids = [[0], [11]];
      start();
      const tofu = live(1)[0];
      fire();
      settle();
      report.tofu = [tofu.cells.length, pieces.filter((o) => o.kind === 'crumb').length];
      check(report.tofu[1] && report.tofu[0] + report.tofu[1] === 9, 'tofu');
      for (const id of [84, 116]) {
        cfg.ids = [[id], [0]];
        start();
        const o = chosen,
          w = o.cols[0].radius();
        // Check reversible wobble below the new fracture threshold.
        fire(0.7);
        for (let i = 0; i < 9; i++) step();
        check(o.cols[0].radius() > w, 'deformation ' + id);
        report[id] = o.cols[0].radius() / w;
      }
      cfg.ids = [[84], [0]];
      start();
      fire(1);
      check(chosen.out && zones.length === 0, 'pudding crushed without a tofu patch');
      settle();
      check(winner === 1, 'crushing counts as a loss');

      cfg.ids = [[11, 0], [0, 0]];
      cfg.n = 2;
      start();
      const origin = pos(chosen);
      fire(1);
      check(chosen.out && live(0).length === 1, 'self fracture');
      settle();
      const patch = zones.find(q => q.kind === 'curd');
      check(phase === 'aim' && patch && patch.mesh && patch.x === origin.x, 'lasting curd patch');
      const rider = chosen, before = pos(rider);
      rider.b.setTranslation(V(patch.x, rider.h / 2, patch.z), true);
      surface(rider);
      check(rider.inCurd && rider.b.linearDamping() >= 5, 'curd brakes on contact');
      rider.b.setTranslation(before, true);
      surface(rider);
      check(!rider.inCurd && rider.b.linearDamping() < 1, 'normal grip after leaving curd');
      cfg.n = 1;
      cfg.ids = [[167], [0]];
      cfg.scale = 5;
      start();
      check(zones.length === 0, 'fresh round clears curd');
      shoot(chosen, V(1,0,0), 1);
      check(hands[0].pain === 100 && hands[1].pain === 0, 'iron at full power');
      settle();
      for (let i = 0; i < 3; i++) {
        check(phase === 'aim' && active === 1, 'opponent retains turn');
        shoot(chosen, V(-1,0,0), 0.06);
        settle();
        check(active === 0 && Damage.turns(hands[0]) === 3-i, 'owner turns only');
        check(!shoot(chosen, V(1,0,0), 0.5) && phase === 'aim', 'cannot flick');
        if (!i) {
          skill = 'pen'; clicks = 1;
          check(shoot(chosen, V(1,0,0), 0.06) && hands[0].pain === 66, 'pen during recovery');
        } else restTurn();
        settle();
      }
      check(!hands[0].pain && !hands[0].locked, 'three turns to heal');
      cfg.scale = 1;
      cfg.ids = [[0], [0]];
      start();
      chosen.life = 0.2;
      check(!retire(chosen), '80 percent survives');
      chosen.life = 0.199;
      check(retire(chosen), 'over 80 percent retires');
      start();
      hands[1] = { pain: 100, locked: true };
      active = 1; chosen = live(1)[0];
      const opts = cfg.allow;
      cfg.allow = [];
      cpu();
      check(phase === 'moving' && hands[1].pain === 66, 'CPU rests without tools');
      settle();
      cfg.allow = opts;
      report.damage = 'OK';
      cfg.map = 6;
      start();
      fire(0.69);
      settle();
      check(live(0).length === 0, 'dropped through hole');
      start();
      skill = 'jump';
      fire(0.69);
      let high = 0;
      while (phase === 'moving') {
        step();
        if (!chosen.out) high = Math.max(high, pos(chosen).y);
      }
      report.jump = high;
      check(high > 1.45 && live(0).length === 1, 'jump over hole');
      cfg.map = 18;
      for (const power of [0.72, 1]) {
        start();
        const rider = chosen;
        fire(power);
        let peak = 0;
        while (phase === 'moving') {
          step();
          if (!rider.out) peak = Math.max(peak, pos(rider).y);
        }
        check(power === 1 ? !rider.out && peak > 1.8 && pos(rider).x > 2 : rider.out, 'ramp ' + power);
        report['ramp' + power] = peak;
      }
      cfg.map = 0;
      start();
      const a = chosen;
      const q = zone('fire', pos(a).x, pos(a).z, 1);
      surface(a);
      check(a.fire > 0 && a.life < 1, 'burning');
      zone('water', pos(a).x, pos(a).z, 1);
      surface(a);
      check(a.fire === 0 && a.wet > 0 && a.lastF < a.friction, 'wet');
      const r = zone('oil', q.x + 1, q.z, 0.65);
      begin();
      for (let i = 0; i < 14; i++) step();
      check(r.flame > 0, 'oil');
      for (const fixed of [false, true]) {
        start();
        const stick = spawn({ x: 0, z: 0, kind: 'ruler', w: 3.6, d: 0.51, fixed, yaw: 1.12 });
        fire();
        settle();
        check(
          fixed ? pos(stick).length() < 0.2 : stick.out || pos(stick).length() > 1,
          'loose or pinned ruler ' + fixed
        );
      }
      cfg.ids = [[178], [178]];
      for (const sign of [1, -1]) {
        start();
        const a = chosen,
          b = live(1)[0];
        a.b.setTranslation(V(-1.5, 0.24, 0), true);
        b.b.setTranslation(V(1.5, 0.24, 0), true);
        a.b.setRotation(turnQ(0), true);
        b.b.setRotation(turnQ(sign === 1 ? 0 : PI), true);
        magnetic();
        check(sign * a.b.linvel().x > 0, 'pole ' + sign);
      }
      cfg.map = 7;
      start();
      holes.push({ x: 0, z: 0, r: 1.4 });
      makeTable();
      fire();
      settle();
      cfg.map = 1;
      cfg.scale = 12;
      cfg.n = 4;
      cfg.ids = [
        [0, 116, 159, 84],
        [0, 11, 178, 173]
      ];
      start();
      fire();
      settle();
      cfg.scale = 1;
      cfg.map = 17;
      cfg.n = 1;
      start();
      return report;
    });
    console.log('Physics', log);
    await page.setViewportSize({ width: 390, height: 844 });
    await run(() => {
      sizeView();
      resetCamera();
      frame(16);
    });
    await page.locator('#camera').tap();
    assert.equal(await run(() => over), true);
    await page.locator('#camera').tap();
    assert.equal(await run(() => pitch < 0.54), true);
    await page.locator('#camera').tap();
    await page.locator('[data-mode=spin]').tap();
    const cdp = await page.context().newCDPSession(page);
    const pts = await run(() =>
      [-1, 1].map((i) => ({ ...screen(pos(chosen).add(V(i * 0.75, 0.285, 0))), id: i + 2 }))
    );
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', pts);
    const moved = pts.map((p) => ({ ...p, x: p.x + 73 }));
    await touch('touchMove', moved);
    assert.equal(await run(() => pointers.size), 2);
    await touch('touchEnd', [moved[1]]);
    await touch('touchEnd', []);
    const omega = await run(() => Math.abs(chosen.b.angvel().y));
    console.log('Two-finger spin', omega);
    assert.ok(omega > 1);
    await run(() => {
      start();
      frame(44);
    });
    await page.locator('#setup').tap();
    await page.locator('#count').selectOption('4');
    await page.locator('#arena').selectOption('14');
    await page.locator('#options .play').tap();
    assert.deepEqual(await run(() => [live(0).length, live(1).length, desk.id]), [4, 4, 14]);
    assert.deepEqual(errors, []);
    await page.close();
    await checkPreview(browser);
    console.log('OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
