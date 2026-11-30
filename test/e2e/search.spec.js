'use strict';

// The search dialog and the search index of each language.

const { test, expect } = require('./fixtures');

const dialog = page => page.locator('#search');
const input = page => page.locator('#search .search-input');
const status = page => page.locator('#search .search-status');
const results = page => page.locator('#search .search-results a');

async function openSearch(page, address) {
  await page.goto(address);
  await page.locator('.site-nav [data-search-open]').click();
  await expect(dialog(page)).toBeVisible();
  await expect(input(page)).toBeFocused();
}

test('finds a post of the page language by a word in its text', async ({ page }) => {
  await openSearch(page, '/');
  await input(page).fill('琥珀色');
  await expect(results(page)).toHaveCount(1);
  await expect(results(page).first()).toHaveAttribute('href', '/long-guide/');
  await expect(status(page)).toHaveText('找到 1 篇文章');
  await expect(results(page).first().locator('mark').first()).toHaveText('琥珀色');
});

test('does not find words that only the other languages use, and says so', async ({ page }) => {
  await openSearch(page, '/');
  await input(page).fill('marmalade');
  await expect(status(page)).toHaveText('没有找到相关文章');
  await expect(results(page)).toHaveCount(0);
});

test('the English search reads the English index', async ({ page }) => {
  await openSearch(page, '/en/');
  await input(page).fill('marmalade');
  await expect(results(page)).toHaveCount(1);
  await expect(results(page).first()).toHaveAttribute('href', '/en/translated-pair/');
  await input(page).fill('橘子酱');
  await expect(status(page)).toHaveText('No matching posts');
  await expect(results(page)).toHaveCount(0);
});

test('the zh-TW search finds converted text', async ({ page }) => {
  await openSearch(page, '/zh-tw/');
  await input(page).fill('記憶體');
  await expect(results(page).first()).toHaveAttribute('href', /^\/zh-tw\//);
});

test('a result opens its post', async ({ page }) => {
  await openSearch(page, '/');
  await input(page).fill('琥珀色');
  await results(page).first().click();
  await expect(page).toHaveURL(/\/long-guide\/$/);
});

// Opened from the keyboard: Safari does not focus a button that is clicked,
// so only a keyboard user is sure to have the focus on it to return to.
test('Escape closes the dialog and returns the keyboard to the search button', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('.site-nav [data-search-open]');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await expect(input(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(button).toBeFocused();
});

test('the slash key opens the dialog', async ({ page }) => {
  await page.goto('/');
  await page.locator('body').press('/');
  await expect(dialog(page)).toBeVisible();
  await expect(input(page)).toBeFocused();
});
