'use strict';

// How the site's _config.sphene.yml and theme_config combine with the theme's
// _config.yml. Hexo merges them key by key and appends to arrays; the theme
// then takes the options in REPLACED_PATHS from the site whole. This runs a
// real Hexo instance on a site in a temporary directory, without plugins.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Hexo = require('hexo');
const yaml = require('js-yaml');
const { REPO } = require('../lib/paths');
const { copyTheme } = require('../lib/theme-copy');

const { REPLACED_PATHS } = require(REPO + '/scripts/lib/config');

const SPHENE = {
  menu: { home: '/', projects: { url: 'https://example.org/', label: 'Projects' } },
  fonts: { families: ['Inter:wght@400'] },
  footer: { social: { Example: 'https://example.org/' } },
  tags_page: { exclude: ['Draft'] },
  sections: { items: [{ key: 'notes', categories: ['Notes'] }] },
  thumbnail: { lookup: ['first_image'], front_matter_keys: ['cover'] },
  i18n: { languages: ['zh-CN', 'en'], match: { en: ['en'] } },
  post: { toc: { max_depth: 4, min_headings: 3 } },
  style: { accent: '#123456' }
};

const THEME_CONFIG = { post: { toc: { max_depth: 5 } }, fonts: { web: false } };

let dir;
let theme;

test.before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sphene-merge-'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ private: true, hexo: { version: require('hexo/package.json').version } }));
  fs.writeFileSync(path.join(dir, '_config.yml'), yaml.dump({ title: 'Merge test', theme: 'sphene', theme_config: THEME_CONFIG }));
  fs.writeFileSync(path.join(dir, '_config.sphene.yml'), yaml.dump(SPHENE));
  fs.mkdirSync(path.join(dir, 'source'));
  copyTheme(path.join(dir, 'themes', 'sphene'));
  const hexo = new Hexo(dir, { silent: true });
  await hexo.init();
  await hexo.load();
  theme = hexo.theme.config;
  await hexo.exit();
});

test.after(() => {
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

test('options in REPLACED_PATHS are taken from the site whole', () => {
  assert.deepEqual(theme.menu, SPHENE.menu);
  assert.deepEqual(theme.fonts.families, SPHENE.fonts.families);
  assert.deepEqual(theme.footer.social, SPHENE.footer.social);
  assert.deepEqual(theme.tags_page.exclude, SPHENE.tags_page.exclude);
  assert.deepEqual(theme.sections.items, SPHENE.sections.items);
  assert.deepEqual(theme.thumbnail.lookup, SPHENE.thumbnail.lookup);
  assert.deepEqual(theme.thumbnail.front_matter_keys, SPHENE.thumbnail.front_matter_keys);
  assert.deepEqual(theme.i18n.languages, SPHENE.i18n.languages);
  assert.deepEqual(theme.i18n.match, SPHENE.i18n.match);
});

test('the replaced options are exactly the ones this test sets', () => {
  const set = REPLACED_PATHS.map(p => p.join('.')).sort();
  assert.deepEqual(set, ['fonts.families', 'footer.social', 'i18n.languages', 'i18n.match', 'menu', 'sections.items', 'tags_page.exclude', 'thumbnail.front_matter_keys', 'thumbnail.lookup']);
});

test('other options merge key by key and keep the theme defaults beside them', () => {
  assert.equal(theme.post.toc.min_headings, 3);
  assert.equal(theme.post.toc.enable, true);
  assert.equal(theme.post.toc.position, 'float');
  assert.equal(theme.style.accent, '#123456');
  assert.equal(theme.style.texture, 'dots');
  assert.equal(theme.thumbnail.position, 'left');
  assert.equal(theme.i18n.default, null);
  assert.deepEqual(theme.i18n.prefix, { 'zh-TW': 'zh-tw', en: 'en' });
});

test('theme_config in the site _config.yml wins over _config.sphene.yml', () => {
  assert.equal(theme.post.toc.max_depth, 5);
  assert.equal(theme.fonts.web, false);
});
