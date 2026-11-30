'use strict';

const { getPath, isBlank, pick } = require('./config');
const { toArray, routePath, groupedLists } = require('./lists');
const i18n = require('./i18n');

// Front-matter keys that set one option for one post. Only a boolean counts;
// any other value leaves the option to the section and the theme.
const FRONT_MATTER = {
  'post.toc.enable': 'toc',
  'post.drop_cap': 'drop_cap',
  'post.copyright.enable': 'copyright'
};

// Option groups a section can override, and the key that holds the override
// inside a sections.items entry.
const SCOPES = { post: 'post', post_list: 'list' };

const plain = value => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

function names(value) {
  if (isBlank(value)) return [];
  return (Array.isArray(value) ? value : [value]).filter(v => !isBlank(v)).map(v => String(v).trim());
}

// The sections option as lookup tables. Problems are reported through `warn`
// and resolved the way the README describes: the first definition wins.
function normalize(options, warn) {
  const entries = Array.isArray(options && options.items) ? options.items : [];
  const items = [];
  const byKey = new Map();
  const byCategory = new Map();
  const paths = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || isBlank(entry.key)) {
      warn('Sphene: an entry of sections.items has no key; it is left out.');
      continue;
    }
    const key = String(entry.key).trim();
    if (byKey.has(key)) {
      warn('Sphene: section "%s" is defined twice; the first definition is used.', key);
      continue;
    }
    let path = routePath(isBlank(entry.path) ? key : entry.path);
    if (!path) {
      warn('Sphene: section "%s" has the site root as its path; it gets no list pages.', key);
    } else if (paths.has(path)) {
      warn('Sphene: sections "%s" and "%s" have the same path /%s; only "%s" gets list pages.', paths.get(path), key, path, paths.get(path));
      path = '';
    } else {
      paths.set(path, key);
    }
    const section = { key, label: entry.label, path, overrides: { post: plain(entry.post), list: plain(entry.list) } };
    for (const name of names(entry.categories)) {
      if (byCategory.has(name)) {
        warn('Sphene: category "%s" is listed in sections "%s" and "%s"; its posts go to "%s".', name, byCategory.get(name), key, byCategory.get(name));
      } else {
        byCategory.set(name, key);
      }
    }
    items.push(section);
    byKey.set(key, section);
  }
  let fallback = items[0] || null;
  const wanted = options && options.default;
  if (items.length && !isBlank(wanted)) {
    if (byKey.has(String(wanted).trim())) fallback = byKey.get(String(wanted).trim());
    else warn('Sphene: sections.default "%s" is not the key of a section; posts outside every section go to "%s".', wanted, fallback.key);
  }
  return { items, byKey, byCategory, fallback };
}

const silent = () => {};
let state = { options: undefined, sections: normalize(undefined, silent), members: new Map() };

// Rebuilds the tables from the theme config once per generation, before the
// generators run, and reports what is wrong with the option and with the
// `section` front-matter of the posts.
function load(hexo) {
  const options = hexo.theme.config.sections;
  const warn = hexo.log.warn.bind(hexo.log);
  state = { options, sections: normalize(options, warn), members: new Map() };
  const { byKey } = state.sections;
  if (!byKey.size) return;
  for (const post of toArray(hexo.locals.get('posts'))) {
    if (!isBlank(post.section) && !byKey.has(String(post.section).trim())) {
      warn('Sphene: %s has section "%s", which is not the key of a section; its categories decide instead.', post.source, post.section);
    }
  }
}

function sections(hexo) {
  const options = hexo.theme.config.sections;
  if (state.options !== options) state = { options, sections: normalize(options, silent), members: new Map() };
  return state.sections;
}

// A post's categories in the order its front-matter lists them. Hexo returns
// them in the order the site first saw each category, but links them to the
// post in front-matter order.
function orderedCategories(hexo, post) {
  const categories = toArray(post.categories);
  if (categories.length < 2) return categories;
  const links = hexo.model('PostCategory').find({ post_id: post._id }).map(link => link.category_id);
  const rank = category => {
    const i = links.indexOf(category._id);
    return i < 0 ? links.length : i;
  };
  return categories.slice().sort((a, b) => rank(a) - rank(b));
}

// The section a post belongs to: front-matter `section`, else the first of
// its categories that a section lists, else sections.default. Standalone
// pages and sites without sections get null. A translation, and the page of
// a post in another language, take the section of the default-site post.
function sectionOf(hexo, post) {
  const { items, byKey, byCategory, fallback } = sections(hexo);
  if (!items.length || !post || !post._id) return null;
  const article = i18n.articleOf(hexo, post);
  if (article && article.base !== post) post = article.base;
  if (state.members.has(post._id)) return state.members.get(post._id);
  let section = null;
  if (hexo.model('Post').findById(post._id)) {
    const own = isBlank(post.section) ? '' : String(post.section).trim();
    section = byKey.get(own) || null;
    if (!section) {
      const category = orderedCategories(hexo, post).find(c => byCategory.has(c.name));
      section = category ? byKey.get(byCategory.get(category.name)) : fallback;
    }
  }
  state.members.set(post._id, section);
  return section;
}

// The value of one theme option for one post, `path` written as in
// _config.yml (post.toc.enable, post_list.thumbnail). In order: the post's
// front-matter, the override in its section, the site and theme config, then
// `fallback`. A key present with an empty value counts as set, as it does in
// _config.sphene.yml.
function option(hexo, post, path, fallback) {
  const keys = path.split('.');
  const front = FRONT_MATTER[path];
  if (post && front && typeof post[front] === 'boolean') return post[front];
  const section = post ? sectionOf(hexo, post) : null;
  const scope = SCOPES[keys[0]];
  if (section && scope) {
    const own = getPath(section.overrides[scope], keys.slice(1));
    if (own !== undefined) return own;
  }
  const value = getPath(hexo.theme.config, keys);
  return value === undefined ? fallback : value;
}

// The list pages of every section for `posts`, at the section paths passed
// through `place` (the identity on the default site).
function listPages(hexo, posts, config, place) {
  const { items } = sections(hexo);
  if (!items.length) return [];
  const index = config.index_generator || {};
  const sorted = posts.sort(index.order_by || '-date');
  sorted.data.sort((a, b) => (b.sticky || 0) - (a.sticky || 0));
  const perPage = Number(pick(index.per_page, pick(config.per_page, 10)));
  return groupedLists(
    sorted,
    post => {
      const section = sectionOf(hexo, post);
      return section ? section.key : null;
    },
    items.map(section => ({ key: section.key, path: section.path && place(section.path), data: { section: section.key } })),
    {
      perPage: Number.isFinite(perPage) && perPage >= 0 ? perPage : 10,
      dir: isBlank(config.pagination_dir) ? 'page' : String(config.pagination_dir),
      layout: ['index', 'archive']
    }
  );
}

module.exports = { load, sections, sectionOf, option, listPages };
