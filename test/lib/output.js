'use strict';

// Reading the generated sites in out/ for the static tests.

const fs = require('fs');
const path = require('path');
const paths = require('./paths');

function requireBuilt(variant) {
  if (!fs.existsSync(paths.result(variant))) {
    throw new Error(`out/${variant} is missing; run "npm run build" in test/ first`);
  }
}

// The text of a generated file, by its address on the site ("tags/示例/" or
// "search.xml"), or null when the build wrote no such file.
function read(variant, address) {
  requireBuilt(variant);
  const clean = decodeURIComponent(address).replace(/^\/+/, '');
  const file = path.join(paths.out(variant), clean.endsWith('/') || clean === '' ? clean + 'index.html' : clean);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

function page(variant, address) {
  const html = read(variant, address);
  if (html === null) throw new Error(`out/${variant} has no page at /${address}`);
  return html;
}

function buildResult(variant) {
  requireBuilt(variant);
  return JSON.parse(fs.readFileSync(paths.result(variant), 'utf8'));
}

function htmlFiles(variant) {
  const root = paths.out(variant);
  const files = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) files.push(full);
    }
  };
  walk(root);
  return files;
}

// Start tags of one element, each as a map of its attributes.
function tags(html, name) {
  const out = [];
  const re = new RegExp('<' + name + '\\b((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>', 'gi');
  let m;
  while ((m = re.exec(html))) out.push(attributes(m[1]));
  return out;
}

function attributes(source) {
  const map = {};
  const re = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(source))) map[m[1].toLowerCase()] = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
  return map;
}

// The inner HTML of every element with this start tag pattern, for elements
// that do not nest within themselves (pre, script, title).
function inner(html, name) {
  const re = new RegExp('<' + name + '\\b[^>]*>([\\s\\S]*?)</' + name + '>', 'gi');
  return Array.from(html.matchAll(re), m => m[1]);
}

const decode = text => text.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&#39;/g, '\'').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

module.exports = { read, page, buildResult, htmlFiles, tags, attributes, inner, decode };
