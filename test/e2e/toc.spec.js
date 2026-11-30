'use strict';

// The floating table of contents (post.toc.position: float, fold: auto):
// the fold above the text, the corner button and the drawer it opens.

const { test, expect } = require('./fixtures');

const NARROW = 720;

const fold = page => page.locator('.post .toc-fold');
const toggle = page => page.locator('.toc-toggle');
const drawer = page => page.locator('.toc-drawer');

async function scrollPastFold(page) {
  await page.evaluate(() => {
    const box = document.querySelector('.toc-fold').getBoundingClientRect();
    window.scrollTo(0, box.bottom + window.scrollY + 40);
  });
  await expect(toggle(page)).toHaveClass(/\bis-visible\b/);
}

test('the fold of a long post starts open on screens 720px and wider and closed on narrower ones', async ({ page, isMobile }) => {
  const widths = isMobile ? [page.viewportSize().width] : [1280, 719, 390];
  for (const width of widths) {
    if (!isMobile) await page.setViewportSize({ width, height: 800 });
    await page.goto('/long-guide/');
    const open = await fold(page).evaluate(el => el.open);
    expect(open, `fold open at ${width}px`).toBe(width >= NARROW);
  }
});

test('the fold of a short post starts closed at every width', async ({ page, isMobile }) => {
  const widths = isMobile ? [page.viewportSize().width] : [1280, 390];
  for (const width of widths) {
    if (!isMobile) await page.setViewportSize({ width, height: 800 });
    await page.goto('/short-notes/');
    expect(await fold(page).evaluate(el => el.open), `fold open at ${width}px`).toBe(false);
  }
});

test('the fold opens and closes from its summary', async ({ page }) => {
  await page.goto('/short-notes/');
  await fold(page).locator('summary').click();
  await expect(fold(page).locator('.toc-nav')).toBeVisible();
  await fold(page).locator('summary').click();
  await expect(fold(page).locator('.toc-nav')).toBeHidden();
});

test('the contents button appears once the fold has scrolled away and opens the drawer', async ({ page }) => {
  await page.goto('/long-guide/');
  await expect(toggle(page)).toHaveCount(1);
  await expect(toggle(page)).not.toHaveClass(/\bis-visible\b/);
  await scrollPastFold(page);
  await toggle(page).click();
  await expect(drawer(page)).toHaveClass(/\bis-open\b/);
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.toc-drawer-panel')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('.toc-drawer-panel').contains(document.activeElement))).toBe(true);
  await expect(page.locator('.toc-drawer-nav .toc-link')).toHaveCount(await page.locator('.toc-fold .toc-link').count());
});

test('Escape closes the drawer and gives the keyboard back to the button', async ({ page }) => {
  await page.goto('/long-guide/');
  await scrollPastFold(page);
  await toggle(page).click();
  await expect(drawer(page)).toHaveClass(/\bis-open\b/);
  await page.keyboard.press('Escape');
  await expect(drawer(page)).not.toHaveClass(/\bis-open\b/);
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle(page)).toBeFocused();
});

async function pickEntry(page, index) {
  await page.goto('/long-guide/');
  await scrollPastFold(page);
  await toggle(page).click();
  await expect(drawer(page)).toHaveClass(/\bis-open\b/);
  const link = page.locator('.toc-drawer-nav .toc-link').nth(index);
  const id = decodeURIComponent((await link.getAttribute('href')).slice(1));
  await link.click();
  return { link, heading: page.locator(`[id="${id}"]`) };
}

test('an entry in the drawer goes to its heading; the drawer closes on narrow screens and stays open on wide ones', async ({ page }) => {
  const { heading } = await pickEntry(page, 4);
  await expect.poll(() => heading.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeGreaterThanOrEqual(-2);
  await expect.poll(() => heading.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeLessThan(160);
  if (page.viewportSize().width < NARROW) {
    await expect(drawer(page)).not.toHaveClass(/\bis-open\b/);
    await expect(heading).toBeFocused();
  } else {
    await expect(drawer(page)).toHaveClass(/\bis-open\b/);
  }
});

test('on wide screens the keyboard stays on the picked entry in the open drawer', async ({ page, browserName }) => {
  test.skip(page.viewportSize().width < NARROW, 'narrow screens close the drawer instead');
  test.fixme(browserName === 'firefox', 'Firefox moves to the heading after the timeout with which sphene.js gives the focus back to the entry, and leaves the focus on <body>, outside the modal drawer');
  const { link } = await pickEntry(page, 4);
  await expect(drawer(page)).toHaveClass(/\bis-open\b/);
  await expect(link).toBeFocused();
});

test('a post without headings has no fold, button or drawer', async ({ page }) => {
  await page.goto('/no-headings/');
  await expect(page.locator('.post-body')).toBeVisible();
  await expect(page.locator('.toc-fold, .toc-nav, .toc-toggle, .toc-drawer')).toHaveCount(0);
});

test('a post in a section that turns the contents off has none', async ({ page }) => {
  await page.goto('/city-walk/');
  await expect(page.locator('.post-body')).toBeVisible();
  await expect(page.locator('.toc-fold, .toc-toggle, .toc-drawer')).toHaveCount(0);
});
