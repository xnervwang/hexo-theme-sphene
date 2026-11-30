/* global hexo */
'use strict';

const { htmlToText, truncate } = require('../lib/text');
const { isBlank, pick, positiveNumber, cssValue, cssLength } = require('../lib/config');

const ABSOLUTE_URL = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;
const BREAK = /<br\s*\/?>/gi;

function stripIndex(path) {
  return String(path || '').replace(/(^|\/)index\.html$/, '$1');
}

// A label is either one string or a map from language code to string.
function localized(label, lang) {
  if (isBlank(label) || typeof label !== 'object') return isBlank(label) ? '' : String(label);
  return String(pick(label[lang], pick(label[String(lang).split('-')[0]], Object.values(label)[0] || '')));
}

// Entries are `key: path` or `key: {url, label, new_tab}`; a key the language
// files do not know is shown as written. An entry set to false is left out.
hexo.extend.helper.register('sphene_menu', function() {
  const menu = this.theme.menu || {};
  const current = '/' + stripIndex(this.path);
  const items = [];
  for (const key of Object.keys(menu)) {
    const value = menu[key];
    if (!value) continue;
    const entry = typeof value === 'object' ? value : { url: value };
    const target = String(pick(entry.url, pick(entry.path, '')));
    if (!target) continue;
    const external = ABSOLUTE_URL.test(target);
    let active = false;
    if (!external) {
      const path = stripIndex(target);
      active = path === '/' ? this.is_home() || this.is_post() : current.startsWith(path);
    }
    const translated = this.__('menu.' + key);
    items.push({
      key,
      label: localized(entry.label, this.page.lang) || (translated === 'menu.' + key ? key : translated),
      href: this.url_for(target),
      new_tab: typeof entry.new_tab === 'boolean' ? entry.new_tab : external,
      active
    });
  }
  return items;
});

hexo.extend.helper.register('sphene_plain', str => htmlToText(String(str || '').replace(BREAK, ' ')));

hexo.extend.helper.register('sphene_logo', function() {
  let logo = this.theme.logo;
  if (typeof logo === 'string') logo = { image: logo };
  if (!logo || isBlank(logo.image)) return null;
  return {
    src: this.url_for(String(logo.image)),
    width: Math.round(positiveNumber(logo.width, 58)),
    height: Math.round(positiveNumber(logo.height, 58))
  };
});

// One entry per line of the subtitle, or none where it is not shown.
hexo.extend.helper.register('sphene_subtitle', function() {
  const options = this.theme.subtitle || {};
  const display = pick(options.display, 'all');
  if (!display || display === 'none' || (display === 'home' && !this.is_home())) return [];
  const raw = String(this.config.subtitle || '');
  const lines = options.line_breaks ? raw.split(BREAK) : [raw.replace(BREAK, ' ')];
  return lines.map(htmlToText).filter(Boolean);
});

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
  return htmlToText(String(config.subtitle || '').replace(BREAK, ' '));
});

const DEFAULT_FAMILIES = [
  'Cormorant+Garamond:ital,wght@0,500;0,600;1,500',
  'Inter:wght@400;600',
  'Noto+Serif+SC:wght@400;600;900'
];

hexo.extend.helper.register('sphene_fonts', function() {
  const options = this.theme.fonts || {};
  const families = Array.isArray(options.families) ? options.families.filter(f => !isBlank(f)) : DEFAULT_FAMILIES;
  if (!families.length) return null;
  const host = String(pick(options.host, 'https://fonts.googleapis.com')).replace(/\/+$/, '');
  let origin = host;
  try {
    origin = new URL(host).origin;
  } catch {
    // A host without a scheme is used as given.
  }
  return {
    url: host + '/css2?' + families.map(f => 'family=' + String(f).trim().replace(/ /g, '+')).join('&') + '&display=swap',
    origin,
    // Google serves the stylesheet and the font files from different origins.
    files_origin: origin === 'https://fonts.googleapis.com' ? 'https://fonts.gstatic.com' : ''
  };
});

// Site overrides of the CSS custom properties in source/css/_variables.styl.
// Values that could break out of the declaration are dropped.
hexo.extend.helper.register('sphene_style_overrides', function() {
  const style = this.theme.style || {};
  const fonts = this.theme.fonts || {};
  const declarations = [
    ['--accent', cssValue(style.accent)],
    ['--paper', cssValue(style.paper)],
    ['--ink', cssValue(style.ink)],
    ['--content-width', cssLength(style.content_width)],
    ['--font-serif', cssValue(fonts.serif)],
    ['--font-display', cssValue(fonts.display)],
    ['--font-sans', cssValue(fonts.sans)],
    ['--font-mono', cssValue(fonts.mono)]
  ];
  const logo = this.sphene_logo();
  if (logo && (logo.width !== 58 || logo.height !== 58)) {
    declarations.push(['--logo-width', logo.width + 'px'], ['--logo-height', logo.height + 'px']);
  }
  const css = declarations.filter(([, value]) => value).map(([name, value]) => name + ': ' + value).join('; ');
  return css ? ':root { ' + css + ' }' : '';
});

hexo.extend.helper.register('sphene_year', () => new Date().getFullYear());

// Strings, paths and switches for source/js/sphene.js. "<" is escaped so that
// text inside the JSON cannot close the surrounding <script> element.
hexo.extend.helper.register('sphene_client_config', function() {
  const { theme, config } = this;
  const data = {};
  const code = theme.code || {};
  if (code.copy_button) {
    data.copy = {
      copy: this.__('code.copy'),
      copied: this.__('code.copied'),
      failed: this.__('code.failed')
    };
  }
  if (code.wrap) data.wrap = true;
  const search = theme.search || {};
  if (search.enable) {
    data.search = {
      path: this.url_for((config.search && config.search.path) || 'search.xml'),
      hotkey: search.hotkey !== false,
      limit: Math.round(positiveNumber(search.max_results, 30)),
      loading: this.__('search.loading'),
      empty: this.__('search.empty'),
      // Passing '%s' keeps the placeholder for the script to fill in.
      hits: this.__('search.hits', '%s'),
      failed: this.__('search.failed')
    };
  }
  return JSON.stringify(data).replace(/</g, '\\u003c');
});
