'use strict';

const { isBlank, pick } = require('./config');
const { toArray } = require('./lists');

// OpenCC configuration names accepted by i18n.convert, as opencc-js locales.
const OPENCC = {
  s2t: ['cn', 't'],
  s2tw: ['cn', 'tw'],
  s2twp: ['cn', 'twp'],
  s2hk: ['cn', 'hk'],
  s2hkp: ['cn', 'hkp'],
  t2s: ['t', 'cn'],
  tw2s: ['tw', 'cn'],
  tw2sp: ['twp', 'cn'],
  hk2s: ['hk', 'cn'],
  hk2sp: ['hkp', 'cn'],
  t2tw: ['t', 'tw'],
  t2hk: ['t', 'hk'],
  tw2t: ['tw', 't'],
  hk2t: ['hk', 't']
};

const HAN = /\p{Script=Han}/u;

const OFF = { enabled: false };

const plain = value => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

function list(value) {
  if (isBlank(value) || value === false) return [];
  return (Array.isArray(value) ? value : [value]).filter(v => !isBlank(v)).map(v => String(v).trim());
}

const trimSlashes = path => String(path || '').replace(/^\/+|\/+$/g, '');
const stripIndex = path => String(path || '').replace(/(^|\/)index\.html$/, '$1');

function readSettings(hexo, warn) {
  const options = (hexo.theme.config || {}).i18n;
  if (!options || !options.enable) return OFF;
  const site = list(hexo.config.language).filter(lang => lang !== 'default');
  const languages = Array.from(new Set(list(options.languages).length ? list(options.languages) : site));
  if (languages.length < 2) {
    warn('Sphene: i18n needs two or more languages in i18n.languages or the site\'s language; it is off.');
    return OFF;
  }
  let main = isBlank(options.default) ? languages[0] : String(options.default).trim();
  if (!languages.includes(main)) {
    warn('Sphene: i18n.default "%s" is not in i18n.languages; "%s" is used.', main, languages[0]);
    main = languages[0];
  }
  const prefixOption = plain(options.prefix);
  const prefix = new Map();
  const owners = new Map();
  for (const lang of languages) {
    if (lang === main) continue;
    const own = trimSlashes(pick(prefixOption[lang], lang.toLowerCase()));
    if (!own) {
      warn('Sphene: i18n.prefix.%s is empty; %s is left out of the site.', lang, lang);
    } else if (owners.has(own)) {
      warn('Sphene: i18n.prefix gives %s and %s the same prefix /%s/; %s is left out of the site.', owners.get(own), lang, own, lang);
    } else {
      owners.set(own, lang);
      prefix.set(lang, own);
    }
  }
  const others = languages.filter(lang => prefix.has(lang));
  const all = [main].concat(others);
  if (!others.length) return OFF;

  const suffixOption = plain(options.pair_suffix);
  const suffix = new Map();
  for (const lang of others) {
    if (!isBlank(suffixOption[lang]) && suffixOption[lang] !== false) suffix.set(lang, String(suffixOption[lang]).trim());
  }

  const convertOption = plain(options.convert);
  const convert = new Map();
  for (const lang of others) {
    const name = convertOption[lang];
    if (isBlank(name) || name === false) continue;
    const pair = OPENCC[String(name).trim()];
    if (pair) convert.set(lang, pair);
    else warn('Sphene: i18n.convert.%s is "%s", not one of %s; %s pages are not converted.', lang, name, Object.keys(OPENCC).join(', '), lang);
  }

  const tagOption = plain(options.html_lang);
  const tag = new Map(all.map(lang => [lang, isBlank(tagOption[lang]) ? lang : String(tagOption[lang]).trim()]));

  // Browser language patterns, longest first so that zh-Hant beats zh.
  const matchOption = plain(options.match);
  const match = [];
  for (const lang of all) {
    const own = list(matchOption[lang]);
    const patterns = own.length ? own : [lang, lang.split('-')[0]];
    for (const pattern of patterns) {
      const own = pattern.toLowerCase();
      if (!match.some(([taken]) => taken === own)) match.push([own, lang]);
    }
  }
  match.sort((a, b) => b[0].length - a[0].length);
  const english = all.find(lang => lang.split('-')[0].toLowerCase() === 'en');

  return {
    enabled: true,
    languages: all,
    default: main,
    others,
    prefix,
    suffix,
    convert,
    tag,
    match,
    fallback: english || main,
    autoDetect: options.auto_detect !== false,
    remember: options.remember !== false
  };
}

