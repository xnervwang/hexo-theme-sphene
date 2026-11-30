'use strict';

// Code copy buttons, image zoom and the back-to-top button.

const { test, expect } = require('./fixtures');

test.describe('code copy button', () => {
  test('every code block gets one', async ({ page }) => {
    await page.goto('/long-guide/');
    const blocks = await page.locator('.post-body figure.highlight').count();
    expect(blocks).toBeGreaterThanOrEqual(3);
    await expect(page.locator('.post-body .code-block .code-copy')).toHaveCount(blocks);
    await expect(page.locator('.code-copy').first()).toHaveText('复制');
  });

  test('copies the code without line numbers and says so', async ({ page, context, browserName, baseURL }) => {
    // Only Chromium lets a test grant the clipboard permissions to read
    // the copied text back; the other browsers are checked by the label.
    const readBack = browserName === 'chromium';
    if (readBack) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseURL });
    await page.goto('/long-guide/');
    const block = page.locator('.post-body .code-block').first();
    const expected = await block.locator('td.code .line').evaluateAll(lines => lines.map(line => line.textContent).join('\n'));
    expect(expected).toContain('计算一组数字的平均值');
    await block.scrollIntoViewIfNeeded();
    await block.hover();
    const button = block.locator('.code-copy');
    await button.click();
    await expect(button).toHaveText('已复制');
    await expect(button).toHaveClass(/\bis-done\b/);
    // The Windows clipboard keeps line breaks as CRLF.
    if (readBack) expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(expected.replace(/\r\n/g, '\n'));
  });
});

test.describe('image zoom', () => {
  test('a click opens the image in a full-window view and Escape closes it', async ({ page }) => {
    await page.goto('/long-guide/');
    const image = page.locator('.post-body img.zoomable');
    await expect(image).toHaveCount(1);
    await image.scrollIntoViewIfNeeded();
    await image.click();
    const zoom = page.locator('.zoom');
    await expect(zoom).toHaveClass(/\bis-open\b/);
    await expect(zoom).toHaveAttribute('role', 'dialog');
    await expect(zoom.locator('img')).toHaveAttribute('src', /\/long-guide\/gradient\.png$/);
    await expect(page.locator('html')).toHaveClass(/\bzoom-open\b/);
    await page.keyboard.press('Escape');
    await expect(zoom).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveClass(/\bzoom-open\b/);
  });

  test('a click on the view closes it', async ({ page }) => {
    await page.goto('/long-guide/');
    const image = page.locator('.post-body img.zoomable');
    await image.scrollIntoViewIfNeeded();
    await image.click();
    await expect(page.locator('.zoom')).toHaveClass(/\bis-open\b/);
    await page.locator('.zoom').click();
    await expect(page.locator('.zoom')).toHaveCount(0);
  });
});

test.describe('back to top', () => {
  test('appears after the first screen and scrolls back to the top', async ({ page }) => {
    await page.goto('/long-guide/');
    const button = page.locator('.back-to-top');
    await expect(button).toHaveCount(1);
    await expect(button).not.toHaveClass(/\bis-visible\b/);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(button).toHaveClass(/\bis-visible\b/);
    await button.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(1);
    await expect(page.locator('#main')).toBeFocused();
    await expect(button).not.toHaveClass(/\bis-visible\b/);
  });
});
