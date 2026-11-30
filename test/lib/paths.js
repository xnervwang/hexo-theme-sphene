'use strict';

const path = require('path');

const TEST = path.resolve(__dirname, '..');
const REPO = path.resolve(TEST, '..');

module.exports = {
  // The Hexo base directory: package.json and node_modules of the test site.
  TEST,
  // The theme repository, copied into themes/sphene before each build.
  REPO,
  SITE: path.join(TEST, 'site'),
  THEME_COPY: path.join(TEST, 'themes', 'sphene'),
  OUT: path.join(TEST, 'out'),
  // Generated site configuration, one file per variant.
  CONFIGS: path.join(TEST, 'out', '.config'),
  out: variant => path.join(TEST, 'out', variant),
  result: variant => path.join(TEST, 'out', variant + '.build.json'),
  log: variant => path.join(TEST, 'out', variant + '.build.log'),
  // Address prefix of a variant on the test server and in its own links.
  root: variant => (variant === 'default' ? '/' : '/v/' + variant + '/')
};
