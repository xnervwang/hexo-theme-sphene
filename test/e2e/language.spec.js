'use strict';

// The language switch, the remembered choice and the first-visit redirect of
// the home page.

const { test, expect, asReader } = require('./fixtures');

const STORAGE_KEY = 'sphene-lang';

// Opens an address and returns the documents the main frame requested. The
// language script runs in <head>, so a redirect it decides on has asked for
// its document before the page it ran on has loaded.
async function open(page, address) {
  const documents = [];
  page.on('request', request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents.push(new URL(request.url()).pathname);
  });
  await page.goto(address, { waitUntil: 'commit' });
  await page.waitForLoadState('load');
  return documents;
}

test.describe('language switch', () => {
  for (const address of ['/', '/zh-tw/', '/en/']) {
    test(`lists every language with the current one marked on ${address}`, async ({ page }) => {
      await page.goto(address);
      const lang = page.locator('.site-header .nav-lang');
      await expect(lang).toBeVisible();
      await expect(lang.locator('a[data-sphene-lang]')).toHaveCount(2);
      await expect(lang.locator('[aria-current="true"]')).toHaveCount(1);
    });
  }

  test('opens the translation of a translated post', async ({ page }) => {
    await page.goto('/translated-pair/');
    await page.locator('.nav-lang a[data-sphene-lang="en"]').click();
    await expect(page).toHaveURL(/\/en\/translated-pair\/$/);
    await expect(page.locator('h1.post-title')).toHaveText('How to Make Marmalade');
    await page.locator('.nav-lang a[data-sphene-lang="zh-TW"]').click();
    await expect(page).toHaveURL(/\/zh-tw\/translated-pair\/$/);
    await expect(page.locator('h1.post-title')).toHaveText('果醬的作法');
  });

  test('opens the English page of a post that has no translation, marked Chinese only', async ({ page }) => {
    await page.goto('/chinese-only/');
    await page.locator('.nav-lang a[data-sphene-lang="en"]').click();
    await expect(page).toHaveURL(/\/en\/chinese-only\/$/);
    await expect(page.locator('.post-kicker .lang-only')).toHaveText('Chinese only');
    await expect(page.locator('h1.post-title')).toHaveText('只有中文的文章');
  });

  test('keeps the choice in localStorage', async ({ page }) => {
    await page.goto('/translated-pair/');
    await page.locator('.nav-lang a[data-sphene-lang="en"]').click();
    await expect(page).toHaveURL(/\/en\/translated-pair\/$/);
    expect(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY)).toBe('en');
  });
});

test.describe('a kept choice', () => {
  test.beforeEach(async ({ context }) => asReader(context));

  test('is followed by the home page and by every other page', async ({ page }) => {
    await page.goto('/translated-pair/');
    await page.locator('.nav-lang a[data-sphene-lang="en"]').click();
    await expect(page).toHaveURL(/\/en\/translated-pair\/$/);
    await open(page, '/');
    await expect(page).toHaveURL(/\/en\/$/);
    await open(page, '/long-guide/');
    await expect(page).toHaveURL(/\/en\/long-guide\/$/);
  });
});

for (const [locale, expected] of [['en-US', '/en/'], ['zh-TW', '/zh-tw/'], ['zh-HK', '/zh-tw/'], ['zh-CN', '/']]) {
  test.describe(`a first visit with the browser language ${locale}`, () => {
    test.use({ locale });
    test.beforeEach(async ({ context }) => asReader(context));

    test(`opens the home page at ${expected}`, async ({ page }) => {
      const documents = await open(page, '/');
      await expect(page).toHaveURL(new RegExp(expected.replace(/\//g, '\\/') + '$'));
      expect(documents).toEqual(expected === '/' ? ['/'] : ['/', expected]);
    });

    test('leaves a deep link where it is', async ({ page }) => {
      const documents = await open(page, '/long-guide/');
      expect(documents).toEqual(['/long-guide/']);
      await expect(page).toHaveURL(/\/long-guide\/$/);
    });
  });
}

test.describe('a crawler', () => {
  test.use({ locale: 'en-US', userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' });
  test.beforeEach(async ({ context }) => asReader(context));

  test('is not redirected from the home page', async ({ page }) => {
    const documents = await open(page, '/');
    expect(documents).toEqual(['/']);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
  });
});

test.describe('an automated browser', () => {
  test.use({ locale: 'en-US' });

  test('is not redirected from the home page', async ({ page }) => {
    await page.goto('/404.html');
    test.skip(!(await page.evaluate(() => navigator.webdriver)), 'this browser does not set navigator.webdriver under automation');
    const documents = await open(page, '/');
    expect(documents).toEqual(['/']);
  });
});

test('the English lists mark only the posts without an English version as Chinese only', async ({ page }) => {
  await page.goto('/en/page/2/');
  const row = title => page.locator('.post-index .entry', { has: page.locator('.entry-title a', { hasText: title }) });
  await expect(row('How to Make Marmalade').locator('.entry-lang')).toHaveCount(0);
  await expect(row('Field Notes').locator('.entry-lang')).toHaveCount(0);
  await expect(row('只有中文的文章').locator('.entry-lang')).toHaveText('Chinese only');
});
