'use strict';

// Every variant of the test site builds, logs only the warnings it is meant
// to, and writes every kind of page in every language.

const test = require('node:test');
const assert = require('node:assert/strict');
const variants = require('../site/variants');
const { read, buildResult } = require('../lib/output');

for (const [name, variant] of Object.entries(variants)) {
  test(`variant ${name} builds without errors`, () => {
    const result = buildResult(name);
    assert.deepEqual(result.errors, []);
    assert.ok(result.files > 50, `only ${result.files} files written`);
  });

  if (!variant.warnings) {
    test(`variant ${name} builds without warnings`, () => {
      assert.deepEqual(buildResult(name).warnings, []);
    });
  } else {
    test(`variant ${name} warns about each invalid option and nothing else`, () => {
      const { warnings } = buildResult(name);
      for (const pattern of variant.warnings) {
        assert.ok(warnings.some(w => pattern.test(w)), `no warning matching ${pattern}\nwarnings:\n${warnings.join('\n')}`);
      }
      const unexpected = warnings.filter(w => !variant.warnings.some(pattern => pattern.test(w)));
      assert.deepEqual(unexpected, []);
    });
  }
}

const LIST_PAGES = [
  ['home page', ''],
  ['second home page', 'page/2/'],
  ['section list', 'tech/'],
  ['second page of a section list', 'tech/page/2/'],
  ['section list with thumbnails', 'life/'],
  ['tag page', 'tags/示例/'],
  ['page of all tags', 'tags/'],
  ['category page', 'categories/编程/'],
  ['page of all categories', 'categories/'],
  ['archive', 'archives/'],
  ['second archive page', 'archives/page/2/'],
  ['year archive', 'archives/2025/'],
  ['about page', 'about/'],
  ['not-found page', '404.html'],
  ['post page', 'long-guide/'],
  ['search index', 'search.xml']
];

for (const [lang, prefix] of [['zh-CN', ''], ['zh-TW', 'zh-tw/'], ['en', 'en/']]) {
  for (const [what, address] of LIST_PAGES) {
    test(`the ${lang} site has a ${what} at /${prefix}${address}`, () => {
      assert.notEqual(read('default', prefix + address), null);
    });
  }
}

test('the sitemap and the feed are written for the default language', () => {
  assert.match(read('default', 'sitemap.xml'), /<loc>https:\/\/example\.com\/long-guide\/<\/loc>/);
  assert.match(read('default', 'atom.xml'), /<link href="https:\/\/example\.com\/long-guide\/"/);
});

test('a translation is not published at the address of its own file name', () => {
  assert.equal(read('default', 'translated-pair_en/'), null);
  assert.equal(read('default', 'field-notes-english/'), null);
});

test('the default site leaves translations out of its sitemap, feed and search index', () => {
  for (const file of ['sitemap.xml', 'atom.xml', 'search.xml']) {
    assert.doesNotMatch(read('default', file), /translated-pair_|field-notes-english|How to Make Marmalade/, file);
  }
});
