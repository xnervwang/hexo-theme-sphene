'use strict';

// Hexo deep-merges _config.sphene.yml over the theme defaults, and its array
// merge keeps the default items, so a site could never remove an entry. These
// options are taken from the site whole when the site sets them.
const REPLACED_PATHS = [
  ['menu'],
  ['fonts', 'families'],
  ['footer', 'social'],
  ['tags_page', 'exclude'],
  ['sections', 'items'],
  ['thumbnail', 'lookup'],
  ['thumbnail', 'front_matter_keys'],
  ['i18n', 'languages'],
  ['i18n', 'match']
];

function getPath(obj, path) {
  let value = obj;
  for (const key of path) {
    if (value === null || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, key)) return undefined;
    value = value[key];
  }
  return value;
}

function setPath(obj, path, value) {
  let target = obj;
  for (const key of path.slice(0, -1)) {
    if (target[key] === null || typeof target[key] !== 'object') target[key] = {};
    target = target[key];
  }
  target[path[path.length - 1]] = value;
}

function applyReplacedPaths(themeConfig, siteThemeConfig) {
  if (!siteThemeConfig) return;
  for (const path of REPLACED_PATHS) {
    const own = getPath(siteThemeConfig, path);
    if (own !== undefined) setPath(themeConfig, path, own);
  }
}

// An empty YAML value arrives as null; options documented as "empty keeps the
// default" go through this so that null, '' and undefined behave the same.
function isBlank(value) {
  return value === undefined || value === null || value === '';
}

function pick(value, fallback) {
  return isBlank(value) ? fallback : value;
}

// A label is either one string or a map from language code to string. A
// language missing from the map takes its primary subtag, then `fallback`,
// then the first entry.
function localized(label, lang, fallback) {
  if (isBlank(label) || typeof label !== 'object') return isBlank(label) ? '' : String(label);
  const first = Object.values(label)[0] || '';
  const own = isBlank(fallback) ? first : pick(label[fallback], first);
  return String(pick(label[lang], pick(label[String(lang).split('-')[0]], own)));
}

function positiveNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

// Values written into a <style> block must not be able to end the declaration
// or the element.
const UNSAFE_CSS = /[;{}<>\\]|\/\*/;

function cssValue(value) {
  if (isBlank(value)) return '';
  const str = String(value).trim();
  return str && !UNSAFE_CSS.test(str) ? str : '';
}

function cssLength(value) {
  if (isBlank(value)) return '';
  if (typeof value === 'number') return value > 0 ? value + 'px' : '';
  const str = String(value).trim();
  return /^\d+(?:\.\d+)?(?:px|rem|em|ch|vw|%)$/.test(str) ? str : '';
}

// Analytics IDs end up inside inline scripts and URLs, so only their
// documented character sets are accepted.
const BAIDU_ID = /^[0-9a-f]{32}$/i;
const GA4_ID = /^G-[A-Z0-9]+$/i;

module.exports = { REPLACED_PATHS, getPath, applyReplacedPaths, isBlank, pick, localized, positiveNumber, cssValue, cssLength, BAIDU_ID, GA4_ID };
