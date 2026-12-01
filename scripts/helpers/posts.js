/* global hexo */
'use strict';

const { htmlToText, truncate } = require('../lib/text');
const { isBlank, pick, positiveNumber } = require('../lib/config');
const { toArray } = require('../lib/lists');
const sections = require('../lib/sections');
const i18n = require('../lib/i18n');

// One option for one post: front-matter, then the post's section, then the theme.
const option = (post, path, fallback) => sections.option(hexo, post, path, fallback);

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
// whenever Hexo hands out a new `posts` query, i.e. once per generation. It
// counts the posts of the default site, and the copies of a post in other
// languages share its number.
let numberTable = { source: null, from: null, map: new Map(), width: 2 };

function postNumbers(ctx) {
  const source = hexo.locals.get('posts');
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
  const article = i18n.articleOf(hexo, post);
  const n = map.get(article ? article.id : post._id);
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
  const source = SUMMARY_SOURCES[pick(option(post, 'post_list.summary'), 'auto')];
  if (!source) return '';
  return truncate(htmlToText(source(post)), positiveNumber(option(post, 'post_list.summary_length'), 120));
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
  if (!isBlank(page.section)) {
    const key = String(page.section);
    return toArray(site.posts).filter(post => (sections.sectionOf(hexo, post) || {}).key === key).length;
  }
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
  if (!option(post, 'post.toc.enable')) return '';
  const html = this.toc(post.content, {
    class: 'toc',
    list_number: false,
    max_depth: positiveNumber(option(post, 'post.toc.max_depth'), 3)
  });
  const minHeadings = option(post, 'post.toc.min_headings');
  const minimum = isBlank(minHeadings) ? 2 : Number(minHeadings);
  return html && (html.match(/<li /g) || []).length >= minimum ? html : '';
});

// Where the metadata and the table of contents go on post pages; pages use
// the same column of text as posts.
hexo.extend.helper.register('sphene_post_layout', function() {
  const toc = option(this.page, 'post.toc.position');
  return {
    meta: option(this.page, 'post.meta.layout') === 'column' ? 'column' : 'inline',
    toc: toc === 'right' || toc === 'left' ? toc : 'float'
  };
});

// How the folded table of contents above the text of a float post starts:
// open, closed, or wide (open only on wide screens, which the page decides
// as it loads). Headings are counted as min_headings counts them.
hexo.extend.helper.register('sphene_toc_fold', function(html) {
  const fold = option(this.page, 'post.toc.fold');
  if (fold === 'open' || fold === 'closed') return fold;
  const count = (String(html || '').match(/<li /g) || []).length;
  return count >= positiveNumber(option(this.page, 'post.toc.open_headings'), 6) ? 'wide' : 'closed';
});

// Attributes for the table of contents navigation: lower-roman is the
// stylesheet default, none hides the counters, any other list-style-type
// keyword replaces it.
hexo.extend.helper.register('sphene_toc_style', function() {
  const numbering = option(this.page, 'post.toc.numbering');
  const style = isBlank(numbering) || numbering === false ? 'none' : String(numbering).trim();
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
  const { page, config } = this;
  if (!option(page, 'post.copyright.enable')) return null;
  const author = option(page, 'post.copyright.author');
  const ownLicense = !isBlank(page.license);
  return {
    author: author === false ? '' : String(pick(author, config.author || '')),
    link: option(page, 'post.copyright.link') === false ? '' : this.sphene_canonical(),
    license: String(ownLicense ? page.license : pick(option(page, 'post.copyright.license'), '')),
    license_url: String(ownLicense ? pick(page.license_url, '') : pick(option(page, 'post.copyright.license_url'), ''))
  };
});

// A post is a reprint when its front matter carries a reprint-link; the theme
// marks the title and the converter has already put the source in the footer.
hexo.extend.helper.register('sphene_reprint', function(post) {
  const link = post && post['reprint-link'];
  return (typeof link === 'string' && link.trim()) ? link.trim() : '';
});

// A post belongs to a series when its front matter sets `series`; the writer
// also sets series_index and series_total so the position needs no site scan.
hexo.extend.helper.register('sphene_series', function(post) {
  if (!post || !post.series) return null;
  const name = String(post.series).trim();
  if (!name) return null;
  const index = Number(post.series_index) || null;
  const total = Number(post.series_total) || null;
  return { name, index, total };
});
