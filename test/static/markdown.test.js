'use strict';

// The markup hexo-renderer-markdown-it writes with its bundled plugins, as
// the theme lists, converts and copies it; and the same post rendered by
// hexo-renderer-marked in the marked variant.

const test = require('node:test');
const assert = require('node:assert/strict');
const { page, inner, decode } = require('../lib/output');

const tocTexts = html => Array.from(html.matchAll(/<span class="toc-text">([^<]*)<\/span>/g), m => decode(m[1]));

test('headings carry a permalink anchor to themselves', () => {
  const html = page('default', 'long-guide/');
  const headings = Array.from(html.matchAll(/<h([23]) id="([^"]+)"><a class="header-anchor" href="#([^"]+)">/g));
  assert.ok(headings.length >= 10, 'headings with anchors ' + headings.length);
  for (const [, , id, href] of headings) assert.equal(decodeURIComponent(href), decode(id));
});

test('table of contents entries read the heading text without the anchor symbol', () => {
  for (const variant of ['default', 'marked']) {
    const texts = tocTexts(page(variant, 'long-guide/'));
    assert.ok(texts.length >= 10, `${variant}: ${texts.length} entries`);
    assert.equal(texts[0], '第一部分：段落与引用', variant);
    for (const text of texts) assert.doesNotMatch(text, /[¶§#]/, variant);
  }
});

test('footnotes, superscript, subscript and abbreviations are rendered', () => {
  const html = page('default', 'long-guide/');
  assert.match(html, /<sup class="footnote-ref"><a href="#fn1" id="fnref1">\[1\]<\/a><\/sup>/);
  assert.match(html, /<section class="footnotes">[\s\S]*<li id="fn1" class="footnote-item"><p>脚注的内容，提到软件和内存，以及 /);
  assert.match(html, /H<sub>2<\/sub>O/);
  assert.match(html, /x<sup>2<\/sup>/);
  assert.match(html, /<abbr title="Hyper Text Markup Language">HTML<\/abbr>/);
});

test('the zh-TW copy converts footnotes and keeps their links', () => {
  const html = page('default', 'zh-tw/long-guide/');
  assert.match(html, /<sup class="footnote-ref"><a href="#fn1" id="fnref1">\[1\]<\/a><\/sup>/);
  assert.match(html, /<li id="fn1" class="footnote-item"><p>腳註的內容，提到軟體和記憶體，以及 /);
});

test('the marked variant renders the same post with its own heading ids', () => {
  const html = page('marked', 'long-guide/');
  assert.match(html, /<h2 id="[^"]+">/);
  assert.doesNotMatch(html, /class="header-anchor"/);
  assert.equal(inner(html, 'pre').length, inner(page('default', 'long-guide/'), 'pre').length);
});
