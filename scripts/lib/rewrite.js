'use strict';

// One pass over rendered HTML that rewrites <a href> and converts the text
// of a page into another script. A link whose text is its own address gets
// the new address as text too. Text is left alone inside code, scripts,
// styles, SVG and MathML, inside elements whose lang differs from the
// page's, inside elements marked data-sphene-native (text already written
// in the page language) or class ignore-opencc, in URLs, and in TeX when
// MathJax runs on the page.

const { decodeEntities } = require('./text');

const OPEN_TAG = /<(\/?)([A-Za-z][A-Za-z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y;
const ATTR = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea']);
const SKIP = new Set(['pre', 'code', 'kbd', 'samp', 'var', 'svg', 'math']);
// Elements a display formula cannot run past.
const BLOCK = new Set(['p', 'li', 'div', 'td', 'th', 'dd', 'dt', 'blockquote', 'section', 'article', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const TEXT_ATTRS = new Set(['alt', 'title', 'aria-label', 'placeholder']);
const META_TEXT = new Set(['description', 'keywords', 'og:title', 'og:description', 'og:site_name', 'article:tag', 'twitter:title', 'twitter:description']);

const URL_TEXT = /\b(?:https?|ftp):\/\/[^\s<>"']+|\bwww\.[^\s<>"']+/g;

function attributes(source) {
  const map = new Map();
  ATTR.lastIndex = 0;
  let m;
  while ((m = ATTR.exec(source))) {
    const value = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4];
    map.set(m[1].toLowerCase(), value === undefined ? '' : value);
  }
  return map;
}

// Replaces the values of the attributes `test` accepts, keeping the quoting.
function mapAttributes(tag, test, fn) {
  return tag.replace(/(\s)([^\s"'>/=]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)')/g, (whole, space, name, eq, dq, sq) => {
    if (!test(name.toLowerCase())) return whole;
    const value = dq !== undefined ? dq : sq;
    const quote = dq !== undefined ? '"' : '\'';
    return space + name + eq + quote + fn(value, name.toLowerCase()) + quote;
  });
}

function decoded(value) {
  try {
    return decodeURI(value.replace(/&amp;/g, '&'));
  } catch {
    return value;
  }
}

function protectUrls(text, convert) {
  let out = '';
  let last = 0;
  URL_TEXT.lastIndex = 0;
  let m;
  while ((m = URL_TEXT.exec(text))) {
    out += convert(text.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + convert(text.slice(last));
}

const MATH_OPEN = /\$\$|\\\[|\\\(|\$/g;
const MATH_CLOSE = { '$$': '$$', '\\[': '\\]', '\\(': '\\)' };

function rewrite(html, options) {
  const { convert, tag, math, skipHead, href } = options;
  const pageTag = String(tag || '').toLowerCase();
  const plainText = text => protectUrls(text, convert);
  let out = '';
  let i = 0;
  const n = html.length;
  let skipName = null;
  let skipDepth = 0;
  let inHead = false;
  let mathEnd = null;
  let relabel = null;

  const converting = () => Boolean(convert) && !skipName && !(skipHead && inHead);

  function text(chunk) {
    if (!converting()) return chunk;
    if (!math) return plainText(chunk);
    let result = '';
    let pos = 0;
    while (pos < chunk.length) {
      if (mathEnd) {
        const close = chunk.indexOf(mathEnd, pos);
        if (close < 0) return result + chunk.slice(pos);
        result += chunk.slice(pos, close + mathEnd.length);
        pos = close + mathEnd.length;
        mathEnd = null;
        continue;
      }
      MATH_OPEN.lastIndex = pos;
      const open = MATH_OPEN.exec(chunk);
      if (!open) return result + plainText(chunk.slice(pos));
      result += plainText(chunk.slice(pos, open.index));
      if (open[0] === '$') {
        const close = chunk.indexOf('$', open.index + 1);
        if (close < 0) {
          result += '$';
          pos = open.index + 1;
        } else {
          result += chunk.slice(open.index, close + 1);
          pos = close + 1;
        }
      } else {
        result += open[0];
        pos = open.index + open[0].length;
        mathEnd = MATH_CLOSE[open[0]];
      }
    }
    return result;
  }

  // Renderers write the text with character references (marked turns "/"
  // into &#x2F;), so it is compared once they are decoded.
  function linkText(chunk) {
    const own = chunk.trim();
    if (!relabel || !own) return null;
    const plain = decodeEntities(own);
    if (plain === decodeEntities(relabel.from)) return chunk.replace(own, relabel.to);
    if (plain === decoded(relabel.from)) return chunk.replace(own, decoded(relabel.to));
    return null;
  }

  while (i < n) {
    const lt = html.indexOf('<', i);
    const stop = lt < 0 ? n : lt;
    if (stop > i) {
      const chunk = html.slice(i, stop);
      const label = linkText(chunk);
      out += label === null ? text(chunk) : label;
    }
    if (lt < 0) break;
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end < 0 ? n : end + 3;
      out += html.slice(lt, i);
      continue;
    }
    if (html[lt + 1] === '!' || html[lt + 1] === '?') {
      const end = html.indexOf('>', lt);
      i = end < 0 ? n : end + 1;
      out += html.slice(lt, i);
      continue;
    }
    OPEN_TAG.lastIndex = lt;
    const m = OPEN_TAG.exec(html);
    if (!m) {
      out += text('<');
      i = lt + 1;
      continue;
    }
    const [whole, closing, rawName, rawAttrs] = m;
    const name = rawName.toLowerCase();
    i = lt + whole.length;
    if (closing) {
      out += whole;
      if (name === 'a') relabel = null;
      if (skipName === name && --skipDepth === 0) skipName = null;
      if (name === 'head') inHead = false;
      if (BLOCK.has(name)) mathEnd = null;
      continue;
    }

    const attrs = attributes(rawAttrs);
    const lang = attrs.has('lang') ? String(attrs.get('lang')).toLowerCase() : null;
    const foreign = (lang !== null && lang !== pageTag)
      || attrs.has('data-sphene-native')
      || /(?:^|\s)ignore-opencc(?:\s|$)/.test(attrs.get('class') || '');
    let tagOut = whole;
    if (href && name === 'a' && attrs.has('href') && !attrs.has('hreflang')) {
      tagOut = mapAttributes(tagOut, attr => attr === 'href', value => {
        const target = href(value);
        relabel = target === value ? null : { from: value, to: target };
        return target;
      });
    }
    if (converting() && !foreign) {
      if (name === 'meta') {
        const key = String(attrs.get('name') || attrs.get('property') || '').toLowerCase();
        if (META_TEXT.has(key)) tagOut = mapAttributes(tagOut, attr => attr === 'content', plainText);
      } else {
        tagOut = mapAttributes(tagOut, attr => TEXT_ATTRS.has(attr), plainText);
      }
    }
    out += tagOut;

    if (RAW.has(name)) {
      const close = new RegExp('</' + name + '\\s*>', 'ig');
      close.lastIndex = i;
      const found = close.exec(html);
      const end = found ? found.index : n;
      out += html.slice(i, end);
      i = end;
      continue;
    }
    if (VOID.has(name) || /\/\s*$/.test(rawAttrs)) continue;
    if (name === 'head') inHead = true;
    if (skipName) {
      if (name === skipName) skipDepth++;
    } else if (SKIP.has(name) || foreign) {
      skipName = name;
      skipDepth = 1;
    }
  }
  return out;
}

module.exports = { rewrite, protectUrls };
