/* global hexo */
'use strict';

// hexo-generator-index reads index_generator.per_page when it runs, which is
// after before_generate, so the theme setting takes effect for every build.
hexo.extend.filter.register('before_generate', () => {
  const perPage = hexo.theme.config.per_page;
  if (perPage === undefined || perPage === null || perPage === '') return;
  hexo.config.index_generator = Object.assign({}, hexo.config.index_generator, { per_page: Number(perPage) });
});
