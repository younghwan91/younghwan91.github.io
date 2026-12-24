// Behaviour checks for index.html in headless Chromium. How to run: docs/guide.md#tests
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const PAGE = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
let browser;
before(async () => { browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined}); });
after(() => browser.close());

// Opens the page without network access, runs fn, and fails on any uncaught page error.
async function withPage(width, height, fn, options = {}) {
  const context = await browser.newContext({viewport: {width, height}, reducedMotion: 'reduce', ...options});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, r => r.abort());
  await page.goto(PAGE);
  try { await fn(page); } finally { await context.close(); }
  assert.deepEqual(errors, []);
}
const settle = page => page.waitForTimeout(700); // smooth scroll + relayout
const focused = page => page.evaluate(() => {
  const e = document.activeElement;
  return e.dataset.task ? 'task:' + e.dataset.task : e.id || e.tagName;
});

for (const width of [320, 390, 601, 768, 900, 999, 1000, 1280, 1920]) {
  test(`layout holds at ${width}px`, () => withPage(width, 800, async page => {
    const r = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.axis span')].map(e => e.getBoundingClientRect()).filter(b => b.width);
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        gap: Math.min(...boxes.slice(1).map((b, i) => b.left - boxes[i].right)),
        track: document.querySelector('.trk').offsetWidth,
        broken: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src),
      };
    });
    assert.ok(r.overflow <= 0, `page overflows by ${r.overflow}px`);
    assert.ok(r.gap >= 0, `year labels overlap by ${-r.gap}px`);
    assert.ok(r.track >= 200, `timeline track is only ${r.track}px`);
    assert.deepEqual(r.broken, []);
  }));
}

test('reopening a window dragged off to the right does not shift the page', () => withPage(1366, 800, async page => {
  const bar = await page.locator('#w-about .bar b').boundingBox();
  await page.mouse.move(bar.x + 40, bar.y + 8);
  await page.mouse.down();
  await page.mouse.move(bar.x + 540, bar.y + 8, {steps: 5});
  await page.mouse.up();
  await page.click('[data-task=w-oss]');
  await page.click('[data-task=w-about]');
  await settle(page);
  assert.equal(await page.evaluate(() => scrollX), 0);
}));

test('an opened window is not left behind the taskbar', () => withPage(1366, 650, async page => {
  await page.click('#start');
  await page.click('#smenu [data-open=w-oss]');
  await settle(page);
  const [win, task] = await page.evaluate(() => [
    document.getElementById('w-oss').getBoundingClientRect().bottom,
    document.querySelector('.task').getBoundingClientRect().top]);
  assert.ok(win <= task, `window ends at ${win}, taskbar starts at ${task}`);
}));

test('title bars scroll on touch below the drag breakpoint', async () => {
  const touch = page => page.locator('#w-about .bar').evaluate(e => getComputedStyle(e).touchAction);
  await withPage(375, 700, async page => assert.equal(await touch(page), 'auto'));
  await withPage(1000, 700, async page => assert.equal(await touch(page), 'none'));
});

test('keyboard focus survives window actions', () => withPage(1366, 800, async page => {
  await page.focus('[data-task=w-oss]');
  await page.keyboard.press('Enter');
  assert.equal(await focused(page), 'task:w-oss');
  await page.focus('#w-oss .min');
  await page.keyboard.press('Enter');
  assert.equal(await focused(page), 'task:w-oss');
  await page.focus('#w-oss + .win .x');
  await page.keyboard.press('Enter');
  assert.equal(await focused(page), 'start');

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.getElementById('smenu').contains(document.activeElement)), 'Tab enters the open menu');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#smenu').isVisible(), false);
  assert.equal(await focused(page), 'start');
}));

test('phones have no task buttons, so focus falls back to Start', () => withPage(390, 800, async page => {
  await page.focus('#w-about .min');
  await page.keyboard.press('Enter');
  assert.equal(await focused(page), 'start');
}));

test('windows minimize, restore, close and reopen', () => withPage(1366, 800, async page => {
  const visible = () => page.locator('#w-edu').isVisible();
  await page.click('#w-edu .min');
  assert.equal(await visible(), false);
  await page.click('[data-task=w-edu]');
  assert.equal(await visible(), true);
  await page.click('#w-edu .x');
  assert.equal(await visible(), false);
  assert.equal(await page.locator('[data-task=w-edu]').count(), 0);
  await page.click('.icons [data-open=w-edu]');
  assert.equal(await visible(), true);
}));
