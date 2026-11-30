/* global hexo */
'use strict';

const { htmlToText } = require('../lib/text');
const { isBlank, pick, localized, positiveNumber, cssValue, cssLength } = require('../lib/config');
const custom = require('../lib/custom');
const sections = require('../lib/sections');
const i18n = require('../lib/i18n');

const ABSOLUTE_URL = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;
// A URL written into url("...") inside a <style> element.
const UNSAFE_URL = /["'\\\s<>{};]|\/\*/;
const BREAK = /<br\s*\/?>/gi;

function stripIndex(path) {
  return String(path || '').replace(/(^|\/)index\.html$/, '$1');
}

// Entries are `key: path`, `key: {url, label, new_tab}` or `key: {section}`;
// a key the language files do not know is shown as written. An entry set to
// false, or naming a section that does not exist, is left out. A post marks
// the entry of its section when the menu has one, and the home entry otherwise.
// Pages of other languages compare their address on the default site.
hexo.extend.helper.register('sphene_menu', function() {
  const menu = this.theme.menu || {};
  const languages = i18n.settings(hexo);
  const current = '/' + stripIndex(languages.enabled ? i18n.split(languages, this.path).base : this.path);
  const { byKey } = sections.sections(hexo);
  const here = this.sphene_current_section();
  const sectionOf = entry => (entry && typeof entry === 'object' && !isBlank(entry.section) ? byKey.get(String(entry.section).trim()) : null);
  const postInMenu = Boolean(this.is_post() && here && Object.keys(menu).some(key => {
    const section = sectionOf(menu[key]);
    return section && section.key === here.key;
  }));
  const items = [];
  for (const key of Object.keys(menu)) {
    const value = menu[key];
    if (!value) continue;
    const entry = typeof value === 'object' ? value : { url: value };
    const section = sectionOf(entry);
    if (!isBlank(entry.section) && !(section && section.path)) continue;
    const target = section ? '/' + section.path : String(pick(entry.url, pick(entry.path, '')));
    if (!target) continue;
    const external = ABSOLUTE_URL.test(target);
    let active = false;
    if (section) {
      active = Boolean(here && here.key === section.key) || current.startsWith(target);
    } else if (!external) {
      const path = stripIndex(target);
      active = path === '/' ? this.is_home() || (this.is_post() && !postInMenu) : current.startsWith(path);
    }
    const translated = this.__('menu.' + key);
    const own = localized(entry.label, this.page.lang, languages.default);
    items.push({
      key,
      label: own || (section ? localized(section.label, this.page.lang, languages.default) || section.key : '') || (translated === 'menu.' + key ? key : translated),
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

// A page showing a post untranslated under another language's interface
// names the page in the post's own language.
hexo.extend.helper.register('sphene_canonical', function() {
  return this.sphene_mirror() || stripIndex(this.full_url_for(this.path));
});

// The not-found page of another language sits under that language's prefix.
hexo.extend.helper.register('sphene_is_404', function() {
  const languages = i18n.settings(hexo);
  const path = languages.enabled ? i18n.split(languages, this.path).base : this.path;
  return this.page.layout === '404' || /^404(?:\.html|\/(?:index\.html)?)$/.test(path);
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

// thumbnail.ratio as a CSS aspect-ratio: 4/3, 4:3, 4 / 3 or 1.5.
function cssRatio(value) {
  if (isBlank(value)) return '';
  const match = /^\s*(\d+(?:\.\d+)?)\s*(?:[/:]\s*(\d+(?:\.\d+)?)\s*)?$/.exec(String(value));
  if (!match) return '';
  const width = Number(match[1]);
  const height = match[2] === undefined ? 1 : Number(match[2]);
  return width > 0 && height > 0 ? width + ' / ' + height : '';
}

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
    ['--measure', cssLength((this.theme.post || {}).text_width)],
    ['--font-serif', cssValue(fonts.serif)],
    ['--font-display', cssValue(fonts.display)],
    ['--font-sans', cssValue(fonts.sans)],
    ['--font-mono', cssValue(fonts.mono)]
  ];
  const thumbnail = this.theme.thumbnail || {};
  const ratio = cssRatio(thumbnail.ratio);
  const size = cssLength(thumbnail.size);
  if (ratio && ratio !== '4 / 3') declarations.push(['--thumb-ratio', ratio]);
  if (size && size !== '96px') declarations.push(['--thumb-size', size]);
  const logo = this.sphene_logo();
  if (logo && (logo.width !== 58 || logo.height !== 58)) {
    declarations.push(['--logo-width', logo.width + 'px'], ['--logo-height', logo.height + 'px']);
  }
  const image = isBlank(style.background_image) ? '' : this.url_for(String(style.background_image).trim());
  if (image && !UNSAFE_URL.test(image)) {
    declarations.push(['--paper-texture', 'url("' + image + '")'], ['--paper-texture-size', 'auto']);
  } else if (style.texture === null || style.texture === '' || style.texture === false || style.texture === 'none') {
    declarations.push(['--paper-texture', 'none']);
  }
  const css = declarations.filter(([, value]) => value).map(([name, value]) => name + ': ' + value).join('; ');
  return css ? ':root { ' + css + ' }' : '';
});

// The mobile toolbar colour: theme_color, else the page colour; false leaves it to the browser.
hexo.extend.helper.register('sphene_theme_color', function() {
  const value = this.theme.theme_color;
  if (value === false) return '';
  return isBlank(value) ? cssValue((this.theme.style || {}).paper) || '#f5f0e6' : String(value);
});

hexo.extend.helper.register('sphene_custom', key => custom.state[key] || '');

hexo.extend.helper.register('sphene_year', () => new Date().getFullYear());

// Strings, paths and switches for source/js/sphene.js. "<" is escaped so that
// text inside the JSON cannot close the surrounding <script> element.
hexo.extend.helper.register('sphene_client_config', function() {
  const { theme } = this;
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
      path: this.sphene_search_path(),
      hotkey: search.hotkey !== false,
      limit: Math.round(positiveNumber(search.max_results, 30)),
      loading: this.__('search.loading'),
      empty: this.__('search.empty'),
      // Passing '%s' keeps the placeholder for the script to fill in.
      hits: this.__('search.hits', '%s'),
      failed: this.__('search.failed')
    };
  }
  if (theme.back_to_top) data.top = { label: this.__('widget.top') };
  if (this.is_post() && this.sphene_post_layout().toc === 'float') {
    data.toc = { label: this.__('widget.toc'), close: this.__('widget.close') };
  }
  if (theme.reading_progress && this.is_post()) data.progress = true;
  if (theme.image_zoom) data.zoom = { close: this.__('widget.close') };
  return JSON.stringify(data).replace(/</g, '\\u003c');
});
