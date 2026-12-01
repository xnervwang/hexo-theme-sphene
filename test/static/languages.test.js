'use strict';

// The copies of the site in other languages: search indexes, converted text,
// code blocks and links.

const test = require('node:test');
const assert = require('node:assert/strict');
const { page, read, inner, tags, decode } = require('../lib/output');

function entries(address) {
  const xml = read('default', address);
  return Array.from(xml.matchAll(/<entry>\s*<title>([\s\S]*?)<\/title>\s*<url>([\s\S]*?)<\/url>\s*<content><!\[CDATA\[([\s\S]*?)\]\]><\/content>/g),
    m => ({ title: decode(m[1]), url: decodeURI(decode(m[2])), content: m[3] }));
}

test('every language has a search index with one entry per post, at its own addresses', () => {
  const zh = entries('search.xml');
  const tw = entries('zh-tw/search.xml');
  const en = entries('en/search.xml');
  assert.equal(zh.length, 14);
  assert.equal(tw.length, zh.length);
  assert.equal(en.length, zh.length);
  assert.ok(zh.every(e => !/^\/(en|zh-tw)\//.test(e.url)), 'default index has other languages');
  assert.ok(tw.every(e => e.url.startsWith('/zh-tw/')), 'zh-TW index leaves its prefix');
  assert.ok(en.every(e => e.url.startsWith('/en/')), 'en index leaves its prefix');
});

test('each search index holds the text of its own language', () => {
  const find = (list, url) => list.find(e => e.url === url);
  const zh = find(entries('search.xml'), '/translated-pair/');
  const en = find(entries('en/search.xml'), '/en/translated-pair/');
  const tw = find(entries('zh-tw/search.xml'), '/zh-tw/translated-pair/');
  assert.equal(zh.title, '果酱的做法');
  assert.equal(en.title, 'How to Make Marmalade');
  assert.equal(tw.title, '果醬的作法');
  assert.match(zh.content, /橘子酱/);
  assert.doesNotMatch(zh.content, /marmalade/i);
  assert.match(en.content, /marmalade/);
  assert.doesNotMatch(en.content, /橘子酱/);
  const converted = find(entries('zh-tw/search.xml'), '/zh-tw/long-guide/');
  assert.equal(converted.title, '排版樣例：一篇很長的文章');
  assert.match(converted.content, /軟體、記憶體、程式、網路、資訊和滑鼠/);
});

test('the zh-TW copy of a post is converted with OpenCC', () => {
  const html = page('default', 'zh-tw/long-guide/');
  assert.match(html, /<h1 class="post-title">排版樣例：一篇很長的文章<\/h1>/);
  assert.match(html, /軟體、記憶體、程式、網路、資訊和滑鼠這幾個詞/);
});

test('the zh-TW copy keeps text marked ignore-opencc and inline code as written', () => {
  const html = page('default', 'zh-tw/long-guide/');
  assert.match(html, /<span class="ignore-opencc">这一句标了不转换，简体字保持原样。<\/span>/);
  assert.match(html, /<code>软件包<\/code>/);
});

test('code blocks in the zh-TW copy are the same as in the default language, character for character', () => {
  const zh = inner(page('default', 'long-guide/'), 'pre');
  const tw = inner(page('default', 'zh-tw/long-guide/'), 'pre');
  assert.ok(zh.length >= 3, 'code blocks ' + zh.length);
  assert.deepEqual(tw, zh);
  assert.ok(zh.some(block => block.includes('计算一组数字的平均值')), 'a code block keeps its Chinese comment');
});

test('a native zh-TW translation is shown as written, not converted again', () => {
  const html = page('default', 'zh-tw/translated-pair/');
  assert.match(html, /<h1 class="post-title" data-sphene-native>果醬的作法<\/h1>/);
  assert.match(html, /這是繁體譯本/);
});

test('links on the site in other languages point to that language; the language switch does not', () => {
  for (const prefix of ['en', 'zh-tw']) {
    const html = page('default', prefix + '/long-guide/');
    const body = html.match(/<div class="post-body[^>]*>([\s\S]*?)<\/div>\s*(?:<nav class="post-nav"|<\/article>)/)[1];
    const hrefs = tags(body, 'a').map(a => decodeURI(a.href)).filter(href => href.startsWith('/'));
    assert.ok(hrefs.length >= 3, 'site links in the text: ' + hrefs);
    for (const href of hrefs) assert.ok(href.startsWith('/' + prefix + '/'), `${prefix}: ${href}`);
    const menu = tags(html.match(/<nav class="site-nav">([\s\S]*?)<\/nav>/)[1], 'a');
    for (const a of menu.filter(a => !a.hreflang && a.href.startsWith('/'))) assert.ok(a.href.startsWith('/' + prefix + '/'), `${prefix} menu: ${a.href}`);
    const switches = tags(html.match(/<div class="site-topbar">([\s\S]*?)<\/div>/)[1], 'a').filter(a => a.hreflang);
    assert.equal(switches.length, 2);
    const own = { 'zh-Hans': '/long-guide/', 'zh-Hant': '/zh-tw/long-guide/', en: '/en/long-guide/' };
    for (const a of switches) assert.equal(a.href, own[a.hreflang], `${prefix} switch ${a.hreflang}`);
  }
});

test('a link whose text is its own address shows the address in the page language', () => {
  assert.match(page('default', 'en/long-guide/'), /<a href="\/en\/short-notes\/">\/en\/short-notes\/<\/a>/);
  assert.match(page('default', 'zh-tw/long-guide/'), /<a href="\/zh-tw\/short-notes\/">\/zh-tw\/short-notes\/<\/a>/);
});

test('images of a post shown in another language still point at its asset folder', () => {
  for (const address of ['long-guide/', 'en/long-guide/', 'zh-tw/long-guide/']) {
    const sources = tags(page('default', address), 'img').map(img => new URL(img.src, 'http://site/' + address).pathname);
    assert.deepEqual(sources, ['/long-guide/gradient.png'], address);
  }
});

test('the English lists mark only the Chinese-only posts with Chinese only', () => {
  const html = page('default', 'en/page/2/');
  const rows = Array.from(html.matchAll(/<h3 class="entry-title"><a href="([^"]*)"[^>]*>[^<]*<\/a>(<span class="entry-lang">([^<]*)<\/span>)?/g),
    m => ({ href: m[1], mark: m[3] || null }));
  const mark = href => (rows.find(r => r.href === href) || {}).mark;
  assert.ok(rows.length >= 3, 'rows ' + rows.length);
  assert.equal(mark('/en/translated-pair/'), null);
  assert.equal(mark('/en/field-notes/'), null);
  assert.equal(mark('/en/chinese-only/'), 'Chinese only');
});

test('the menu labels of sections follow the page language', () => {
  const label = address => page('default', address).match(/<nav class="site-nav">[\s\S]*?<a href="[^"]*\/tech\/"[^>]*>([^<]*)<\/a>/)[1];
  assert.equal(label(''), '技术');
  assert.equal(label('zh-tw/'), '技術');
  assert.equal(label('en/'), 'Tech');
});
