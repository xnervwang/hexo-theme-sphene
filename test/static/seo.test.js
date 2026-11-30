'use strict';

// Language tags, canonical and hreflang links, robots, site verification and
// analytics in the generated pages.

const test = require('node:test');
const assert = require('node:assert/strict');
const { page, tags } = require('../lib/output');

const SITE = 'https://example.com/';

function head(variant, address) {
  const html = page(variant, address);
  const links = tags(html, 'link');
  const metas = tags(html, 'meta');
  return {
    html,
    lang: (html.match(/<html lang="([^"]*)"/) || [])[1],
    canonical: links.filter(l => l.rel === 'canonical').map(l => l.href),
    hreflang: Object.fromEntries(links.filter(l => l.rel === 'alternate' && l.hreflang).map(l => [l.hreflang, l.href])),
    robots: metas.filter(m => m.name === 'robots').map(m => m.content),
    meta: name => metas.filter(m => m.name === name).map(m => m.content)
  };
}

test('<html lang> follows the language of the address', () => {
  assert.equal(head('default', '').lang, 'zh-Hans');
  assert.equal(head('default', 'zh-tw/').lang, 'zh-Hant');
  assert.equal(head('default', 'en/').lang, 'en');
  assert.equal(head('default', 'en/chinese-only/').lang, 'en');
});

test('a translated post lists every version with hreflang and x-default, and names itself as canonical', () => {
  const versions = {
    'zh-Hans': SITE + 'translated-pair/',
    'zh-Hant': SITE + 'zh-tw/translated-pair/',
    en: SITE + 'en/translated-pair/',
    'x-default': SITE + 'translated-pair/'
  };
  for (const address of ['translated-pair/', 'zh-tw/translated-pair/', 'en/translated-pair/']) {
    const h = head('default', address);
    assert.deepEqual(h.hreflang, versions, address);
    assert.deepEqual(h.canonical, [SITE + address], address);
    assert.deepEqual(h.robots, [], address);
  }
});

test('a converted post takes part in hreflang; the English mirror of a Chinese-only post does not', () => {
  const h = head('default', 'zh-tw/chinese-only/');
  assert.deepEqual(h.hreflang, {
    'zh-Hans': SITE + 'chinese-only/',
    'zh-Hant': SITE + 'zh-tw/chinese-only/',
    'x-default': SITE + 'chinese-only/'
  });
  assert.deepEqual(h.canonical, [SITE + 'zh-tw/chinese-only/']);
});

test('the English page of a Chinese-only post points canonical at the Chinese page and carries noindex', () => {
  const h = head('default', 'en/chinese-only/');
  assert.deepEqual(h.canonical, [SITE + 'chinese-only/']);
  assert.deepEqual(h.robots, ['noindex']);
  assert.deepEqual(h.hreflang, {});
  assert.match(h.html, /<span class="lang-only">Chinese only<\/span>/);
  assert.match(h.html, /<div class="post-body prose[^"]*" lang="zh-Hans">/);
});

test('list pages of every language list their versions', () => {
  for (const address of ['', 'zh-tw/', 'en/', 'tech/', 'en/tech/']) {
    const h = head('default', address);
    assert.deepEqual(Object.keys(h.hreflang).sort(), ['en', 'x-default', 'zh-Hans', 'zh-Hant'], address);
    assert.deepEqual(h.canonical, [SITE + address], address);
  }
});

test('a standalone page with its own English copy is indexed in both languages', () => {
  const h = head('default', 'en/about/');
  assert.deepEqual(h.canonical, [SITE + 'en/about/']);
  assert.deepEqual(h.robots, []);
  assert.equal(h.hreflang.en, SITE + 'en/about/');
});

test('the not-found page is not indexed and has no hreflang', () => {
  for (const address of ['404.html', 'en/404.html']) {
    const h = head('default', address);
    assert.deepEqual(h.robots, ['noindex'], address);
    assert.deepEqual(h.hreflang, {}, address);
  }
});

test('the English page of all tags, which has no text of its own, is indexed as English', { todo: 'the page has no text of its own, yet it is treated as an untranslated copy (noindex, canonical to /tags/); see the test report' }, () => {
  const h = head('default', 'en/tags/');
  assert.deepEqual(h.robots, []);
  assert.deepEqual(h.canonical, [SITE + 'en/tags/']);
});

test('site verification meta tags are written when configured and absent otherwise', () => {
  const on = head('services', '');
  assert.deepEqual(on.meta('google-site-verification'), ['test-verification-token']);
  assert.deepEqual(on.meta('msvalidate.01'), ['test-bing-token']);
  assert.deepEqual(on.meta('baidu-site-verification'), ['test-baidu-token']);
  const off = head('default', '');
  for (const name of ['google-site-verification', 'msvalidate.01', 'baidu-site-verification']) assert.deepEqual(off.meta(name), [], name);
});

test('analytics scripts are written when configured and absent otherwise', () => {
  const on = page('services', 'long-guide/');
  assert.match(on, /<script src="https:\/\/hm\.baidu\.com\/hm\.js\?0123456789abcdef0123456789abcdef" async><\/script>/);
  assert.match(on, /<script src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-TEST000000" async><\/script>/);
  assert.match(on, /gtag\('config', 'G-TEST000000'\)/);
  assert.match(on, /<script src="https:\/\/analytics\.example\.com\/script\.js" data-website-id="test-website-id" defer><\/script>/);
  assert.match(on, /<script src="https:\/\/plausible\.example\.com\/js\/script\.js" data-domain="example\.com" defer><\/script>/);
  const off = page('default', 'long-guide/');
  assert.doesNotMatch(off, /hm\.baidu\.com|googletagmanager|data-website-id|data-domain/);
});

test('Open Graph tags describe a post', () => {
  const html = page('default', 'long-guide/');
  const og = Object.fromEntries(tags(html, 'meta').filter(m => m.property).map(m => [m.property, m.content]));
  assert.equal(og['og:type'], 'article');
  assert.equal(og['og:url'], SITE + 'long-guide/');
  assert.equal(og['og:image'], SITE + 'long-guide/gradient.png');
  assert.equal(og['article:published_time'], '2025-11-20T09:00:00+00:00');
});
