/* global hexo */
'use strict';

const { isBlank, pick } = require('../lib/config');
const { groupedLists } = require('../lib/lists');
const sections = require('../lib/sections');

// One paginated list per section at its path, drawn with the home page
// template; page.section holds the section key. The posts per page and their
// order are those of the home page.
hexo.extend.generator.register('sphene_sections', function(locals) {
  const { items } = sections.sections(hexo);
  if (!items.length) return [];
  const { config } = this;
  const index = config.index_generator || {};
  const posts = locals.posts.sort(index.order_by || '-date');
  posts.data.sort((a, b) => (b.sticky || 0) - (a.sticky || 0));
  const perPage = Number(pick(index.per_page, pick(config.per_page, 10)));
  return groupedLists(
    posts,
    post => {
      const section = sections.sectionOf(hexo, post);
      return section ? section.key : null;
    },
    items.map(section => ({ key: section.key, path: section.path, data: { section: section.key } })),
    {
      perPage: Number.isFinite(perPage) && perPage >= 0 ? perPage : 10,
      dir: isBlank(config.pagination_dir) ? 'page' : String(config.pagination_dir),
      layout: ['index', 'archive']
    }
  );
});
