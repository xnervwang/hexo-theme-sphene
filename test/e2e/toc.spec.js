'use strict';

// The floating table of contents (post.toc.position: float). The fold above
// the text feeds two shapes of the same list. Where the margin right of the
// text is wide enough the contents dock in it as side notes
// (html.has-toc-dock); where it is not, a corner seal opens an index card.
// Tests branch on which of the two the page chose, not on a width.

const { test, expect } = require('./fixtures');

const NARROW = 720;
// Wider than the roughly 1368px at which the default 1000px layout leaves room
// in the margin for the docked contents.
const DOCK_WIDTH = 1440;

const fold = page => page.locator('.post .toc-fold');
const toggle = page => page.locator('.toc-toggle');
const drawer = page => page.locator('.toc-drawer');
const dock = page => page.locator('.toc-dock');

const hasDock = page => page.evaluate(() => document.documentElement.classList.contains('has-toc-dock'));

async function scrollPastFold(page) {
  await page.evaluate(() => {
    const box = document.querySelector('.toc-fold').getBoundingClientRect();
    window.scrollTo(0, box.bottom + window.scrollY + 40);
  });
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

// --- The seal and index card, where the margin is too narrow to dock ---

test('where the margin is too narrow the contents fall back to the seal, not the dock', async ({ page }) => {
  await page.goto('/long-guide/');
  expect(await hasDock(page)).toBe(false);
  await scrollPastFold(page);
  await expect(dock(page)).toBeHidden();
  await expect(toggle(page)).toHaveClass(/\bis-visible\b/);
});

test('the seal appears once the fold has scrolled away and opens the card', async ({ page }) => {
  await page.goto('/long-guide/');
  await expect(toggle(page)).toHaveCount(1);
  await expect(toggle(page)).not.toHaveClass(/\bis-visible\b/);
  await scrollPastFold(page);
  await expect(toggle(page)).toHaveClass(/\bis-visible\b/);
  await toggle(page).click();
  await expect(drawer(page)).toHaveClass(/\bis-open\b/);
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.toc-drawer-panel')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('.toc-drawer-panel').contains(document.activeElement))).toBe(true);
  await expect(page.locator('.toc-drawer-nav .toc-link')).toHaveCount(await page.locator('.toc-fold .toc-link').count());
});

test('Escape closes the card and gives the keyboard back to the seal', async ({ page }) => {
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

test('an entry in the card goes to its heading; the card closes on narrow screens and stays open on wide ones', async ({ page }) => {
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

test('on wide screens the keyboard stays on the picked entry in the open card', async ({ page }) => {
  test.skip(page.viewportSize().width < NARROW, 'narrow screens close the card instead');
  const { link } = await pickEntry(page, 4);
  await expect(drawer(page)).toHaveClass(/\bis-open\b/);
  await expect(link).toBeFocused();
});

// --- The docked contents, where the margin is wide enough ---

test('on a wide margin the contents dock in it, fade in past the fold and list every chapter', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones and tablets are too narrow to dock the contents');
  await page.setViewportSize({ width: DOCK_WIDTH, height: 900 });
  await page.goto('/long-guide/');
  expect(await hasDock(page)).toBe(true);
  await expect(toggle(page)).toHaveCSS('display', 'none');
  await expect(dock(page)).toBeHidden();
  await scrollPastFold(page);
  await expect(dock(page)).toBeVisible();
  const topLevel = await page.locator('.toc-fold .toc-nav > .toc > .toc-item').count();
  await expect(page.locator('.toc-dock-chapter')).toHaveCount(topLevel);
});

test('the dock opens the sections of the chapter being read and marks the current one', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones and tablets are too narrow to dock the contents');
  await page.setViewportSize({ width: DOCK_WIDTH, height: 900 });
  await page.goto('/long-guide/');
  const chapter = page.locator('.toc-dock-chapter').filter({ has: page.locator('.toc-dock-sections') }).first();
  const firstSection = chapter.locator('.toc-dock-sections a').first();
  const id = decodeURIComponent((await firstSection.getAttribute('href')).slice(1));
  await page.evaluate(anchor => document.getElementById(anchor).scrollIntoView(), id);
  await expect(dock(page)).toBeVisible();
  await expect(chapter).toHaveClass(/\bis-current\b/);
  await expect(chapter.locator('.toc-dock-sections')).toBeVisible();
  await expect(chapter.locator('.toc-dock-sections a[aria-current]')).toHaveCount(1);
});

test('a dock entry goes to its heading, updates the address and keeps the focus on it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones and tablets are too narrow to dock the contents');
  await page.setViewportSize({ width: DOCK_WIDTH, height: 900 });
  await page.goto('/long-guide/');
  await scrollPastFold(page);
  await expect(dock(page)).toBeVisible();
  const link = page.locator('.toc-dock-list > .toc-dock-chapter:nth-child(3) > a');
  const href = await link.getAttribute('href');
  const id = decodeURIComponent(href.slice(1));
  const heading = page.locator(`[id="${id}"]`);
  await link.click();
  await expect.poll(() => heading.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeGreaterThanOrEqual(-2);
  await expect.poll(() => heading.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeLessThan(160);
  expect(decodeURIComponent(await page.evaluate(() => location.hash))).toBe(decodeURIComponent(href));
  await expect(link).toBeFocused();
});

// --- Posts with no contents ---

test('a post without headings has no fold, seal, card or dock', async ({ page }) => {
  await page.goto('/no-headings/');
  await expect(page.locator('.post-body')).toBeVisible();
  await expect(page.locator('.toc-fold, .toc-nav, .toc-toggle, .toc-drawer, .toc-dock')).toHaveCount(0);
});

test('a post in a section that turns the contents off has none', async ({ page }) => {
  await page.goto('/city-walk/');
  await expect(page.locator('.post-body')).toBeVisible();
  await expect(page.locator('.toc-fold, .toc-toggle, .toc-drawer, .toc-dock')).toHaveCount(0);
});
