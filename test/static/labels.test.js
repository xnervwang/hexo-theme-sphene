'use strict';

// Category and tag display labels on pages of another language, the share
// title of a category page, and the drop cap rule.

const test = require('node:test');
const assert = require('node:assert/strict');
const { page, read, tags, inner, decode } = require('../lib/output');

const text = html => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const metas = (html, property) => tags(html, 'meta').filter(m => m.property === property).map(m => decode(m.content));
const anchors = html => Array.from(html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g), m => text(m[1]));

test('an English page shows the English labels of a category and a tag', () => {
  const html = page('default', 'en/translated-pair/');
  assert.ok(anchors(html).includes('Programming'), 'the category link reads Programming');
  assert.ok(!anchors(html).includes('编程'));
  assert.ok(anchors(html).includes('Translation'), 'the tag chip reads Translation');
  assert.ok(!anchors(html).includes('翻译'));
});

test('the default language keeps the original names', () => {
  const html = page('default', 'translated-pair/');
  assert.ok(anchors(html).includes('编程'));
  assert.ok(anchors(html).includes('翻译'));
  assert.deepEqual(metas(html, 'article:tag').sort(), ['示例', '翻译']);
});

test('article:tag meta uses the label of the page language', () => {
  const values = metas(page('default', 'en/translated-pair/'), 'article:tag');
  assert.ok(values.includes('Translation'));
  assert.ok(!values.includes('翻译'));
  assert.ok(values.includes('示例'), 'a tag without a label keeps its name');
});

test('category, tag and all-categories pages use the labels on English pages', () => {
  assert.match(text(inner(page('default', 'en/categories/编程/'), 'h1')[0]), /^Programming$/);
  assert.match(text(inner(page('default', 'en/tags/翻译/'), 'h1')[0]), /^Translation$/);
  assert.ok(anchors(page('default', 'en/categories/')).includes('Programming'));
  assert.match(text(inner(page('default', 'categories/编程/'), 'h1')[0]), /^编程$/);
});

test('a category page names its section in the menu but keeps the site title for sharing', () => {
  const html = page('default', 'categories/编程/');
  const active = Array.from(html.matchAll(/<a\b[^>]*class="active"[^>]*>([\s\S]*?)<\/a>/g), m => text(m[1]));
  assert.ok(active.includes('技术'), 'the owning section is the active menu entry');
  assert.deepEqual(metas(html, 'og:title'), ['Sphene Test Site']);
});

test('the drop cap applies only to an opening paragraph, or one right after an opening quote block', () => {
  const css = read('default', 'css/sphene.css');
  assert.ok(css.includes('.post-body.drop-cap > p:first-child::first-letter'));
  assert.ok(css.includes('.post-body.drop-cap > blockquote:first-child + p::first-letter'));
  assert.ok(!/drop-cap[^{]*first-of-type/.test(css), 'no rule picks the first paragraph anywhere in the post');
});
