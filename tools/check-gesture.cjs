// Playwright check for both offline games. Verify the drawn path in CSS pixels,
// independently of the pointer data and of board/camera transformations.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function check(browser, file, flat) {
  const page = await browser.newPage({
    viewport: { width: 1152, height: 720 }, hasTouch: true, offline: true
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    const raf = requestAnimationFrame;
    window.requestAnimationFrame = f => f.name === 'frame' ? (window.gameFrame = f) : raf(f);
  });
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(() => !!window.gameFrame, null, { polling: 50 });
  await page.evaluate(flat => {
    if (flat) {
      const layout = Hands.layout;
      Hands.layout = (...args) => (window.hand = layout(...args));
    }
    const draw = DragGuide.draw;
    DragGuide.draw = (ctx, ...args) => {
      const vertices = [];
      const ratio = ctx.canvas.width / innerWidth;
      for (const method of ['moveTo', 'lineTo']) {
        const original = ctx[method];
        ctx[method] = (x, y) => {
          const p = new DOMPoint(x, y).matrixTransform(ctx.getTransform());
          vertices.push([p.x / ratio, p.y / ratio]);
          original.call(ctx, x, y);
        };
      }
      try { draw(ctx, ...args); }
      finally { delete ctx.moveTo; delete ctx.lineTo; }
      window.paths.push(vertices);
    };
  }, flat);
  const frame = () => page.evaluate(() => {
    window.paths = [];
    window.gameFrame(window.timeStep = (window.timeStep || 0) + 35);
    return window.paths;
  });
  async function expectArrow(tail, tip) {
    const paths = await frame();
    assert.equal(paths.length, 1);
    for (const [i, expected] of [[0, tail], [1, tip], [3, tip]]) {
      const point = paths[0][i];
      assert.ok(Math.hypot(point[0] - expected[0], point[1] - expected[1]) < 1,
        'Expected ' + expected + ', got ' + point);
    }
  }
  async function drag(a, b, forward = false) {
    await page.mouse.move(...a);
    await page.mouse.down();
    await page.mouse.move(...b, { steps: 5 });
    await expectArrow(forward ? a : b, forward ? b : a);
  }
  async function cancel(a) {
    await page.mouse.move(...a);
    await page.mouse.up();
    assert.deepEqual(await frame(), []);
  }
  await frame();
  const center = [576, 360];
  await drag(center, [465, 423]);
  await page.mouse.move(802, 284);
  await expectArrow([802, 284], center);
  await cancel(center);
  for (const spin of [false, true]) {
    const mode = spin ? 'spin' : flat ? 'spot' : 'hit';
    await page.locator(flat ? '#methods [value=' + mode + ']' : '[data-mode=' + mode + ']').click();
    await frame();
    const a = await page.evaluate(([flat, spin]) => {
      const p = !flat ? screen(pos(chosen)) :
        spin ? hand.handles[1] : { x: hand.cx, y: hand.cy };
      return [Math.round(p.x), Math.round(p.y)];
    }, [flat, spin]);
    await drag(a, spin ? [a[0] - 16, a[1] + 85] : [a[0] + 106, a[1] - 46], !spin);
    await cancel(a);
  }
  await page.locator(flat ? '#methods [value=normal]' : '[data-mode=pull]').click();
  await page.locator(flat ? '#zoomIn' : '#closer').click();
  await frame();
  await drag([604, 358], [748, 298]);
  await cancel([604, 358]);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true
  });
  await page.waitForFunction(() => innerWidth === 390 && devicePixelRatio === 2);
  await frame();
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x: 189, y: 436 }]);
  await touch('touchMove', [{ x: 211, y: 570 }]);
  await expectArrow([211, 570], [189, 436]);
  await touch('touchEnd', []);
  assert.deepEqual(await frame(), []);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(file, 'OK');
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ['--disable-gpu-compositing', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    await check(browser, process.argv[2], true);
    await check(browser, process.argv[3], false);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
