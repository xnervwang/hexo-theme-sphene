/* global hexo */
'use strict';

const { isBlank, pick, localized } = require('../lib/config');
const sections = require('../lib/sections');
const i18n = require('../lib/i18n');

const ABSOLUTE_URL = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;
const FIRST_IMAGE = /<img\b[^>]*?\ssrc=["']([^"']+)["']/i;
const POSITIONS = ['left', 'right', 'card'];

function view(ctx, section) {
  return {
    key: section.key,
    label: localized(section.label, ctx.page.lang, i18n.settings(hexo).default) || section.key,
    path: section.path,
    url: section.path ? ctx.url_for('/' + section.path) : ''
  };
}

// The section of a post, or of a key; null without sections.
hexo.extend.helper.register('sphene_section', function(target) {
  if (isBlank(target)) return null;
  const section = typeof target === 'string' ? sections.sections(hexo).byKey.get(target) : sections.sectionOf(hexo, target);
  return section ? view(this, section) : null;
});

// The section of the page being rendered: the one a section list shows, the
// one a category belongs to, or the one a post belongs to.
hexo.extend.helper.register('sphene_current_section', function() {
  const { page } = this;
  if (this.is_post()) return this.sphene_section(page);
  if (!isBlank(page.section)) return this.sphene_section(String(page.section));
  if (!isBlank(page.category)) {
    const key = sections.sections(hexo).byCategory.get(String(page.category).trim());
    return key ? this.sphene_section(key) : null;
  }
  return null;
});

// One theme option for one post, after its front-matter and its section.
hexo.extend.helper.register('sphene_option', function(path, post, fallback) {
  return sections.option(hexo, post || null, String(path), fallback);
});

// Whether rows of a post list name the section before the category. A
// section's own list leaves it out, since every row would repeat it.
hexo.extend.helper.register('sphene_list_sections', function() {
  if (!sections.sections(hexo).items.length || !isBlank(this.page.section)) return false;
  return Boolean((this.theme.post_list || {}).section);
});

// The category tabs for a section list or a category page: the section's
// categories plus an "all" tab, with which one is current. Null off them.
hexo.extend.helper.register('sphene_category_tabs', function() {
  const page = this.page;
  let key = null, current = null;
  if (!isBlank(page.section)) {
    key = String(page.section).trim();
  } else if (!isBlank(page.category)) {
    current = String(page.category).trim();
    key = sections.sections(hexo).byCategory.get(current) || null;
  }
  if (!key) return null;
  const section = this.sphene_section(key);
  if (!section || !section.url) return null;
  const categories = this.sphene_section_categories(key);
  if (!categories.length) return null;
  return { allUrl: section.url, current, categories };
});

// The categories a section groups, in the order the config lists them, each
// with the address of its category page. Categories with no page are left out.
hexo.extend.helper.register('sphene_section_categories', function(key) {
  if (isBlank(key)) return [];
  const byCategory = sections.sections(hexo).byCategory;
  const wanted = String(key).trim();
  const names = [];
  for (const [name, k] of byCategory) if (k === wanted) names.push(name);
  if (!names.length) return [];
  const cats = hexo.locals.get('categories').toArray();
  const out = [];
  for (const name of names) {
    const cat = cats.find(c => c.name === name);
    if (cat) out.push({ name, url: this.url_for(cat.path) });
  }
  return out;
});

// The display label for a category in the page's language. Categories keep their
// original (Chinese) name; category_labels in the config gives a label for other
// languages, and a language the entry does not list falls back to the name itself.
hexo.extend.helper.register('sphene_category_label', function(name) {
  if (isBlank(name)) return name;
  const entry = (this.theme.category_labels || {})[String(name).trim()];
  if (!entry || typeof entry !== 'object') return name;
  const lang = String(this.page.lang || '');
  const value = pick(entry[lang], entry[lang.split('-')[0]]);
  return isBlank(value) ? name : String(value);
});

// The display label for a tag in the page's language, the same way as categories:
// tags keep their original (Chinese) name, and tag_labels gives a per-language label.
hexo.extend.helper.register('sphene_tag_label', function(name) {
  if (isBlank(name)) return name;
  const entry = (this.theme.tag_labels || {})[String(name).trim()];
  if (!entry || typeof entry !== 'object') return name;
  const lang = String(this.page.lang || '');
  const value = pick(entry[lang], entry[lang.split('-')[0]]);
  return isBlank(value) ? name : String(value);
});

hexo.extend.helper.register('sphene_thumbnail_position', function() {
  const position = (this.theme.thumbnail || {}).position;
  return POSITIONS.includes(position) ? position : POSITIONS[0];
});

function list(value) {
  if (isBlank(value)) return [];
  return (Array.isArray(value) ? value : [value]).filter(v => !isBlank(v)).map(v => String(v).trim());
}

// Front-matter values are site paths or URLs; an image in the text keeps the
// address it has there, resolved against the post when it is relative. The
// copy of a post in another language resolves against the post it shows.
function address(ctx, post, src, fromText) {
  const value = String(src).trim();
  if (ABSOLUTE_URL.test(value) || /^data:/i.test(value)) return value;
  if (value.startsWith('/')) return fromText ? value : ctx.url_for(value);
  return ctx.url_for(String(post.sphene_asset_path || post.path || '').replace(/[^/]*$/, '') + value);
}

// The thumbnail of a post in a list, as { src, placeholder }, or null when
// its section does not show thumbnails or there is no image to show. The
// sources are tried in the order of thumbnail.lookup.
hexo.extend.helper.register('sphene_thumbnail', function(post) {
  if (!post || !sections.option(hexo, post, 'post_list.thumbnail', false)) return null;
  const options = this.theme.thumbnail || {};
  for (const source of list(options.lookup)) {
    if (source === 'front_matter') {
      const key = list(options.front_matter_keys).find(k => typeof post[k] === 'string' && post[k].trim());
      if (key) return { src: address(this, post, post[key], false), placeholder: false };
    } else if (source === 'first_image') {
      const match = FIRST_IMAGE.exec(post.content || '');
      if (match && !/^data:/i.test(match[1])) return { src: address(this, post, match[1], true), placeholder: false };
    }
  }
  const placeholder = pick(options.placeholder, '');
  return placeholder ? { src: address(this, post, placeholder, false), placeholder: true } : null;
});
