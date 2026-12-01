'use strict';

// Page layout in every browser project: no horizontal scrolling on any kind
// of page, the header on one row on wide screens, a usable menu on narrow
// ones, and wide content that scrolls inside its own box. One screenshot per
// project and page kind goes to e2e/screenshots/ for review; they are not
// compared with a baseline, since fonts differ from system to system.

const path = require('path');
const { test, expect, overflow } = require('./fixtures');
const { PAGE_TYPES, settleFonts, settleTags } = require('./pages');

const SHOTS = path.join(__dirname, 'screenshots');

async function open(page, address) {
  await page.goto(address);
  if (address.startsWith('/tags/') && address.length === '/tags/'.length) await settleTags(page);
  await settleFonts(page);
}

test.describe('no horizontal scrolling', () => {
  for (const [type, address] of PAGE_TYPES) {
    test(`${type} (${address}) fits the viewport`, async ({ page }, testInfo) => {
      await open(page, address);
      expect(await overflow(page)).toBeLessThanOrEqual(1);
      const file = path.join(SHOTS, testInfo.project.name, type + '.png');
      await page.screenshot({ path: file, fullPage: true });
      await testInfo.attach(type, { path: file, contentType: 'image/png' });
    });
  }
});

test.describe('wide content stays inside the text column', () => {
  test('long code lines, wide tables and long URLs do not widen the page', async ({ page }) => {
    await open(page, '/long-guide/');
    const viewport = page.viewportSize().width;
    const boxes = await page.evaluate(() => {
      const box = el => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, scroll: el.scrollWidth, client: el.clientWidth };
      };
      const url = Array.from(document.querySelectorAll('.post-body p')).find(p => p.textContent.includes('https://example.com/a/very/long/'));
      return {
        code: Array.from(document.querySelectorAll('.post-body figure.highlight')).map(box),
        tables: Array.from(document.querySelectorAll('.post-body table')).filter(t => !t.closest('figure.highlight')).map(box),
        url: url ? box(url) : null,
        body: box(document.querySelector('.post-body'))
      };
    });
    expect(boxes.code.length).toBeGreaterThanOrEqual(3);
    expect(boxes.tables.length).toBe(1);
    expect(boxes.url).not.toBeNull();
    for (const b of [...boxes.code, ...boxes.tables, boxes.url, boxes.body]) {
      expect(b.left).toBeGreaterThanOrEqual(-1);
      expect(b.right).toBeLessThanOrEqual(viewport + 1);
    }
    // The longest code line and the twelve-column table scroll inside their own boxes.
    expect(boxes.code.some(b => b.scroll > b.client + 1)).toBe(true);
    if (viewport < 720) expect(boxes.tables[0].scroll).toBeGreaterThan(boxes.tables[0].client + 1);
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });
});

test.describe('header', () => {
  for (const width of [1000, 1440]) {
    for (const [lang, address] of [['zh-CN', '/'], ['zh-TW', '/zh-tw/'], ['en', '/en/'], ['zh-CN post', '/long-guide/']]) {
      test(`is one row at ${width}px in ${lang}`, async ({ page, isMobile }) => {
        test.skip(isMobile, 'phones and tablets are narrower than this viewport');
        await page.setViewportSize({ width, height: 900 });
        await open(page, address);
        const rows = await page.evaluate(() => {
          const rect = el => el.getBoundingClientRect();
          const brand = rect(document.querySelector('.site-header .brand'));
          const items = Array.from(document.querySelector('.site-nav').children).map(rect);
          return {
            beside: items.every(r => r.top < brand.bottom && r.bottom > brand.top),
            oneLine: items.every(r => r.top < items[0].bottom && r.bottom > items[0].top),
            right: Math.max(...items.map(r => r.right)),
            header: rect(document.querySelector('.site-header')).right
          };
        });
        expect(rows.oneLine, 'menu entries on one line').toBe(true);
        expect(rows.beside, 'menu beside the site title').toBe(true);
        expect(rows.right).toBeLessThanOrEqual(rows.header + 1);
      });
    }
  }
});

test.describe('narrow screens', () => {
  test('every menu entry is on screen and the menu opens its pages', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'runs on the phone and tablet projects');
    await open(page, '/');
    const width = page.viewportSize().width;
    const entries = page.locator('.site-nav > a, .site-nav > button, .site-topbar .nav-lang a');
    expect(await entries.count()).toBeGreaterThanOrEqual(8);
    for (const box of await entries.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()))) {
      expect(box.width).toBeGreaterThan(0);
      expect(box.left).toBeGreaterThanOrEqual(-1);
      expect(box.right).toBeLessThanOrEqual(width + 1);
    }
    await page.locator('.site-nav > a[href="/about/"]').click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator('h1.page-title')).toHaveText('关于');
  });
});

test.describe('without the font service and the CDN', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.route('**/*', route => (route.request().url().startsWith(baseURL) ? route.continue() : route.abort()));
  });

  for (const [type, address, text] of [
    ['home', '/', '.post-index .entry-title'],
    ['long post', '/long-guide/', '.post-body p'],
    ['zh-TW post', '/zh-tw/long-guide/', '.post-body p'],
    ['en home', '/en/', '.post-index .entry-title']
  ]) {
    test(`${type} fits the viewport and its text is readable`, async ({ page }) => {
      await page.goto(address);
      await settleFonts(page, { blocked: true });
      expect(await overflow(page)).toBeLessThanOrEqual(1);
      const first = page.locator(text).first();
      await expect(first).toBeVisible();
      const look = await first.evaluate(el => {
        const style = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { size: parseFloat(style.fontSize), color: style.color, visibility: style.visibility, opacity: Number(style.opacity), width: r.width, height: r.height, text: el.textContent.trim().length };
      });
      expect(look.text).toBeGreaterThan(4);
      expect(look.size).toBeGreaterThanOrEqual(14);
      expect(look.visibility).toBe('visible');
      expect(look.opacity).toBe(1);
      expect(look.color).not.toMatch(/rgba\([^)]*,\s*0\)|transparent/);
      expect(look.width).toBeGreaterThan(20);
      expect(look.height).toBeGreaterThan(10);
    });
  }

  test('the page of all tags falls back to the plain list when its library cannot load', async ({ page }) => {
    await page.goto('/tags/');
    await settleTags(page);
    await expect(page.locator('#sphene-tags')).not.toHaveClass(/\bis-drawn\b/);
    const list = page.locator('#sphene-tags .tag-cloud');
    await expect(list).toBeVisible();
    await expect(list.locator('li')).toHaveCount(Number(await page.locator('.list-count').textContent()));
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });
});
