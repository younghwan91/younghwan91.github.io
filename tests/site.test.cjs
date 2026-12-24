// Behaviour checks for index.html in headless Chromium. How to run: docs/guide.md#tests
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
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
        // body clips sideways, so scrollWidth never shows an overflow: measure the content itself
        overflow: Math.max(...[...document.querySelectorAll('.win, .well *')].map(e => e.getBoundingClientRect().right)) - innerWidth,
        gap: Math.min(...boxes.slice(1).map((b, i) => b.left - boxes[i].right)),
        inset: boxes[0].left - document.querySelector('#w-timeline .well').getBoundingClientRect().left,
        track: document.querySelector('.trk').offsetWidth,
      };
    });
    assert.ok(r.overflow <= 0, `page overflows by ${r.overflow}px`);
    assert.ok(r.gap >= 0, `year labels overlap by ${-r.gap}px`);
    assert.ok(r.inset >= 2, `first year label is ${r.inset}px from the window border`);
    assert.ok(r.track >= 200, `timeline track is only ${r.track}px`);
  }));
}

test('every image loads', () => withPage(1280, 800, async page => {
  const broken = await page.evaluate(async () => {
    const images = [...document.images];
    for (const i of images) i.loading = 'eager';
    const ok = await Promise.all(images.map(i => i.decode().then(() => true, () => false)));
    return images.filter((_, n) => !ok[n]).map(i => i.getAttribute('src'));
  });
  assert.deepEqual(broken, []);
}));

test('reopening a window dragged off to the right does not shift the page', () => withPage(1366, 800, async page => {
  const bar = await page.locator('#w-about .bar b').boundingBox();
  await page.mouse.move(bar.x + 40, bar.y + 8);
  await page.mouse.down();
  await page.mouse.move(bar.x + 380, bar.y + 8, {steps: 5});
  await page.mouse.up();
  assert.ok((await page.locator('#w-about .bar b').boundingBox()).x > bar.x + 300, 'the window follows the drag');
  await page.click('[data-task=w-oss]');
  await page.click('[data-task=w-about]');
  await settle(page);
  assert.equal(await page.evaluate(() => scrollX), 0);
}));

test('reopening a window shows its title bar', async () => {
  for (const [width, height] of [[1366, 768], [1920, 1080]]) await withPage(width, height, async page => {
    await page.click('#w-about .min');
    await page.click('[data-task=w-about]');
    await settle(page);
    const top = await page.evaluate(() => document.getElementById('w-about').getBoundingClientRect().top);
    assert.ok(top >= 0 && top < height - 46, `title bar at ${top} in ${width}x${height}`);
  });
});

test('opening a window that was dragged mostly off screen brings it back', () => withPage(1366, 800, async page => {
  const bar = await page.locator('#w-oss .bar b').boundingBox();
  await page.mouse.move(bar.x + 1000, bar.y + 8);
  await page.mouse.down();
  await page.mouse.move(bar.x, bar.y + 8, {steps: 5});
  await page.mouse.up();
  await page.click('[data-task=w-oss]'); // minimize, then restore from the taskbar
  await page.click('[data-task=w-oss]');
  await settle(page);
  const box = await page.locator('#w-oss').boundingBox();
  assert.ok(box.x >= 0, `window starts at x ${box.x}`);
}));

test('the head describes the page for previews and search', () => withPage(1366, 800, async page => {
  const meta = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('meta[name],meta[property]')].map(m => [m.name || m.getAttribute('property'), m.content])));
  for (const key of ['description', 'og:title', 'og:description', 'og:type', 'og:url', 'og:image']) assert.ok(meta[key], key);
  const site = 'https://younghwan91.github.io/';
  assert.ok(meta['og:image'].startsWith(site));
  for (const file of [meta['og:image'].slice(site.length), await page.locator('link[rel=icon]').getAttribute('href')]) assert.ok(existsSync(path.join(__dirname, '..', file)), file);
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

test('prints readable columns without the desktop chrome', () => withPage(1366, 800, async page => {
  await page.setViewportSize({width: 718, height: 1000}); // A4 minus margins; the inline widths from the screen layout stay
  await page.evaluate(() => { for (const j of document.querySelectorAll('.job')) j.style.gridTemplateColumns = 'minmax(0,1fr) 620px'; document.getElementById('w-about').style.translate = '500px 0'; });
  await page.emulateMedia({media: 'print'});
  const r = await page.evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect();
    return {
      text: Math.min(...[...document.querySelectorAll('.job>div:first-child')].map(e => e.offsetWidth)),
      chrome: [...document.querySelectorAll('.task,.icons,.ctl')].filter(e => e.offsetParent || e.getClientRects().length).length,
      gap: box('w-edu').top - box('w-career').bottom,
      moved: getComputedStyle(document.getElementById('w-about')).translate,
    };
  });
  assert.ok(r.text > 500, `job text is only ${r.text}px wide`);
  assert.equal(r.chrome, 0);
  assert.equal(r.moved, 'none');
  assert.ok(r.gap >= 0, `Education overlaps Career by ${-r.gap}px`);
}));

test('a stalled font server does not hold back the first paint', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route(/^https?:/, () => {}); // never answered
  await page.goto(PAGE, {waitUntil: 'commit'});
  await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length, null, {timeout: 5000});
  await context.close();
});

test('the layout is fitted again when a web font arrives late', () => withPage(1366, 800, async page => {
  const runs = await page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 500)); // let the first layout finish
    let n = 0;
    new MutationObserver(() => n++).observe(document.querySelector('.pair'), {attributes: true, attributeFilter: ['style']});
    document.fonts.dispatchEvent(new Event('loadingdone'));
    await new Promise(r => setTimeout(r, 300));
    return n;
  });
  assert.ok(runs > 0, 'no refit after the font swap');
}));