const silent = () => {};
let state = fresh(undefined, undefined);

function fresh(options, language) {
  return { options, language, settings: null, table: null, converters: new Map(), sites: new Map(), searchIndexes: new Set() };
}

function settings(hexo) {
  const options = (hexo.theme.config || {}).i18n;
  if (state.options !== options || state.language !== hexo.config.language) state = fresh(options, hexo.config.language);
  if (!state.settings) state.settings = readSettings(hexo, silent);
  return state.settings;
}

// The language a route address belongs to and the address it mirrors on the
// default site, e.g. en/tags/x/ -> { lang: 'en', base: 'tags/x/' }.
function split(s, path) {
  const clean = String(path || '').replace(/^\/+/, '');
  for (const lang of s.others) {
    const own = s.prefix.get(lang);
    if (clean === own || clean.startsWith(own + '/')) return { lang, base: clean.slice(own.length + 1) };
  }
  return { lang: s.default, base: clean };
}

function localPath(s, path, lang) {
  const clean = String(path || '').replace(/^\/+/, '');
  if (lang === s.default || !s.prefix.has(lang)) return clean;
  return s.prefix.get(lang) + '/' + clean;
}

function normalizeLang(s, value) {
  if (isBlank(value)) return null;
  const wanted = String(value).trim().toLowerCase();
  return s.languages.find(lang => lang.toLowerCase() === wanted) || null;
}

