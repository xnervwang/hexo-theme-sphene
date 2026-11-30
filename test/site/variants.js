'use strict';

// Each variant builds the test site once with these theme options merged
// over theme.yml (objects key by key, arrays and scalars replaced) and, for
// `site`, these site options merged over _config.yml. `renderer: 'marked'`
// renders Markdown with hexo-renderer-marked instead of
// hexo-renderer-markdown-it. Every variant except default is built under
// /v/<name>/, so the browser tests can serve all of them from one server and
// the link checks cover a site below the root.
//
// `warnings` lists patterns that the build of the variant must log; any
// other warning fails the build tests.

const INVALID_WARNINGS = [
  /post\.meta\.layout is "sideways", not one of inline, column; inline is used/,
  /post\.toc\.position is "top", not one of float, right, left; float is used/,
  /post\.toc\.fold is "sometimes", not one of auto, open, closed; auto is used/,
  /style\.texture is "stripes", not one of dots, none; dots is used/,
  /tags_page\.style is "bubbles", not one of graph, sphere, wordcloud, index; graph is used/,
  /thumbnail\.position is "center", not one of left, right, card; left is used/,
  /thumbnail\.lookup has "gallery", not one of front_matter, first_image; it is skipped/,
  /analytics\.google is a Universal Analytics ID/,
  /category "旅行" is listed in sections "tech" and "life"; its posts go to "tech"/,
  /menu\.travel names section "travel", which is not the key of a section; the entry is left out/
];

module.exports = {
  default: {},
  marked: { renderer: 'marked' },
  'toc-right': { theme: { post: { toc: { position: 'right' } } } },
  'toc-left-column': { theme: { post: { toc: { position: 'left' }, meta: { layout: 'column' } } } },
  'meta-column': { theme: { post: { meta: { layout: 'column' } } } },
  'fold-open': { theme: { post: { toc: { fold: 'open' } } } },
  'fold-closed': { theme: { post: { toc: { fold: 'closed' } } } },
  'tags-sphere': { theme: { tags_page: { style: 'sphere' } } },
  'tags-wordcloud': { theme: { tags_page: { style: 'wordcloud' } } },
  'tags-index': { theme: { tags_page: { style: 'index' } } },
  'thumb-right': { theme: { thumbnail: { position: 'right' } } },
  'thumb-card': { theme: { thumbnail: { position: 'card', ratio: '16/9' } } },
  'no-i18n': { theme: { i18n: { enable: false } } },
  'no-search': { theme: { search: { enable: false } } },
  services: {
    theme: {
      verification: {
        google: 'test-verification-token',
        bing: 'test-bing-token',
        baidu: 'test-baidu-token'
      },
      analytics: {
        google: 'G-TEST000000',
        baidu: '0123456789abcdef0123456789abcdef',
        umami: { src: 'https://analytics.example.com/script.js', website_id: 'test-website-id' },
        plausible: { src: 'https://plausible.example.com/js/script.js', domain: 'example.com' }
      }
    }
  },
  invalid: {
    theme: {
      post: { meta: { layout: 'sideways' }, toc: { position: 'top', fold: 'sometimes' } },
      style: { texture: 'stripes' },
      tags_page: { style: 'bubbles' },
      thumbnail: { position: 'center', lookup: ['front_matter', 'gallery'] },
      analytics: { google: 'UA-000000-1' },
      menu: { home: '/', travel: { section: 'travel' }, about: '/about/' },
      sections: {
        default: 'tech',
        items: [
          { key: 'tech', label: { 'zh-CN': '技术', en: 'Tech' }, categories: ['编程', '数据库', '旅行'] },
          { key: 'life', label: { 'zh-CN': '生活', en: 'Life' }, path: '/life/', categories: ['旅行', '摄影'] }
        ]
      }
    },
    warnings: INVALID_WARNINGS
  }
};