test('the Hangul font request covers every Hangul character on the page', () => withPage(1366, 800, async page => {
  const [text, urls] = await page.evaluate(() => [document.body.innerText, [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href)]);
  const noto = new URL(urls.find(u => u.includes('Noto'))).searchParams.get('text');
  const missing = [...new Set(text.match(/[\u3131-\ud7a3]/g))].filter(c => !noto.includes(c));
  assert.deepEqual(missing, [], 'add these to &text= in the Noto Sans KR links');
}));

test('window title bars take up their space before the script adds them', async () => {
  const heights = [];
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({javaScriptEnabled, viewport: {width: 390, height: 800}});
    const page = await context.newPage();
    await page.route(/^https?:/, r => r.abort());
    await page.goto(PAGE);
    heights.push((await page.locator('#w-me .menu').boundingBox()).y);
    await context.close();
  }
  assert.equal(heights[0], heights[1]);
});

test('taskbar icons keep their size when buttons get narrow', () => withPage(844, 390, async page => {
  const widths = await page.locator('#tasks .btn>span').evaluateAll(s => s.map(e => e.offsetWidth));
  assert.deepEqual([...new Set(widths)], [16]);
}));

test('every desktop icon can be scrolled into view on a short laptop', () => withPage(1366, 650, async page => {
  const last = page.locator('.icons .dico').last();
  await page.mouse.wheel(0, 300);
  await settle(page);
  const b = await last.boundingBox();
  assert.ok(b.y >= 0 && b.y + b.height <= 604, `last icon spans ${b.y} to ${b.y + b.height}, taskbar starts at 604`);
}));

test('reduced motion opens windows without an animated scroll', () => withPage(1366, 800, async page => {
  const y = await page.evaluate(() => {
    document.querySelector('.icons [data-open=w-skills]').click();
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(scrollY))));
  });
  assert.ok(y > 1000, `scrolled to ${y} at once`);
}));

test('the page reads without JavaScript', async () => {
  const context = await browser.newContext({javaScriptEnabled: false});
  const page = await context.newPage();
  await page.route(/^https?:/, r => r.abort());
  await page.goto(PAGE);
  assert.ok(await page.getByText('NVIDIA PhysicsNeMo', {exact: true}).isVisible());
  for (const dead of ['#w-timeline', '#start', '.icons button']) assert.equal(await page.locator(dead).first().isVisible(), false, dead);
  await context.close();
});

test('Tab follows the visual order on phones and laptops', async () => {
  const first = page => page.evaluate(() => document.querySelector('.desk button').closest('.icons, .win').className);
  await withPage(390, 800, async page => {
    assert.match(await first(page), /win/);
    await page.setViewportSize({width: 1366, height: 800});
    await page.waitForFunction(() => document.querySelector('.desk').firstElementChild.className === 'icons', null, {timeout: 3000});
  });
});

test('opening a window from an icon or the Start menu moves focus into it', () => withPage(1366, 800, async page => {
  await page.focus('.icons [data-open=w-career]');
  await page.keyboard.press('Enter');
  assert.equal(await focused(page), 'w-career');
  await page.click('#start');
  await page.focus('#smenu [data-open=w-papers]');
  await page.keyboard.press('Enter');
  assert.equal(await focused(page), 'w-papers');
}));

test('screen readers can tell windows apart and read the timeline', () => withPage(1366, 800, async page => {
  for (const name of ['papers.txt - Notepad', 'Education']) {
    const region = page.getByRole('region', {name, exact: true});
    await region.getByRole('button', {name: `Minimize ${name}`}).waitFor();
    await region.getByRole('button', {name: `Close ${name}`}).waitFor();
  }
  const tree = await page.locator('#tl').ariaSnapshot();
  for (const part of ['2011 – 2014', '2015 – 2016', '2017 – 2021', '2022 – 2023', '2023 – 2025', '2025 – present', '5 in 2023, 2 in 2024, 3 in 2025']) assert.ok(tree.includes(part), part);
  assert.equal(await page.locator('[lang=ko]').count(), 2);
}));

test('inactive title bars are readable', () => withPage(1366, 800, async page => {
  const worst = await page.locator('.win:not(.active) .bar').first().evaluate(e => {
    const s = getComputedStyle(e);
    const lum = c => c.match(/\d+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    return Math.min(...s.backgroundImage.match(/rgb\([^)]+\)/g).map(c => (lum(s.color) + .05) / (lum(c) + .05)));
  });
  assert.ok(worst >= 4.5, `contrast ${worst.toFixed(2)}:1`);
}));

test('minimizing a window closes an open Start menu', () => withPage(1366, 800, async page => {
  await page.click('#start');
  await page.click('#w-about .min');
  assert.equal(await page.locator('#smenu').isVisible(), false);
}));

test('windows minimize, restore, close and reopen', () => withPage(1366, 800, async page => {
  const visible = () => page.locator('#w-edu').isVisible();
  await page.click('#w-edu .min');
  assert.equal(await visible(), false);
  await page.click('[data-task=w-edu]');
  assert.equal(await visible(), true);
  await page.click('[data-task=w-edu]'); // the active window's own button minimizes it
  assert.equal(await visible(), false);
  await page.click('[data-task=w-edu]');
  await page.click('#w-edu .x');
  assert.equal(await visible(), false);
  assert.equal(await page.locator('[data-task=w-edu]').count(), 0);
  await page.click('.icons [data-open=w-edu]');
  assert.equal(await visible(), true);
}));
