'use strict';

// Every address on the site that a generated page links to or loads exists
// in the output, for every variant, including those built below /v/<name>/.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const paths = require('../lib/paths');
const variants = require('../site/variants');
const { htmlFiles, tags } = require('../lib/output');

const ATTRS = { a: ['href'], link: ['href'], script: ['src'], img: ['src'], source: ['src'] };
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

// The file an address on the site is served from, or null when it leaves
// the variant's root.
function target(variant, address) {
  const root = paths.root(variant);
  if (!address.startsWith(root)) return null;
  let rest = decodeURIComponent(address.slice(root.length));
  if (rest === '' || rest.endsWith('/')) rest += 'index.html';
  return path.join(paths.out(variant), rest);
}

for (const variant of Object.keys(variants)) {
  test(`every site address in the pages of variant ${variant} exists`, () => {
    const outDir = paths.out(variant);
    const missing = new Map();
    const files = htmlFiles(variant);
    assert.ok(files.length > 20, 'pages ' + files.length);
    for (const file of files) {
      const html = fs.readFileSync(file, 'utf8');
      const here = paths.root(variant) + path.relative(outDir, file).split(path.sep).join('/');
      for (const [name, attrs] of Object.entries(ATTRS)) {
        for (const tag of tags(html, name)) {
          for (const attr of attrs) {
            const value = tag[attr];
            if (!value || value.startsWith('#') || EXTERNAL.test(value)) continue;
            const address = new URL(value.replace(/&amp;/g, '&'), 'http://site' + here).pathname;
            const file2 = target(variant, address);
            if (!file2 || !fs.existsSync(file2)) {
              const from = missing.get(address) || [];
              if (from.length < 3) from.push(path.relative(outDir, file));
              missing.set(address, from);
            }
          }
        }
      }
    }
    assert.deepEqual(Object.fromEntries(missing), {});
  });
}

// Table of contents entries, heading anchors and footnote links.
for (const variant of ['default', 'marked']) {
  test(`every link to a place on its own page points at an element there (${variant})`, () => {
    for (const address of ['long-guide', 'en/long-guide', 'zh-tw/long-guide', 'short-notes']) {
      const html = fs.readFileSync(path.join(paths.out(variant), address, 'index.html'), 'utf8');
      const ids = new Set(tags(html, '[a-z0-9]+').map(t => t.id).filter(Boolean));
      const anchors = tags(html, 'a').filter(a => a.href && a.href.startsWith('#') && a.href.length > 1);
      assert.ok(anchors.filter(a => /\btoc-link\b/.test(a.class || '')).length >= 3, address + ' toc entries');
      for (const a of anchors) assert.ok(ids.has(decodeURIComponent(a.href.slice(1))), `${address}: ${a.href}`);
    }
  });
}
