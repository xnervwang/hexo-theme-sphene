/* global hexo */
'use strict';

const { applyReplacedPaths, isBlank } = require('../lib/config');

// Runs before every generation, after Hexo has merged _config.sphene.yml into
// hexo.theme.config. hexo-generator-index reads index_generator.per_page only
// when it runs, which is later, so the theme setting takes effect.
hexo.extend.filter.register('before_generate', () => {
  const theme = hexo.theme.config;
  applyReplacedPaths(theme, hexo.config.theme_config);

  const perPage = theme.index && theme.index.per_page;
  if (!isBlank(perPage)) {
    hexo.config.index_generator = Object.assign({}, hexo.config.index_generator, { per_page: Number(perPage) });
  }
});