// A post named by `translation`: its file name or path under source/_posts,
// with or without the extension, or its slug.
function referenceKey(value) {
  return trimSlashes(String(value).trim().replace(/\\/g, '/'))
    .replace(/^(?:source\/)?_posts\//, '')
    .replace(/\.(?:md|markdown|mdown|mkd|html?|njk|ejs|pug|swig)$/i, '');
}

function contentLang(s, doc, fallback) {
  const own = doc.lang || doc.language;
  return normalizeLang(s, own) || (isBlank(own) ? fallback : String(own).trim());
}

// Pairs translations with the post they translate and pages under a
// language prefix with the page at the same address on the default site.
// An article is a default-site post with its versions in other languages.
function buildTable(s, posts, pages, warn) {
  const all = toArray(posts).slice().sort((a, b) => String(a.source).localeCompare(String(b.source)));
  const bySlug = new Map();
  const byKey = new Map();
  for (const post of all) {
    bySlug.set(String(post.slug), post);
    byKey.set(referenceKey(post.source || ''), post);
  }
  const claims = [];
  for (const post of all) {
    const declared = normalizeLang(s, post.lang || post.language);
    if (!isBlank(post.translation)) {
      if (!declared || declared === s.default || !s.prefix.has(declared)) {
        warn('Sphene: %s has translation but its lang is not one of the other languages in i18n.languages; it stays a post of its own.', post.source);
        continue;
      }
      const key = referenceKey(post.translation);
      const target = bySlug.get(key) || byKey.get(key);
      if (!target || target === post) {
        warn('Sphene: %s has translation "%s", which names no other post; it stays a post of its own.', post.source, post.translation);
        continue;
      }
      claims.push({ post, target, lang: declared });
      continue;
    }
    const slug = String(post.slug);
    for (const [lang, suffix] of s.suffix) {
      if (!slug.endsWith(suffix) || slug.length === suffix.length || (declared && declared !== lang)) continue;
      const target = bySlug.get(slug.slice(0, -suffix.length));
      if (target) {
        claims.push({ post, target, lang });
        break;
      }
    }
  }

  const claimed = new Set(claims.map(claim => claim.post._id));
  const articles = new Map();
  const ofPost = new Map();
  for (const post of all) {
    if (claimed.has(post._id)) continue;
    const article = { id: post._id, base: post, lang: contentLang(s, post, s.default), versions: new Map() };
    article.versions.set(s.default, post);
    articles.set(post._id, article);
    ofPost.set(post._id, article);
  }
  const translations = new Map();
  for (const { post, target, lang } of claims) {
    const article = articles.get(target._id);
    if (!article) {
      warn('Sphene: %s is a translation of %s, which is itself a translation; it stays a post of its own.', post.source, target.source);
    } else if (article.versions.has(lang) || article.lang === lang) {
      warn('Sphene: %s is a second %s version of %s; it stays a post of its own.', post.source, lang, target.source);
    } else {
      article.versions.set(lang, post);
      translations.set(post._id, { article, lang });
      ofPost.set(post._id, article);
      continue;
    }
    const own = { id: post._id, base: post, lang: contentLang(s, post, s.default), versions: new Map([[s.default, post]]) };
    articles.set(post._id, own);
    ofPost.set(post._id, own);
  }

  const pageEntries = new Map();
  const entry = base => {
    if (!pageEntries.has(base)) pageEntries.set(base, { base: null, lang: s.default, versions: new Map() });
    return pageEntries.get(base);
  };
  for (const page of toArray(pages)) {
    const { lang, base } = split(s, stripIndex(page.path));
    const own = entry(base);
    own.versions.set(lang, page);
    if (lang === s.default) {
      own.base = page;
      own.lang = contentLang(s, page, s.default);
    }
  }
  return { articles, ofPost, translations, pages: pageEntries };
}

function table(hexo) {
  const s = settings(hexo);
  if (!s.enabled) return null;
  if (!state.table) state.table = buildTable(s, originals.posts(), originals.pages(), silent);
  return state.table;
}

// Hexo's own getters for the site locals, kept before the theme replaces them.
const originals = { posts: () => [], pages: () => [], tags: () => [], categories: () => [] };

function isTranslation(hexo, post) {
  const t = table(hexo);
  return Boolean(t && post && t.translations.has(post._id));
}

function articleOf(hexo, post) {
  const t = table(hexo);
  if (!t || !post) return null;
  if (post.sphene_article) return t.articles.get(post.sphene_article) || null;
  return t.ofPost.get(post._id) || null;
}

function opencc(hexo) {
  if (state.opencc !== undefined) return state.opencc;
  const attempts = [
    () => require('opencc-js'),
    () => require(require.resolve('opencc-js', { paths: [hexo.base_dir] }))
  ];
  for (const attempt of attempts) {
    try {
      state.opencc = attempt();
      return state.opencc;
    } catch {
      // Tried from the theme first, then from the site.
    }
  }
  state.opencc = null;
  return null;
}

// A function converting plain text into `lang`, or null when the language
// has no conversion or opencc-js is not installed.
function converter(hexo, lang) {
  const s = settings(hexo);
  if (!s.enabled || !s.convert.has(lang)) return null;
  if (!state.converters.has(lang)) {
    const OpenCC = opencc(hexo);
    let fn = null;
    if (OpenCC) {
      const [from, to] = s.convert.get(lang);
      const convert = OpenCC.Converter({ from, to });
      const cache = new Map();
      fn = text => {
        if (!HAN.test(text)) return text;
        let result = cache.get(text);
        if (result === undefined) {
          result = convert(text);
          cache.set(text, result);
        }
        return result;
      };
    }
    state.converters.set(lang, fn);
  }
  return state.converters.get(lang);
}

// How the page of an article or a standalone page in `lang` gets its text:
// native (written in that language, or the default site itself), converted
// (generated from the default language), or mirror (shown in its own
// language under the interface of another).
function kindOf(hexo, entry, lang) {
  const s = settings(hexo);
  if (!entry || lang === s.default || entry.versions.has(lang) || entry.lang === lang) return 'native';
  if (entry.lang === s.default && converter(hexo, lang)) return 'converted';
  return 'mirror';
}

function routeExists(hexo, path) {
  const key = hexo.route.format(String(path || '').replace(/^\/+/, ''));
  return Boolean(hexo.route.routes[key]);
}

// Rebuilds the settings and the pairing once per generation and reports
// what is wrong with them.
function load(hexo) {
  const warn = hexo.log.warn.bind(hexo.log);
  state = fresh((hexo.theme.config || {}).i18n, hexo.config.language);
  state.settings = readSettings(hexo, warn);
  const s = state.settings;
  if (!s.enabled) return;
  const known = new Set(hexo.theme.i18n.list());
  for (const lang of s.languages) {
    if (!known.has(lang)) warn('Sphene: i18n language %s has no languages/%s.yml in the theme; its interface text falls back to other languages.', lang, lang);
  }
  for (const lang of s.convert.keys()) {
    if (!opencc(hexo)) {
      warn('Sphene: i18n.convert needs opencc-js; run npm install opencc-js in the site. %s pages show the %s text until then.', lang, s.default);
      break;
    }
  }
  state.table = buildTable(s, originals.posts(), originals.pages(), warn);
}

module.exports = {
  OPENCC,
  originals,
  load,
  settings,
  table,
  split,
  localPath,
  normalizeLang,
  stripIndex,
  isTranslation,
  articleOf,
  converter,
  kindOf,
  routeExists,
  get state() {
    return state;
  }
};
