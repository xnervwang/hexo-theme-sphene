'use strict';

const { expect } = require('@playwright/test');

// One page of each kind on the test site, named for screenshots.
const PAGE_TYPES = [
  ['home', '/'],
  ['home-page-2', '/page/2/'],
  ['section-list', '/tech/'],
  ['section-list-thumbnails', '/life/'],
  ['long-post', '/long-guide/'],
  ['post-without-headings', '/no-headings/'],
  ['post-with-image', '/city-walk/'],
  ['tags', '/tags/'],
  ['tag', '/tags/示例/'],
  ['categories', '/categories/'],
  ['archive', '/archives/'],
  ['about', '/about/'],
  ['not-found', '/404.html'],
  ['en-home', '/en/'],
  ['en-translated-post', '/en/translated-pair/'],
  ['en-chinese-only-post', '/en/chinese-only/'],
  ['zh-tw-home', '/zh-tw/'],
  ['zh-tw-converted-post', '/zh-tw/long-guide/']
];

// Waits until the web font stylesheet, which the theme loads without
// blocking the first render, has been applied and every font face the page
// asked for has finished loading or failed. A page whose font requests are
// blocked never applies the stylesheet; the caller then passes blocked.
async function settleFonts(page, { blocked = false } = {}) {
  if (!blocked) {
    await expect.poll(() => page.evaluate(() => {
      const link = document.querySelector('link[rel="stylesheet"][href*="/css2?"]');
      return !link || link.media === 'all';
    })).toBe(true);
  }
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
}

// Waits until the page of all tags has drawn its style or fallen back to the list.
async function settleTags(page) {
  await expect(page.locator('#sphene-tags')).not.toHaveClass(/\bis-loading\b/);
}

module.exports = { PAGE_TYPES, settleFonts, settleTags };
