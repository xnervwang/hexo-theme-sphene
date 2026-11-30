'use strict';

// Each option variant writes the markup its option promises. The variants
// are defined in site/variants.js; every one builds under /v/<name>/.

const test = require('node:test');
const assert = require('node:assert/strict');
const { page, read, tags } = require('../lib/output');

const article = (variant, address) => (page(variant, address).match(/<article class="post([^"]*)"/) || [])[1] || '';
const FOLD_SCRIPT = /<details class="toc-fold">\s*<summary>[\s\S]*?<\/details>\s*<script>[^<]*matchMedia\('\(min-width: 720px\)'\)/;

test('toc float, the default: a fold above the text and no side column', () => {
  assert.match(article('default', 'long-guide/'), /\btoc-float\b/);
  assert.match(page('default', 'long-guide/'), /<details class="toc-fold"/);
  assert.doesNotMatch(page('default', 'long-guide/'), /class="post-side"/);
});

for (const side of ['right', 'left']) {
  const variant = side === 'right' ? 'toc-right' : 'toc-left-column';
  test(`toc ${side}: a side column with the contents, and the fold for narrow screens`, () => {
    const html = page(variant, 'long-guide/');
    assert.match(article(variant, 'long-guide/'), new RegExp('\\btoc-' + side + '\\b'));
    assert.match(html, /<aside class="post-side">\s*<nav class="toc-nav toc-side"/);
    assert.match(html, /<details class="toc-fold">/);
  });
}

test('fold auto: long posts open from a script on wide screens, short posts start closed', () => {
  assert.match(page('default', 'long-guide/'), FOLD_SCRIPT);
  assert.doesNotMatch(page('default', 'long-guide/'), /<details class="toc-fold" open/);
  assert.match(page('default', 'short-notes/'), /<details class="toc-fold">/);
  assert.doesNotMatch(page('default', 'short-notes/'), /matchMedia\('\(min-width: 720px\)'\)/);
});

test('fold open: every post starts with the fold open', () => {
  assert.match(page('fold-open', 'long-guide/'), /<details class="toc-fold" open>/);
  assert.match(page('fold-open', 'short-notes/'), /<details class="toc-fold" open>/);
});

test('fold closed: every post starts with the fold closed and no script opens it', () => {
  for (const address of ['long-guide/', 'short-notes/']) {
    const html = page('fold-closed', address);
    assert.match(html, /<details class="toc-fold">/);
    assert.doesNotMatch(html, /matchMedia\('\(min-width: 720px\)'\)/);
  }
});

test('a post without headings and a post in a section without contents get no table of contents', () => {
  for (const address of ['no-headings/', 'city-walk/']) {
    const html = page('default', address);
    assert.doesNotMatch(html, /class="toc-fold"|class="toc-nav|has-toc/, address);
  }
});

test('meta inline, the default: the metadata under the title', () => {
  assert.match(article('default', 'long-guide/'), /\bmeta-inline\b/);
  assert.match(page('default', 'long-guide/'), /<div class="post-info">/);
});

for (const variant of ['meta-column', 'toc-left-column']) {
  test(`meta column (${variant}): the metadata in a column beside the text`, () => {
    assert.match(article(variant, 'long-guide/'), /\bmeta-column\b/);
    assert.match(page(variant, 'long-guide/'), /<aside class="post-meta">/);
  });
}

for (const [variant, style, library] of [
  ['default', 'graph', 'd3@7.9.0'],
  ['tags-sphere', 'sphere', null],
  ['tags-wordcloud', 'wordcloud', 'wordcloud@1.2.3'],
  ['tags-index', 'index', null]
]) {
  test(`tags page style ${style}: the style, its library and the plain list`, () => {
    const html = page(variant, 'tags/');
    const [view] = tags(html, 'div').filter(attrs => attrs.id === 'sphene-tags');
    assert.equal(view['data-style'], style);
    if (library) assert.ok(view['data-library'].includes(library), view['data-library']);
    else assert.equal(view['data-library'], undefined);
    const count = Number((html.match(/<p class="list-count">(\d+)<\/p>/) || [])[1]);
    assert.ok(count >= 5, 'tag count ' + count);
    if (style === 'index') {
      assert.equal((html.match(/<details class="tag-index-entry">/g) || []).length, count);
    } else {
      assert.equal((html.match(/<ul class="tag-cloud">([\s\S]*?)<\/ul>/)[1].match(/<li>/g) || []).length, count);
    }
  });
}

for (const [variant, position] of [['default', 'left'], ['thumb-right', 'right'], ['thumb-card', 'card']]) {
  test(`thumbnail ${position}: rows of the life section carry it`, () => {
    assert.match(page(variant, 'life/'), new RegExp('<li class="entry has-thumb thumb-' + position + '"'));
  });
}

test('thumbnail ratio from the site config reaches the style overrides', () => {
  assert.match(page('thumb-card', ''), /--thumb-ratio: 16 \/ 9/);
});

test('i18n off: no language copies, no language switch, no hreflang', () => {
  assert.equal(read('no-i18n', 'zh-tw/'), null);
  assert.equal(read('no-i18n', 'en/search.xml'), null);
  const html = page('no-i18n', 'translated-pair/');
  assert.doesNotMatch(html, /class="nav-lang"|hreflang=/);
  assert.match(html, /<html lang="zh-CN">/);
});

test('search off: no search button, dialog or client settings', () => {
  const html = page('no-search', '');
  assert.doesNotMatch(html, /data-search-open|id="search"|"search":\{/);
});

test('search on, the default: button, dialog and the address of the index', () => {
  const html = page('default', '');
  assert.match(html, /data-search-open/);
  assert.match(html, /<div class="search" id="search" hidden>/);
  assert.match(html, /"search":\{"path":"\/search\.xml"/);
});

test('invalid option values fall back to the first allowed value', () => {
  assert.match(article('invalid', 'long-guide/'), /\bmeta-inline\b.*\btoc-float\b/);
  assert.match(page('invalid', 'tags/'), /data-style="graph"/);
  assert.doesNotMatch(page('invalid', ''), /--paper-texture/);
});

test('an invalid menu entry is left out and an invalid analytics ID writes no script', () => {
  const html = page('invalid', '');
  const nav = html.match(/<nav class="site-nav">([\s\S]*?)<\/nav>/)[1];
  assert.doesNotMatch(nav, /travel/i);
  assert.doesNotMatch(html, /googletagmanager|UA-000000-1/);
});
