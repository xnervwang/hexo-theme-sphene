'use strict';

const { format } = require('util');

function toArray(list) {
  if (!list) return [];
  if (Array.isArray(list)) return list;
  if (typeof list.toArray === 'function') return list.toArray();
  return typeof list[Symbol.iterator] === 'function' ? Array.from(list) : [];
}

// A route path as Hexo's generators write it: no leading slash, a trailing
// slash, '' for the site root.
function routePath(path) {
  const trimmed = String(path || '').trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? trimmed + '/' : '';
}

// The pages of one list, with the fields hexo-pagination gives them, so that
// the paginator helper and the list templates treat them like the home page.
function paginate(base, posts, options) {
  const { perPage, dir, layout, data } = options;
  const total = perPage ? Math.max(1, Math.ceil(posts.length / perPage)) : 1;
  const url = i => (i > 1 ? base + format(dir + '/%d/', i) : base);
  const pages = [];
  for (let i = 1; i <= total; i++) {
    pages.push({
      path: url(i),
      layout,
      data: Object.assign({
        base,
        total,
        current: i,
        current_url: url(i),
        posts: perPage ? posts.slice(perPage * (i - 1), perPage * i) : posts,
        prev: i > 1 ? i - 1 : 0,
        prev_link: i > 1 ? url(i - 1) : '',
        next: i < total ? i + 1 : 0,
        next_link: i < total ? url(i + 1) : ''
      }, data)
    });
  }
  return pages;
}

// Splits `posts` by `keyOf(post)` and writes one paginated list for each
// entry of `groups` ({ key, path, data }), in the order of `posts`. A group
// without posts or without a path gets no pages. `posts` may be a Hexo query;
// its filter returns a query, which the list templates expect in page.posts.
function groupedLists(posts, keyOf, groups, options) {
  const pages = [];
  for (const group of groups) {
    if (!group.path) continue;
    const members = posts.filter(post => keyOf(post) === group.key);
    if (!members.length) continue;
    pages.push(...paginate(group.path, members,
      Object.assign({}, options, { data: Object.assign({}, options.data, group.data) })));
  }
  return pages;
}

module.exports = { toArray, routePath, paginate, groupedLists };
