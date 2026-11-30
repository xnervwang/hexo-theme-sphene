'use strict';

// Post lists: section thumbnails, pagination text, and the not-found page.

const { test, expect } = require('./fixtures');

const row = (page, title) => page.locator('.post-index .entry', { has: page.locator('.entry-title a', { hasText: title }) });

test.describe('sections and thumbnails', () => {
  test('a life post with an image shows a thumbnail between its number and its title', async ({ page }) => {
    await page.goto('/life/');
    const entry = row(page, '城市散步');
    const thumb = entry.locator('.entry-thumb img');
    await expect(thumb).toBeVisible();
    await expect(thumb).toHaveAttribute('src', '/city-walk/street.png');
    await expect.poll(() => thumb.evaluate(img => img.complete && img.naturalWidth)).toBeGreaterThan(0);
    const [no, box, title] = await Promise.all(['.entry-no', '.entry-thumb', '.entry-title'].map(s => entry.locator(s).boundingBox()));
    expect(box.x).toBeGreaterThanOrEqual(no.x + no.width - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(title.x + 1);
  });

  test('a life post without an image shows no thumbnail, as no placeholder is set', async ({ page }) => {
    await page.goto('/life/');
    await expect(row(page, '安静的早晨')).toBeVisible();
    await expect(row(page, '安静的早晨').locator('.entry-thumb')).toHaveCount(0);
  });

  test('tech section rows have no thumbnails', async ({ page }) => {
    await page.goto('/tech/');
    await expect(page.locator('.post-index .entry').first()).toBeVisible();
    await expect(page.locator('.post-index .entry-thumb')).toHaveCount(0);
  });

  test('a post placed in a section by its front-matter is listed there', async ({ page }) => {
    await page.goto('/tech/page/3/');
    await expect(row(page, '归入技术栏目的游记')).toBeVisible();
    await page.goto('/life/');
    await expect(row(page, '归入技术栏目的游记')).toHaveCount(0);
  });
});

test.describe('pagination', () => {
  for (const [address, older, newer] of [['/', '下一页 →', '← 上一页'], ['/zh-tw/', '下一頁 →', '← 上一頁'], ['/en/', 'Older posts →', '← Newer posts']]) {
    test(`reads "${older}" and "${newer}" on ${address}`, async ({ page }) => {
      await page.goto(address);
      await expect(page.locator('.post-index .entry')).toHaveCount(5);
      const next = page.locator('.pagination [rel="next"]');
      await expect(next).toHaveText(older);
      await next.click();
      await expect(page).toHaveURL(new RegExp(address.replace(/\//g, '\\/') + 'page\\/2\\/$'));
      await expect(page.locator('.pagination [rel="prev"]')).toHaveText(newer);
    });
  }
});

test.describe('not-found page', () => {
  test('an address that does not exist gets status 404 and the not-found page', async ({ page }) => {
    const response = await page.goto('/no-such-page/');
    expect(response.status()).toBe(404);
    await expect(page.locator('.not-found-title')).toHaveText('页面不存在');
    await expect(page.locator('.not-found-body')).toContainText('可以回到首页');
    await page.locator('.not-found-home').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.post-index .entry').first()).toBeVisible();
  });

  test('the English not-found page uses the English interface text', async ({ page }) => {
    await page.goto('/en/404.html');
    await expect(page.locator('.not-found-title')).toHaveText('Page not found');
    await expect(page.locator('.not-found-home')).toHaveText('Back to the home page');
  });
});
