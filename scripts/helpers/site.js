/* global hexo */
'use strict';

const { htmlToText, truncate } = require('../lib/text');

const ABSOLUTE_URL = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;

function stripIndex(path) {
  return String(path || '').replace(/(^|\/)index\.html$/, '$1');
}

// A menu in _config.sphene.yml replaces the default one instead of being
// deep-merged into it, so the site controls both the entries and their order.
hexo.extend.helper.register('sphene_menu', function() {
  const own = this.config.theme_config && this.config.theme_config.menu;
  const menu = own || this.theme.menu || {};
  const current = '/' + stripIndex(this.path);
  return Object.keys(menu).filter(key => menu[key]).map(key => {
    const target = String(menu[key]);
    const external = ABSOLUTE_URL.test(target);
    const path = stripIndex(target);
    let active = false;
    if (!external) {
      active = path === '/' ? this.is_home() || this.is_post() : current.startsWith(path);
    }
    const label = this.__('menu.' + key);
    return {
      key,
      label: label === 'menu.' + key ? key : label,
      href: this.url_for(target),
      active
    };
  });
});

hexo.extend.helper.register('sphene_plain', str => htmlToText(String(str || '').replace(/<br\s*\/?>/gi, ' ')));

hexo.extend.helper.register('sphene_canonical', function() {
  return stripIndex(this.full_url_for(this.path));
});

hexo.extend.helper.register('sphene_is_404', function() {
  return this.page.layout === '404' || /^404(?:\.html|\/(?:index\.html)?)$/.test(this.path);
});

hexo.extend.helper.register('sphene_description', function() {
  const { page, config } = this;
  if (page.description) return htmlToText(page.description);
  if (this.is_post() || this.is_page()) {
    const text = htmlToText(page.excerpt || page.content);
    if (text) return truncate(text, 150);
  }
  if (config.description) return htmlToText(config.description);
  return htmlToText(String(config.subtitle || '').replace(/<br\s*\/?>/gi, ' '));
});

const FONT_FAMILIES = [
  'Cormorant+Garamond:ital,wght@0,500;0,600;1,500',
  'Inter:wght@400;600',
  'Noto+Serif+SC:wght@400;600;900'
];

hexo.extend.helper.register('sphene_fonts', function() {
  const host = String(this.theme.fonts.host || 'https://fonts.googleapis.com').replace(/\/+$/, '');
  let origin = host;
  try {
    origin = new URL(host).origin;
  } catch {
    // A host without a scheme is used as given.
  }
  return {
    url: host + '/css2?' + FONT_FAMILIES.map(f => 'family=' + f).join('&') + '&display=swap',
    origin,
    // Google serves the stylesheet and the font files from different origins.
    files_origin: origin === 'https://fonts.googleapis.com' ? 'https://fonts.gstatic.com' : ''
  };
});

hexo.extend.helper.register('sphene_year', () => new Date().getFullYear());

// Strings and paths for source/js/sphene.js. "<" is escaped so that text
// inside the JSON cannot close the surrounding <script> element.
hexo.extend.helper.register('sphene_client_config', function() {
  const { theme, config } = this;
  const data = {};
  if (theme.copy_button) {
    data.copy = {
      copy: this.__('code.copy'),
      copied: this.__('code.copied'),
      failed: this.__('code.failed')
    };
  }
  if (theme.search) {
    data.search = {
      path: this.url_for((config.search && config.search.path) || 'search.xml'),
      loading: this.__('search.loading'),
      empty: this.__('search.empty'),
      // Passing '%s' keeps the placeholder for the script to fill in.
      hits: this.__('search.hits', '%s'),
      failed: this.__('search.failed')
    };
  }
  return JSON.stringify(data).replace(/</g, '\\u003c');
});
