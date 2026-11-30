/* global hexo */
'use strict';

const i18n = require('../lib/i18n');
const { escapeHTML } = require('../lib/text');
const { protectUrls } = require('../lib/rewrite');

const STORAGE_KEY = 'sphene-lang';

// Runs in <head> before anything is drawn. A choice made with the language
// switch is kept and followed on every page; without one, only the home page
// follows the first browser language. Crawlers are never redirected, so
// that each address is indexed in its own language.
const REDIRECT = `(function (c) {
  var n = navigator, s = null, saved = null, want = null;
  try { s = window[c.store]; saved = s.getItem(c.key); } catch (e) {}
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[data-sphene-lang]') : null;
    if (a && s) try { s.setItem(c.key, a.getAttribute('data-sphene-lang')); } catch (e2) {}
  });
  if (n.webdriver || /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|preview/i.test(n.userAgent || '')) return;
  if (c.langs.indexOf(saved) < 0) saved = null;
  want = saved;
  if (!want && c.home) {
    var first = String((n.languages && n.languages[0]) || n.language || '').toLowerCase();
    if (first) {
      want = c.fallback;
      for (var i = 0; i < c.match.length; i++) {
        var p = c.match[i][0];
        if (first === p || first.indexOf(p + '-') === 0) { want = c.match[i][1]; break; }
      }
    }
  }
  if (want && want !== c.lang && c.urls[want]) location.replace(c.urls[want] + location.search + location.hash);
})`;

function enabled() {
  return i18n.settings(hexo).enabled;
}

// Every language's address for the page being rendered, with whether the
// route exists and how that language gets the text.
function alternates(ctx) {
  const s = i18n.settings(hexo);
  const { base } = i18n.split(s, i18n.stripIndex(ctx.path));
  const kinds = ctx.page.sphene_kinds || null;
  return s.languages.map(lang => {
    const path = i18n.localPath(s, base, lang);
    return { lang, path, exists: i18n.routeExists(hexo, path), kind: kinds ? kinds[lang] : 'native' };
  });
}

function strings(lang) {
  return hexo.theme.i18n.__([lang].concat(hexo.config.language || []));
}

function tagOf(lang) {
  const s = i18n.settings(hexo);
  return s.tag.get(lang) || lang;
}

const fullUrl = (ctx, path) => i18n.stripIndex(ctx.full_url_for(path));

hexo.extend.helper.register('sphene_html_lang', function() {
  return enabled() ? tagOf(this.page.lang) : this.page.lang;
});

// The page of another language's copy this page stands in for, when it
// shows a post or page untranslated: canonical points there.
hexo.extend.helper.register('sphene_mirror', function() {
  if (!enabled() || this.page.sphene_kind !== 'mirror' || this.sphene_is_404()) return '';
  const s = i18n.settings(hexo);
  const { base } = i18n.split(s, i18n.stripIndex(this.path));
  const own = this.page.sphene_content_lang;
  const path = i18n.localPath(s, base, s.languages.includes(own) ? own : s.default);
  return fullUrl(this, i18n.routeExists(hexo, path) ? path : base);
});

hexo.extend.helper.register('sphene_hreflang', function() {
  if (!enabled() || this.page.noindex || this.sphene_is_404() || this.page.sphene_kind === 'mirror') return '';
  const s = i18n.settings(hexo);
  const versions = alternates(this).filter(a => a.exists && a.kind !== 'mirror');
  if (versions.length < 2) return '';
  const link = (hreflang, a) => `<link rel="alternate" hreflang="${escapeHTML(hreflang)}" href="${escapeHTML(fullUrl(this, a.path))}">`;
  const links = versions.map(a => link(tagOf(a.lang), a));
  links.push(link('x-default', versions.find(a => a.lang === s.default) || versions[0]));
  return links.join('\n');
});

// Entries of the language switch; a language without a copy of this page
// links to its home page.
hexo.extend.helper.register('sphene_languages', function() {
  if (!enabled()) return [];
  const s = i18n.settings(hexo);
  return alternates(this).map(a => {
    const text = strings(a.lang);
    return {
      lang: a.lang,
      tag: tagOf(a.lang),
      short: text('language.short'),
      name: text('language.name'),
      href: this.url_for(a.exists ? a.path : i18n.localPath(s, '', a.lang)),
      current: a.lang === this.page.lang
    };
  });
});

hexo.extend.helper.register('sphene_lang_script', function() {
  if (!enabled() || this.sphene_is_404()) return '';
  const s = i18n.settings(hexo);
  const urls = {};
  for (const a of alternates(this)) {
    if (a.exists) urls[a.lang] = this.url_for(a.path);
  }
  const data = {
    lang: this.page.lang,
    langs: s.languages,
    urls,
    home: s.autoDetect && this.is_home() && (this.page.current || 1) === 1,
    match: s.match,
    fallback: s.fallback,
    store: s.remember ? 'localStorage' : 'sessionStorage',
    key: STORAGE_KEY
  };
  return '<script>' + REDIRECT + '(' + JSON.stringify(data).replace(/</g, '\\u003c') + ');</script>';
});

// How `post` reads on this page: { kind, lang } with kind native, converted
// or mirror, or null when i18n is off.
function reading(ctx, post) {
  if (!enabled() || !post) return null;
  const lang = ctx.page.lang;
  if (post.sphene_kind && (post === ctx.page || (post.sphene_view && post.lang === lang))) {
    return { kind: post.sphene_kind, lang: post.sphene_content_lang };
  }
  const article = i18n.articleOf(hexo, post);
  return article ? { kind: i18n.kindOf(hexo, article, lang), lang: article.lang } : null;
}

// Attributes for elements holding a post's own text: lang when the text is
// in another language than the page, data-sphene-native when it was written
// in a language whose pages are otherwise converted.
const foreign = (ctx, own) => own.kind !== 'converted' && own.lang !== ctx.page.lang;

hexo.extend.helper.register('sphene_content_attrs', function(post) {
  const own = reading(this, post);
  if (!own) return '';
  if (foreign(this, own)) return ` lang="${escapeHTML(tagOf(own.lang))}"`;
  if (own.kind === 'native' && own.lang === this.page.lang && i18n.converter(hexo, own.lang)) return ' data-sphene-native';
  return '';
});

// The note on a post shown in its own language under another interface.
hexo.extend.helper.register('sphene_lang_only', function(post) {
  const own = reading(this, post);
  if (!own || !foreign(this, own)) return '';
  const key = 'language.only.' + own.lang;
  const text = this.__(key);
  return text === key ? own.lang : text;
});

// Text that reaches the page outside the HTML the converter rewrites (JSON
// read by scripts), converted the same way: a post's own text only when
// the post is converted on this page.
hexo.extend.helper.register('sphene_convert', function(text, post) {
  const convert = enabled() ? i18n.converter(hexo, this.page.lang) : null;
  if (!convert || text === undefined || text === null) return text;
  if (post) {
    const own = reading(this, post);
    if (!own || own.kind !== 'converted') return text;
  }
  return protectUrls(String(text), convert);
});

hexo.extend.helper.register('sphene_search_path', function() {
  const search = this.config.search || {};
  const path = String(search.path || 'search.xml');
  const s = i18n.settings(hexo);
  if (s.enabled && i18n.state.searchIndexes.has(this.page.lang)) return this.url_for(i18n.localPath(s, path, this.page.lang));
  return this.url_for(path);
});
