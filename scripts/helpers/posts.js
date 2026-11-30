/* global hexo */
'use strict';

const { htmlToText, truncate } = require('../lib/text');
const { isBlank, pick, positiveNumber } = require('../lib/config');

function toArray(list) {
  if (!list) return [];
  if (Array.isArray(list)) return list;
  if (typeof list.toArray === 'function') return list.toArray();
  return typeof list[Symbol.iterator] === 'function' ? Array.from(list) : [];
}

// The zh collation orders Han names by pinyin but puts all of them before
// Latin ones; names starting with Latin letters, digits or symbols go first.
const CJK_START = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function nameOrder(ctx) {
  const collator = new Intl.Collator(ctx.page.lang || undefined, { numeric: true, sensitivity: 'base' });
  const group = name => (CJK_START.test(name) ? 1 : 0);
  return (a, b) => group(a) - group(b) || collator.compare(a, b);
}

// The same zone the date helper formats in, so that a post grouped under a
// year never shows a date from another year.
function zoned(ctx, date) {
  const m = ctx.moment(date);
  return ctx.config.timezone ? m.tz(ctx.config.timezone) : m;
}

// Numbers are assigned across the whole site, so they do not depend on
// pagination, grouping or which list a post appears in. The table is rebuilt
// whenever Hexo hands out a new `site.posts` query, i.e. once per generation.
let numberTable = { source: null, from: null, map: new Map(), width: 2 };

function postNumbers(ctx) {
  const source = ctx.site.posts;
  const from = (ctx.theme.numbering || {}).from === 'newest' ? 'newest' : 'oldest';
  if (numberTable.source !== source || numberTable.from !== from) {
    const posts = toArray(source).slice().sort((a, b) => a.date - b.date || String(a.title).localeCompare(String(b.title)));
    if (from === 'newest') posts.reverse();
    const map = new Map();
    posts.forEach((post, i) => map.set(post._id, i + 1));
    numberTable = { source, from, map, width: Math.max(2, String(posts.length).length) };
  }
  return numberTable;
}

hexo.extend.helper.register('sphene_post_no', function(post) {
  if (!post || !(this.theme.numbering || {}).enable) return '';
  const { map, width } = postNumbers(this);
  const n = map.get(post._id);
  return n ? String(n).padStart(width, '0') : '';
});

// Year archive pages already carry the year as their title, so a single
// group there gets no heading of its own.
hexo.extend.helper.register('sphene_group_by_year', function(posts) {
  const list = toArray(posts);
  const options = this.theme.post_list || {};
  if (!options.group_by_year || this.page.year) return [{ year: null, posts: list }];
  const groups = [];
  for (const post of list) {
    const year = zoned(this, post.date).year();
    const last = groups[groups.length - 1];
    if (last && last.year === year) last.posts.push(post);
    else groups.push({ year, posts: [post] });
  }
  return groups;
});

const SUMMARY_SOURCES = {
  auto: post => post.description || post.excerpt || post.content,
  description: post => post.description,
  excerpt: post => post.excerpt,
  content: post => post.content
};

hexo.extend.helper.register('sphene_summary', function(post) {
  const options = this.theme.post_list || {};
  const source = SUMMARY_SOURCES[pick(options.summary, 'auto')];
  if (!source) return '';
  return truncate(htmlToText(source(post)), positiveNumber(options.summary_length, 120));
});

// Hexo stores a category chain from parent to child; the child is the most specific.
hexo.extend.helper.register('sphene_leaf_category', post => {
  const categories = toArray(post && post.categories);
  return categories.length ? categories[categories.length - 1] : null;
});

// Year and month archives are counted with the machine's local time, the way
// hexo-generator-archive assigns posts to those pages.
hexo.extend.helper.register('sphene_list_count', function() {
  const { page, site } = this;
  if (page.category) {
    const category = toArray(site.categories).find(c => c.path === page.base);
    return category ? category.length : 0;
  }
  if (page.tag) {
    const tag = toArray(site.tags).find(t => t.path === page.base);
    return tag ? tag.length : 0;
  }
  if (page.year) {
    return toArray(site.posts).filter(post => post.date.year() === page.year
      && (!page.month || post.date.month() + 1 === page.month)).length;
  }
  return site.posts.length;
});

