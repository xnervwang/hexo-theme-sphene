'use strict';

const fs = require('fs');
const path = require('path');
const { format } = require('util');
const yaml = require('js-yaml');
const { REPO, TEST } = require('./paths');
const { merge } = require('./merge');

// The theme's own _config.yml, the defaults a site's options merge over.
function themeDefaults() {
  return yaml.load(fs.readFileSync(path.join(REPO, '_config.yml'), 'utf8'));
}

// The parts of a Hexo instance the theme libraries read, for unit tests.
// `theme` is merged over the theme defaults. `links` maps a post id to its
// category ids in front-matter order, as Hexo's PostCategory model keeps them.
function stubHexo({ theme = {}, posts = [], links = {}, language = 'zh-CN', languageFiles = ['zh-CN', 'zh-TW', 'en'] } = {}) {
  const warnings = [];
  const byId = new Map(posts.map(post => [post._id, post]));
  return {
    warnings,
    base_dir: TEST,
    config: { language },
    theme: { config: merge(themeDefaults(), theme), i18n: { list: () => languageFiles } },
    log: { warn: (...args) => warnings.push(format(...args)) },
    locals: { get: name => (name === 'posts' ? posts : []) },
    model(name) {
      if (name === 'Post') return { findById: id => byId.get(id) || null };
      if (name === 'PostCategory') return { find: ({ post_id }) => (links[post_id] || []).map(id => ({ category_id: id })) };
      throw new Error('The stub has no model ' + name);
    }
  };
}

module.exports = { stubHexo, themeDefaults };
