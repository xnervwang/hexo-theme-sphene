/* global hexo */
'use strict';

const tagsPage = require('../lib/tags');

// Everything layout/_partials/tags.njk needs for the page of all tags. The
// JSON is escaped so that no "<" inside a name or title can end the
// <script> element it is written into.
hexo.extend.helper.register('sphene_tags_page', function() {
  const options = tagsPage.settings(this.theme);
  const tags = this.sphene_tags().filter(tag => !options.exclude.has(tag.name));
  const data = tagsPage.pageData(this, tags);
  return {
    style: options.style,
    height: options.height,
    library: options.library,
    tags,
    urls: data.tags.map(tag => tag.url),
    groups: options.style === 'index' ? tagsPage.indexGroups(data) : [],
    json: JSON.stringify(data).replace(/</g, '\\u003c')
  };
});
