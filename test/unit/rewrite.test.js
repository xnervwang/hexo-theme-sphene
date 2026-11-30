'use strict';

// The pass over rendered HTML that converts a page's text with OpenCC and
// moves its links to the page's language.

const test = require('node:test');
const assert = require('node:assert/strict');
const { REPO } = require('../lib/paths');
const { stubHexo } = require('../lib/stub-hexo');

const i18n = require(REPO + '/scripts/lib/i18n');
const { rewrite } = require(REPO + '/scripts/lib/rewrite');

function converter() {
  const hexo = stubHexo({ theme: { i18n: { enable: true, languages: ['zh-CN', 'zh-TW', 'en'] } } });
  i18n.originals.posts = () => [];
  i18n.originals.pages = () => [];
  i18n.load(hexo);
  const convert = i18n.converter(hexo, 'zh-TW');
  assert.equal(typeof convert, 'function', 'opencc-js is installed for the tests');
  return convert;
}

const toTraditional = html => rewrite(html, { convert: converter(), tag: 'zh-Hant' });

test('text is converted with the configured OpenCC table', () => {
  assert.equal(toTraditional('<p>软件和内存</p>'), '<p>軟體和記憶體</p>');
});

test('pre and code keep their text as written', () => {
  const html = '<pre><code class="js">// 软件\nconst 内存 = 1;</code></pre><p><code>软件包</code></p>';
  assert.equal(toTraditional(html), html);
});

test('an element with the class ignore-opencc keeps its text, and so do its children', () => {
  const html = '<p><span class="note ignore-opencc">软件<b>内存</b></span>软件</p>';
  assert.equal(toTraditional(html), '<p><span class="note ignore-opencc">软件<b>内存</b></span>軟體</p>');
});

test('an element with a lang of another language keeps its text', () => {
  assert.equal(toTraditional('<p lang="zh-Hans">软件</p><p lang="zh-Hant">软件</p>'), '<p lang="zh-Hans">软件</p><p lang="zh-Hant">軟體</p>');
});

test('scripts, styles and kbd are left alone', () => {
  const html = '<script>var a = "软件";</script><style>.x::after { content: "软件"; }</style><kbd>软件</kbd>';
  assert.equal(toTraditional(html), html);
});

test('alt and title are converted, addresses are not', () => {
  const out = toTraditional('<img src="/软件.png" alt="鼠标" title="内存"><a href="/软件/">软件</a>');
  assert.equal(out, '<img src="/软件.png" alt="滑鼠" title="記憶體"><a href="/软件/">軟體</a>');
});

test('a URL in the text is kept, the words around it are converted', () => {
  assert.equal(toTraditional('<p>软件 https://example.com/软件/ 内存</p>'), '<p>軟體 https://example.com/软件/ 記憶體</p>');
});

test('TeX is kept on pages that load MathJax', () => {
  const out = rewrite('<p>软件 $\\text{软件}$ 和 \\(\\text{内存}\\)</p>', { convert: converter(), tag: 'zh-Hant', math: true });
  assert.equal(out, '<p>軟體 $\\text{软件}$ 和 \\(\\text{内存}\\)</p>');
});

const toEnglish = html => rewrite(html, { tag: 'en', href: value => (value.startsWith('/') ? '/en' + value : value) });

test('links on the site move under the page language', () => {
  assert.equal(toEnglish('<a href="/notes/">Notes</a>'), '<a href="/en/notes/">Notes</a>');
});

test('links carrying hreflang, the language switch, stay as they are', () => {
  const html = '<a href="/notes/" hreflang="zh-Hans" data-sphene-lang="zh-CN">简</a>';
  assert.equal(toEnglish(html), html);
});

test('links off the site stay as they are', () => {
  const html = '<a href="https://example.org/notes/">elsewhere</a>';
  assert.equal(toEnglish(html), html);
});

test('a link whose text is its own address gets the new address as text', () => {
  assert.equal(toEnglish('<a href="/notes/">/notes/</a>'), '<a href="/en/notes/">/en/notes/</a>');
});

test('a link whose text is its own address written with character references gets the new address as text', () => {
  assert.equal(toEnglish('<a href="/notes/">&#x2F;notes&#x2F;</a>'), '<a href="/en/notes/">/en/notes/</a>');
});
