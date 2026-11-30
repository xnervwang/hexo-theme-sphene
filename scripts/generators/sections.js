/* global hexo */
'use strict';

const sections = require('../lib/sections');

// One paginated list per section at its path, drawn with the home page
// template; page.section holds the section key. The posts per page and their
// order are those of the home page.
hexo.extend.generator.register('sphene_sections', function(locals) {
  return sections.listPages(hexo, locals.posts, this.config, path => path);
});
