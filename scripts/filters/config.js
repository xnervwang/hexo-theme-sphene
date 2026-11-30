/* global hexo */
'use strict';

const { applyReplacedPaths, getPath, isBlank, BAIDU_ID, GA4_ID } = require('../lib/config');
const custom = require('../lib/custom');
const tagsPage = require('../lib/tags');
const sections = require('../lib/sections');
const i18n = require('../lib/i18n');

// Options with a fixed set of values; any other value falls back to the first.
const CHOICES = [
  [['post', 'meta', 'layout'], ['inline', 'column']],
  [['post', 'toc', 'position'], ['float', 'right', 'left']],
  [['post', 'toc', 'fold'], ['auto', 'open', 'closed']],
  [['style', 'texture'], ['dots', 'none']],
  [['tags_page', 'style'], tagsPage.STYLES],
  [['thumbnail', 'position'], ['left', 'right', 'card']]
];

const THUMBNAIL_SOURCES = ['front_matter', 'first_image'];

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

  for (const [path, values] of CHOICES) {
    const value = getPath(theme, path);
    if (!isBlank(value) && value !== false && !values.includes(value)) {
      hexo.log.warn('Sphene: %s is "%s", not one of %s; %s is used.', path.join('.'), value, values.join(', '), values[0]);
    }
  }

  const lookup = getPath(theme, ['thumbnail', 'lookup']);
  for (const source of Array.isArray(lookup) ? lookup : isBlank(lookup) ? [] : [lookup]) {
    if (!THUMBNAIL_SOURCES.includes(source)) {
      hexo.log.warn('Sphene: thumbnail.lookup has "%s", not one of %s; it is skipped.', source, THUMBNAIL_SOURCES.join(', '));
    }
  }

  i18n.load(hexo);
  sections.load(hexo);
  const { byKey } = sections.sections(hexo);
  const menu = theme.menu || {};
  for (const key of Object.keys(menu)) {
    const entry = menu[key];
    if (entry && typeof entry === 'object' && !isBlank(entry.section) && !byKey.has(String(entry.section).trim())) {
      hexo.log.warn('Sphene: menu.%s names section "%s", which is not the key of a section; the entry is left out.', key, entry.section);
    }
  }

  custom.load(hexo);
});