hexo.extend.helper.register('sphene_archive_label', function() {
  const { year, month } = this.page;
  if (!year) return '';
  // Helpers reach moment as a bound function without its static methods, so
  // the first day is built in local time and then moved to the site zone
  // keeping its wall-clock time.
  const start = this.moment([year, (month || 1) - 1, 1]);
  if (this.config.timezone) start.tz(this.config.timezone, true);
  return this.date(start, this.__(month ? 'date.month' : 'date.year'));
});

hexo.extend.helper.register('sphene_tags', function() {
  const order = nameOrder(this);
  return toArray(this.site.tags).filter(tag => tag.length).sort((a, b) => order(a.name, b.name));
});

hexo.extend.helper.register('sphene_category_rows', function() {
  const order = nameOrder(this);
  const categories = toArray(this.site.categories).filter(c => c.length);
  const children = new Map();
  for (const category of categories) {
    const parent = category.parent || '';
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(category);
  }
  const known = new Set(categories.map(c => c._id));
  const rows = [];
  const walk = (parent, depth) => {
    const list = (children.get(parent) || []).sort((a, b) => order(a.name, b.name));
    for (const category of list) {
      rows.push({ name: category.name, path: category.path, count: category.length, depth });
      walk(category._id, depth + 1);
    }
  };
  walk('', 0);
  for (const [parent] of children) {
    if (parent && !known.has(parent)) walk(parent, 0);
  }
  return rows;
});

// Front-matter `toc: true` or `toc: false` overrides post.toc.enable for one post.
hexo.extend.helper.register('sphene_toc', function(post) {
  const options = (this.theme.post && this.theme.post.toc) || {};
  const enabled = typeof post.toc === 'boolean' ? post.toc : options.enable;
  if (!enabled) return '';
  const html = this.toc(post.content, {
    class: 'toc',
    list_number: false,
    max_depth: positiveNumber(options.max_depth, 3)
  });
  const minimum = isBlank(options.min_headings) ? 2 : Number(options.min_headings);
  return html && (html.match(/<li /g) || []).length >= minimum ? html : '';
});

// Where the metadata and the table of contents go on post pages; pages use
// the same column of text as posts.
hexo.extend.helper.register('sphene_post_layout', function() {
  const post = this.theme.post || {};
  return {
    meta: (post.meta || {}).layout === 'column' ? 'column' : 'inline',
    toc: (post.toc || {}).position === 'left' ? 'left' : 'right'
  };
});

// Attributes for the table of contents navigation: lower-roman is the
// stylesheet default, none hides the counters, any other list-style-type
// keyword replaces it.
hexo.extend.helper.register('sphene_toc_style', function() {
  const toc = (this.theme.post && this.theme.post.toc) || {};
  const style = isBlank(toc.numbering) || toc.numbering === false ? 'none' : String(toc.numbering).trim();
  if (style === 'none') return ' data-numbering="none"';
  if (style === 'lower-roman' || !/^[a-z][a-z-]*$/.test(style)) return '';
  return ` style="--toc-counter: ${style}"`;
});

// ISO 8601 with the offset of the zone the dates are shown in.
hexo.extend.helper.register('sphene_datetime', function(date) {
  return zoned(this, date).locale('en').format('YYYY-MM-DDTHH:mm:ssZ');
});

// Returns `updated` only when it falls on a later calendar day than `date`.
hexo.extend.helper.register('sphene_updated', function(post) {
  if (!post.updated || !post.date) return null;
  const day = date => zoned(this, date).locale('en').format('YYYY-MM-DD');
  return day(post.updated) > day(post.date) ? post.updated : null;
});

// Front-matter `copyright: false` hides the notice on one post and `true`
// shows it when post.copyright.enable is off; `license` and `license_url`
// replace the defaults for that post.
hexo.extend.helper.register('sphene_copyright', function() {
  const options = (this.theme.post && this.theme.post.copyright) || {};
  const { page, config } = this;
  const enabled = typeof page.copyright === 'boolean' ? page.copyright : options.enable;
  if (!enabled) return null;
  const ownLicense = !isBlank(page.license);
  return {
    author: options.author === false ? '' : String(pick(options.author, config.author || '')),
    link: options.link === false ? '' : this.sphene_canonical(),
    license: String(ownLicense ? page.license : pick(options.license, '')),
    license_url: String(ownLicense ? pick(page.license_url, '') : pick(options.license_url, ''))
  };
});
