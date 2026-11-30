/* global hexo */
'use strict';

const i18n = require('../lib/i18n');
const { rewrite } = require('../lib/rewrite');

const { locals } = hexo;
for (const key of Object.keys(i18n.originals)) {
  const getter = locals.getters[key];
  if (getter) i18n.originals[key] = getter;
}

// Translations are posts in the database but not on the default site: its
// lists, feed, search index, sitemap and tag and category counts see only
// the posts they translate. Tags and categories keep the Hexo documents
// underneath and get a count of the posts that remain.
function recounted(query, model) {
  const views = [];
  query.forEach(item => {
    const posts = item.posts;
    if (!posts.length) return;
    const view = Object.create(item);
    Object.defineProperties(view, {
      posts: { value: posts, enumerable: true },
      length: { value: posts.length, enumerable: true }
    });
    views.push(view);
  });
  return new (hexo.model(model).Query)(views);
}

locals.set('posts', () => {
  const posts = i18n.originals.posts();
  return i18n.settings(hexo).enabled ? posts.filter(post => !i18n.isTranslation(hexo, post)) : posts;
});
locals.set('tags', () => {
  const tags = i18n.originals.tags();
  return i18n.settings(hexo).enabled ? recounted(tags, 'Tag') : tags;
});
locals.set('categories', () => {
  const categories = i18n.originals.categories();
  return i18n.settings(hexo).enabled ? recounted(categories, 'Category') : categories;
});

// A translation lives at the address of the post it translates under the
// prefix of its language, so its asset folder moves there too. The object
// passed on makes Hexo's own permalink filter return that address.
hexo.extend.filter.register('post_permalink', post => {
  const s = i18n.settings(hexo);
  if (!s.enabled || !post || !post._id) return;
  const t = i18n.table(hexo);
  const entry = t && t.translations.get(post._id);
  if (!entry) return;
  const base = String(entry.article.base.path || '').replace(/^\/+/, '');
  return Object.assign(Object.create(post), { __permalink: i18n.localPath(s, base, entry.lang) });
}, 9);

// Runs before Hexo's own i18n filter, which binds __() to page.lang: the
// address decides the interface language, front-matter lang only the
// language of the text.
hexo.extend.filter.register('template_locals', localsData => {
  const s = i18n.settings(hexo);
  if (!s.enabled) return;
  const { page } = localsData;
  const { lang, base } = i18n.split(s, localsData.path);
  if (!page.sphene_view) {
    const own = page.lang || page.language;
    const t = i18n.table(hexo);
    if (page.__post) {
      const article = i18n.articleOf(hexo, page);
      page.sphene_content_lang = article ? article.lang : lang;
      page.sphene_kinds = article ? Object.fromEntries(s.languages.map(l => [l, i18n.kindOf(hexo, article, l)])) : null;
    } else if (page.__page) {
      const entry = t.pages.get(i18n.stripIndex(base));
      page.sphene_content_lang = i18n.normalizeLang(s, own) || lang;
      page.sphene_kinds = entry ? Object.fromEntries(s.languages.map(l => [l, i18n.kindOf(hexo, entry, l)])) : null;
    }
    if (page.sphene_kinds) page.sphene_kind = page.sphene_kinds[lang];
    page.lang = lang;
  }
  const site = s.others.includes(lang) ? i18n.state.sites.get(lang) : null;
  if (site) localsData.site = site;
}, 9);

// Pages outside the default site keep every link on the site in their own
// language, and pages in a language with a conversion get their text
// converted. Links carrying hreflang are the language switch and stay.
hexo.extend.filter.register('after_render:html', (html, localsData) => {
  const s = i18n.settings(hexo);
  if (!s.enabled || !localsData || !localsData.page) return;
  const { page } = localsData;
  const lang = page.lang;
  if (!s.others.includes(lang)) return;
  const convert = i18n.converter(hexo, lang);
  const mathjax = (localsData.theme && localsData.theme.mathjax) || {};
  return rewrite(html, {
    convert,
    tag: s.tag.get(lang),
    math: Boolean(convert && mathjax.enable && (page.mathjax || (mathjax.every_page && (page.__post || page.__page)))),
    skipHead: page.sphene_kind === 'native' && page.sphene_content_lang === lang,
    href: value => localHref(s, value, lang)
  });
});

function localHref(s, value, lang) {
  const config = hexo.config;
  const root = config.root || '/';
  const site = String(config.url || '').replace(/\/+$/, '') + root;
  let head = '';
  let rest = value;
  if (site.length > root.length && rest.startsWith(site)) {
    head = site.slice(0, -root.length);
    rest = rest.slice(head.length);
  } else if (!rest.startsWith(root) || rest.startsWith('//')) {
    return value;
  }
  const cut = rest.search(/[?#]/);
  const tail = cut < 0 ? '' : rest.slice(cut);
  const path = (cut < 0 ? rest : rest.slice(0, cut)).slice(root.length);
  const { base } = i18n.split(s, path);
  const target = i18n.localPath(s, base, lang);
  let decoded = target;
  try {
    decoded = decodeURI(target.replace(/&amp;/g, '&'));
  } catch {
    // A malformed escape is looked up as written.
  }
  if (!i18n.routeExists(hexo, decoded)) return value;
  return head + root + target + tail;
}
