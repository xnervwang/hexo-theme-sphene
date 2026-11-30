/* global hexo */
'use strict';

const { applyReplacedPaths, isBlank, BAIDU_ID, GA4_ID } = require('../lib/config');
const custom = require('../lib/custom');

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

  const analytics = theme.analytics || {};
  const google = String(isBlank(analytics.google) ? '' : analytics.google).trim();
  if (/^UA-/i.test(google)) {
    hexo.log.warn('Sphene: analytics.google is a Universal Analytics ID, which Google no longer processes; it is ignored. Use a GA4 measurement ID (G-...).');
  } else if (google && !GA4_ID.test(google)) {
    hexo.log.warn('Sphene: analytics.google is not a GA4 measurement ID (G-...); it is ignored.');
  }
  if (!isBlank(analytics.baidu) && !BAIDU_ID.test(String(analytics.baidu).trim())) {
    hexo.log.warn('Sphene: analytics.baidu is not a 32-character Baidu Tongji site ID; it is ignored.');
  }

  const giscus = (theme.comments && theme.comments.giscus) || {};
  if (giscus.enable && ['repo', 'repo_id', 'category_id'].some(key => isBlank(giscus[key]))) {
    hexo.log.warn('Sphene: comments.giscus needs repo, repo_id and category_id; comments are left out.');
  }

  custom.load(hexo);
});
