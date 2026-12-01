/* global hexo */
'use strict';

const { htmlToText, truncate, escapeHTML } = require('../lib/text');
const { isBlank } = require('../lib/config');
const sections = require('../lib/sections');

const BREAK = /<br\s*\/?>/gi;

hexo.extend.helper.register('sphene_description', function() {
  const { page, config } = this;
  if (page.description) return htmlToText(page.description);
  if (this.is_post() || this.is_page()) {
    const text = htmlToText(page.excerpt || page.content);
    if (text) return truncate(text, 150);
  }
  if (config.description) return htmlToText(config.description);
  return htmlToText(String(config.subtitle || '').replace(BREAK, ' '));
});

const VERIFICATION = {
  google: 'google-site-verification',
  bing: 'msvalidate.01',
  baidu: 'baidu-site-verification'
};

hexo.extend.helper.register('sphene_verification', function() {
  const options = this.theme.verification || {};
  return Object.keys(VERIFICATION)
    .filter(key => !isBlank(options[key]))
    .map(key => `<meta name="${VERIFICATION[key]}" content="${escapeHTML(options[key])}">`)
    .join('\n');
});

function absolute(src, base) {
  try {
    return new URL(src, base).href;
  } catch {
    return '';
  }
}

// The share image is the front-matter `image` or `cover`, else the first
// image in the post, else seo.image; relative paths resolve against the page,
// or for the copy of a post in another language, the post it shows.
function shareImage(ctx, pageUrl) {
  const { page } = ctx;
  const owner = isBlank(page.sphene_asset_path) ? pageUrl : ctx.full_url_for(page.sphene_asset_path);
  const own = page.image || page.cover;
  if (!isBlank(own)) return absolute(String(own).startsWith('/') ? ctx.full_url_for(String(own)) : String(own), owner);
  if ((ctx.is_post() || ctx.is_page()) && page.content) {
    const match = /<img\b[^>]*?\ssrc=["']([^"']+)["']/i.exec(page.content);
    if (match && !match[1].startsWith('data:')) {
      return absolute(match[1].startsWith('/') ? ctx.full_url_for(match[1]) : match[1], owner);
    }
  }
  const fallback = (ctx.theme.seo || {}).image;
  return isBlank(fallback) ? '' : absolute(ctx.full_url_for(String(fallback)), pageUrl);
}

function ogLocale(lang) {
  const match = /^([a-z]{2,3})(?:[-_]([a-z]{2}))?$/i.exec(String(lang || ''));
  if (!match) return '';
  return match[2] ? match[1].toLowerCase() + '_' + match[2].toUpperCase() : match[1].toLowerCase();
}

hexo.extend.helper.register('sphene_open_graph', function() {
  const seo = this.theme.seo || {};
  if (!seo.open_graph && !seo.twitter_card) return '';
  const { page, config } = this;
  const url = this.sphene_canonical();
  const isArticle = this.is_post();
  const section = !isArticle && !page.title && !isBlank(page.section) ? this.sphene_current_section() : null;
  const title = htmlToText(page.title || (section && section.label) || config.title);
  const image = shareImage(this, url);
  const tags = [];
  const add = (attr, name, content) => {
    if (!isBlank(content)) tags.push(`<meta ${attr}="${name}" content="${escapeHTML(content)}">`);
  };
  if (seo.open_graph) {
    add('property', 'og:type', isArticle ? 'article' : 'website');
    add('property', 'og:title', title);
    add('property', 'og:description', this.sphene_description());
    add('property', 'og:url', url);
    add('property', 'og:site_name', htmlToText(config.title));
    add('property', 'og:locale', ogLocale(page.lang));
    add('property', 'og:image', image);
    if (isArticle) {
      add('property', 'article:published_time', this.sphene_datetime(page.date));
      // Without front-matter `updated`, Hexo takes the file time, which says
      // nothing once files are copied; it is published only where the page shows it.
      const updated = sections.option(hexo, page, 'post.meta.updated') ? this.sphene_updated(page) : null;
      if (updated) add('property', 'article:modified_time', this.sphene_datetime(updated));
      const list = page.tags && typeof page.tags.toArray === 'function' ? page.tags.toArray() : [];
      list.forEach(tag => add('property', 'article:tag', this.sphene_tag_label(tag.name)));
    }
  }
  if (seo.twitter_card) {
    const card = seo.twitter_card === 'summary_large_image' && image ? 'summary_large_image' : 'summary';
    add('name', 'twitter:card', card);
    if (!isBlank(seo.twitter_site)) {
      const handle = String(seo.twitter_site).trim();
      add('name', 'twitter:site', handle.startsWith('@') ? handle : '@' + handle);
    }
    if (!seo.open_graph) {
      add('name', 'twitter:title', title);
      add('name', 'twitter:description', this.sphene_description());
      add('name', 'twitter:image', image);
    }
  }
  return tags.join('\n');
});
