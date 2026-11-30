/* global hexo */
'use strict';

const custom = require('../lib/custom');

// hexo-renderer-stylus runs this filter for every stylesheet it renders.
// sphene.styl imports the variable last when it is defined, so a site style
// file can override any rule of the theme.
hexo.extend.filter.register('stylus:renderer', style => {
  if (custom.state.style) style.define('$sphene-custom-style', custom.state.style);
});
