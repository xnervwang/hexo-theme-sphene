'use strict';

// The four styles of the page of all tags. graph and wordcloud load their
// library from the CDN, as on a real site.

const { test, expect, variant } = require('./fixtures');
const { settleFonts, settleTags } = require('./pages');

const card = page => page.locator('.tags-card.is-visible');
const tagCount = async page => Number(await page.locator('.list-count').textContent());

async function openStyle(page, name) {
  await page.goto(variant(name, 'tags/'));
  await settleTags(page);
  await settleFonts(page);
}

const TAG_PAGE = /\/tags\/[^/]+\/$/;

test.describe('graph', () => {
  test('draws one node per tag, shows a card on hover and opens the tag on click', async ({ page }) => {
    await openStyle(page, 'default');
    await expect(page.locator('#sphene-tags')).toHaveClass(/\bis-drawn\b/);
    const nodes = page.locator('.tags-graph-node');
    await expect(nodes).toHaveCount(await tagCount(page));
    await expect(page.locator('.tags-graph-links line').first()).toBeAttached();
    const node = nodes.first();
    const name = await node.locator('text').textContent();
    await node.locator('circle').hover();
    await expect(card(page).locator('.tags-card-name')).toHaveText(name);
    await expect(node).toHaveClass(/\bis-focus\b/);
    await node.locator('circle').click();
    await expect(page).toHaveURL(TAG_PAGE);
    await expect(page.locator('h1.list-title')).toHaveText(name);
  });

  test('on a touch screen the first tap shows the card and the second opens the tag', async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'runs on the touch projects');
    await openStyle(page, 'default');
    const circle = page.locator('.tags-graph-node circle').first();
    await circle.tap();
    await expect(card(page)).toBeVisible();
    await expect(page).toHaveURL(/\/tags\/$/);
    await circle.tap();
    await expect(page).toHaveURL(TAG_PAGE);
  });
});

test.describe('sphere', () => {
  // Without motion the sphere stands still, so a tag stays under the pointer.
  test.use({ reducedMotion: 'reduce' });

  // The tag drawn nearest the reader, which nothing covers.
  const front = page => page.locator('.tags-sphere-tag').evaluateAll(els => {
    let best = 0;
    els.forEach((el, i) => { if (Number(el.style.zIndex) > Number(els[best].style.zIndex)) best = i; });
    return best;
  });

  test('places one label per tag, shows a card on hover and opens the tag on click', async ({ page }) => {
    await openStyle(page, 'tags-sphere');
    await expect(page.locator('#sphene-tags')).toHaveClass(/\bis-drawn\b/);
    const tags = page.locator('.tags-sphere-tag');
    await expect(tags).toHaveCount(await tagCount(page));
    const tag = tags.nth(await front(page));
    const name = await tag.textContent();
    await tag.hover();
    await expect(card(page).locator('.tags-card-name')).toHaveText(name);
    await tag.click();
    await expect(page).toHaveURL(TAG_PAGE);
    await expect(page.locator('h1.list-title')).toHaveText(name);
  });

  test('on a touch screen the first tap shows the card and the second opens the tag', async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'runs on the touch projects');
    await openStyle(page, 'tags-sphere');
    const tag = page.locator('.tags-sphere-tag').nth(await front(page));
    await tag.tap();
    await expect(card(page)).toBeVisible();
    await expect(page).toHaveURL(/\/tags\/$/);
    await tag.tap();
    await expect(page).toHaveURL(TAG_PAGE);
  });
});

test.describe('wordcloud', () => {
  test('lays out one word per tag, shows a card on hover and opens the tag on click', async ({ page }) => {
    await openStyle(page, 'tags-wordcloud');
    await expect(page.locator('#sphene-tags')).toHaveClass(/\bis-drawn\b/);
    const words = page.locator('.tags-wordcloud-box [data-tag]');
    await expect(words).toHaveCount(await tagCount(page));
    const word = words.first();
    const name = await word.textContent();
    await word.hover();
    await expect(card(page).locator('.tags-card-name')).toHaveText(name);
    await word.click();
    await expect(page).toHaveURL(TAG_PAGE);
    await expect(page.locator('h1.list-title')).toHaveText(name);
  });
});

test.describe('index', () => {
  test('lists every tag under its initial, shows a card on hover and lists the posts on click', async ({ page }) => {
    await openStyle(page, 'tags-index');
    const entries = page.locator('.tag-index-entry');
    await expect(entries).toHaveCount(await tagCount(page));
    await expect(page.locator('.tag-index-key').first()).toHaveText(/^[#A-Z]$/);
    const entry = entries.first();
    const summary = entry.locator('summary');
    await summary.hover();
    await expect(card(page).locator('.tags-card-name')).toHaveText(await entry.locator('.tag-index-name').textContent());
    await summary.click();
    const post = entry.locator('.tag-index-posts a').first();
    await expect(post).toBeVisible();
    const href = await post.getAttribute('href');
    await post.click();
    await expect(page).toHaveURL(new RegExp(href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
    await expect(page.locator('h1.post-title')).toBeVisible();
  });
});

test('every style keeps the plain list of tags in the page for screen readers', async ({ page }) => {
  for (const name of ['default', 'tags-sphere', 'tags-wordcloud']) {
    await openStyle(page, name);
    await expect(page.locator('#sphene-tags .tag-cloud a')).toHaveCount(await tagCount(page));
  }
});
