/* global hexo */
'use strict';

const { htmlToText, truncate } = require('../lib/text');

function toArray(list) {
  if (!list) return [];
  if (Array.isArray(list)) return list;
  if (typeof list.toArray === 'function') return list.toArray();
  return typeof list[Symbol.iterator] === 'function' ? Array.from(list) : [];
}

function collator(ctx) {
  return new Intl.Collator(ctx.page.lang || undefined, { numeric: true, sensitivity: 'base' });
}

// Numbers run from 01 for the oldest post across the whole site, so they do not
// depend on pagination, grouping or which list a post appears in. The table is
// rebuilt whenever Hexo hands out a new `site.posts` query, i.e. once per generation.
let numberTable = { source: null, map: new Map(), width: 2 };

function postNumbers(ctx) {
  const source = ctx.site.posts;
  if (numberTable.source !== source) {
    const posts = toArray(source).slice().sort((a, b) => a.date - b.date || String(a.title).localeCompare(String(b.title)));
    const map = new Map();
    posts.forEach((post, i) => map.set(post._id, i + 1));
    numberTable = { source, map, width: Math.max(2, String(posts.length).length) };
  }
  return numberTable;
}

hexo.extend.helper.register('sphene_post_no', function(post) {
  if (!post) return '';
  const { map, width } = postNumbers(this);
  const n = map.get(post._id);
  return n ? String(n).padStart(width, '0') : '';
});

hexo.extend.helper.register('sphene_group_by_year', posts => {
  const groups = [];
  for (const post of toArray(posts)) {
    const year = post.date.year();
    const last = groups[groups.length - 1];
    if (last && last.year === year) last.posts.push(post);
    else groups.push({ year, posts: [post] });
  }
  return groups;
});

hexo.extend.helper.register('sphene_summary', (post, length = 120) => {
  const text = htmlToText(post.description || post.excerpt || post.content);
  return truncate(text, length);
});

// Hexo stores a category chain from parent to child; the child is the most specific.
hexo.extend.helper.register('sphene_leaf_category', post => {
  const categories = toArray(post && post.categories);
  return categories.length ? categories[categories.length - 1] : null;
});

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
  return this.date(new Date(year, (month || 1) - 1, 1), this.__(month ? 'date.month' : 'date.year'));
});

hexo.extend.helper.register('sphene_tags', function() {
  const compare = collator(this);
  return toArray(this.site.tags).filter(tag => tag.length).sort((a, b) => compare.compare(a.name, b.name));
});

hexo.extend.helper.register('sphene_category_rows', function() {
  const compare = collator(this);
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
    const list = (children.get(parent) || []).sort((a, b) => compare.compare(a.name, b.name));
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

// Returns '' when the post has fewer than two headings, where a table of
// contents would only repeat the single heading.
hexo.extend.helper.register('sphene_toc', function(post) {
  const options = this.theme.toc || {};
  if (!options.enable || post.toc === false) return '';
  const html = this.toc(post.content, {
    class: 'toc',
    list_number: false,
    max_depth: options.max_depth || 3
  });
  return (html.match(/<li /g) || []).length >= 2 ? html : '';
});
