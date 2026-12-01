/* global hexo */
'use strict';

const tagsPage = require('../lib/tags');

// Everything layout/_partials/tags.njk needs for the page of all tags. The
// JSON is escaped so that no "<" inside a name or title can end the
// <script> element it is written into. Its names and titles are converted
// here for pages whose HTML text is converted after rendering; the HTML
// entries get the attributes that mark a post's own text.
hexo.extend.helper.register('sphene_tags_page', function() {
  const options = tagsPage.settings(this.theme);
  const tags = this.sphene_tags().filter(tag => !options.exclude.has(tag.name));
  const sources = new Map();
  const data = tagsPage.pageData(this, tags, (post, entry) => {
    sources.set(entry, post);
    Object.defineProperty(entry, 'attrs', { value: this.sphene_content_attrs(post) });
  });
  const shown = {
    tags: data.tags.map(tag => Object.assign({}, tag, { name: this.sphene_convert(this.sphene_tag_label(tag.name)) })),
    posts: data.posts.map(entry => Object.assign({}, entry, { title: this.sphene_convert(entry.title, sources.get(entry)) })),
    links: data.links
  };
  return {
    style: options.style,
    height: options.height,
    library: options.library,
    tags,
    urls: data.tags.map(tag => tag.url),
    groups: options.style === 'index' ? tagsPage.indexGroups(data) : [],
    json: JSON.stringify(shown).replace(/</g, '\\u003c')
  };
});
