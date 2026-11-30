/* global hexo */
'use strict';

const { htmlToText, truncate } = require('../lib/text');

function toArray(list) {
  if (!list) return [];
  if (Array.isArray(list)) return list;
  if (typeof list.toArray === 'function') return list.toArray();
  return typeof list[Symbol.iterator] === 'function' ? Array.from(list) : [];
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
