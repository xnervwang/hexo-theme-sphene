'use strict';

const fs = require('fs');
const path = require('path');
const { isBlank } = require('./config');

// Site files named by the `custom` option, resolved once per generation.
const state = { head: '', body_end: '', style: '' };

function resolve(baseDir, file) {
  return path.isAbsolute(file) ? file : path.join(baseDir, file);
}

function load(hexo) {
  const custom = hexo.theme.config.custom || {};
  state.head = '';
  state.body_end = '';
  state.style = '';
  for (const key of ['head', 'body_end']) {
    if (isBlank(custom[key])) continue;
    const file = resolve(hexo.base_dir, String(custom[key]));
    try {
      state[key] = fs.readFileSync(file, 'utf8');
    } catch (err) {
      hexo.log.warn('Sphene: custom.%s file %s cannot be read: %s', key, file, err.code || err.message);
    }
  }
  if (!isBlank(custom.style)) {
    const file = resolve(hexo.base_dir, String(custom.style));
    if (fs.existsSync(file)) state.style = file;
    else hexo.log.warn('Sphene: custom.style file %s does not exist', file);
  }
}

module.exports = { state, load };
