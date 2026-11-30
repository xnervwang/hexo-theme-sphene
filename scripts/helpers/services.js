/* global hexo */
'use strict';

const { escapeHTML } = require('../lib/text');
const { isBlank, pick, BAIDU_ID, GA4_ID } = require('../lib/config');

const attr = value => escapeHTML(String(value));

hexo.extend.helper.register('sphene_analytics', function() {
  const options = this.theme.analytics || {};
  const out = [];
  const baidu = String(pick(options.baidu, '')).trim();
  if (BAIDU_ID.test(baidu)) {
    out.push('<script>var _hmt = _hmt || [];</script>');
    out.push(`<script src="https://hm.baidu.com/hm.js?${baidu}" async></script>`);
  }
  const google = String(pick(options.google, '')).trim();
  if (GA4_ID.test(google)) {
    out.push(`<script src="https://www.googletagmanager.com/gtag/js?id=${google}" async></script>`);
    out.push(`<script>window.dataLayer = window.dataLayer || []; function gtag() { dataLayer.push(arguments); } gtag('js', new Date()); gtag('config', '${google}');</script>`);
  }
  const umami = options.umami || {};
  if (!isBlank(umami.src) && !isBlank(umami.website_id)) {
    out.push(`<script src="${attr(umami.src)}" data-website-id="${attr(umami.website_id)}" defer></script>`);
  }
  const plausible = options.plausible || {};
  if (!isBlank(plausible.src) && !isBlank(plausible.domain)) {
    out.push(`<script src="${attr(plausible.src)}" data-domain="${attr(plausible.domain)}" defer></script>`);
  }
  return out.join('\n');
});

const GISCUS_LANGS = { 'zh-CN': 'zh-CN', 'zh-TW': 'zh-TW', 'zh-HK': 'zh-TW', zh: 'zh-CN', en: 'en', ja: 'ja', ko: 'ko', fr: 'fr', de: 'de', es: 'es', ru: 'ru' };

function flag(value, fallback) {
  const v = pick(value, fallback);
  return v === true || v === 1 || v === '1' ? '1' : '0';
}

// Returns the data-* attributes of the giscus script, or null when comments
// are off for this page. Front-matter `comments: false` turns them off for one
// post; pages get them only when comments.giscus.pages is on.
hexo.extend.helper.register('sphene_giscus', function() {
  const giscus = (this.theme.comments && this.theme.comments.giscus) || {};
  const { page } = this;
  if (!giscus.enable || page.comments === false) return null;
  if (!this.is_post() && !(this.is_page() && giscus.pages)) return null;
  if (['repo', 'repo_id', 'category_id'].some(key => isBlank(giscus[key]))) return null;
  const lang = pick(giscus.lang, GISCUS_LANGS[page.lang] || GISCUS_LANGS[String(page.lang).split('-')[0]] || 'en');
  const data = {
    repo: giscus.repo,
    'repo-id': giscus.repo_id,
    category: pick(giscus.category, ''),
    'category-id': giscus.category_id,
    mapping: pick(giscus.mapping, 'pathname'),
    strict: flag(giscus.strict, false),
    'reactions-enabled': flag(giscus.reactions, true),
    'emit-metadata': '0',
    'input-position': pick(giscus.input_position, 'bottom'),
    theme: pick(giscus.theme, 'light'),
    lang,
    loading: pick(giscus.loading, 'lazy')
  };
  if (!isBlank(giscus.term)) data.term = giscus.term;
  return Object.keys(data).filter(key => !isBlank(data[key]))
    .map(key => `data-${key}="${attr(data[key])}"`).join(' ');
});

// The name after the copyright years, or false when the line is turned off.
hexo.extend.helper.register('sphene_footer_owner', function() {
  const value = this.theme.footer && this.theme.footer.copyright;
  if (value === false) return false;
  return String(pick(value, this.config.author || ''));
});

// The Ministry of Public Security record links to its search page by the
// digits of the record number.
hexo.extend.helper.register('sphene_beian', function() {
  const beian = (this.theme.footer && this.theme.footer.beian) || {};
  const items = [];
  if (!isBlank(beian.icp)) items.push({ text: String(beian.icp), url: 'https://beian.miit.gov.cn/' });
  if (!isBlank(beian.police)) {
    const code = String(pick(beian.police_code, String(beian.police).replace(/\D/g, '')));
    items.push({ text: String(beian.police), url: code ? 'https://beian.mps.gov.cn/#/query/webSearch?code=' + code : '' });
  }
  return items;
});

hexo.extend.helper.register('sphene_social', function() {
  const social = (this.theme.footer && this.theme.footer.social) || {};
  const items = Object.keys(social).filter(key => !isBlank(social[key]) && social[key] !== false)
    .map(key => ({ label: key, href: this.url_for(String(social[key])) }));
  const feed = this.config.feed;
  if (this.theme.footer && this.theme.footer.feed && feed && feed.path) {
    const path = Array.isArray(feed.path) ? feed.path[0] : feed.path;
    items.push({ label: 'RSS', href: this.url_for(path) });
  }
  return items;
});
