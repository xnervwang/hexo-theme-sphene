'use strict';

// sphene_option reads one option for one post: the post's front-matter, then
// its section's override, then the site's theme options, then the theme
// default. The helper is a thin wrapper over sections.option.

const test = require('node:test');
const assert = require('node:assert/strict');
const { REPO } = require('../lib/paths');
const { stubHexo } = require('../lib/stub-hexo');

const sections = require(REPO + '/scripts/lib/sections');

const SITE = {
  post: { toc: { max_depth: 4 }, copyright: { enable: true, license: 'Site licence' } },
  sections: {
    default: 'tech',
    items: [
      { key: 'tech', categories: ['Code'], post: { toc: { max_depth: 5 } } },
      { key: 'life', categories: ['Travel'], post: { toc: { enable: false }, copyright: { license: null } }, list: { thumbnail: true } }
    ]
  }
};

function setup() {
  const posts = [
    { _id: 'code', categories: [{ _id: 'c1', name: 'Code' }] },
    { _id: 'travel', categories: [{ _id: 'c2', name: 'Travel' }] },
    { _id: 'travel-toc', categories: [{ _id: 'c2', name: 'Travel' }], toc: true },
    { _id: 'travel-yes', categories: [{ _id: 'c2', name: 'Travel' }], toc: 'yes' },
    { _id: 'code-no-copyright', categories: [{ _id: 'c1', name: 'Code' }], copyright: false }
  ];
  const links = { code: ['c1'], travel: ['c2'], 'travel-toc': ['c2'], 'travel-yes': ['c2'], 'code-no-copyright': ['c1'] };
  const hexo = stubHexo({ theme: SITE, posts, links });
  const post = id => posts.find(p => p._id === id);
  return { hexo, option: (id, path, fallback) => sections.option(hexo, post(id), path, fallback) };
}

test('a boolean in the front-matter wins over the section and the site', () => {
  const { option } = setup();
  assert.equal(option('travel-toc', 'post.toc.enable'), true);
  assert.equal(option('code-no-copyright', 'post.copyright.enable'), false);
});

test('a front-matter value that is not a boolean leaves the option to the section', () => {
  const { option } = setup();
  assert.equal(option('travel-yes', 'post.toc.enable'), false);
});

test('the section override wins over the site options', () => {
  const { option } = setup();
  assert.equal(option('travel', 'post.toc.enable'), false);
  assert.equal(option('code', 'post.toc.max_depth'), 5);
  assert.equal(option('travel', 'post_list.thumbnail'), true);
});

test('a key the section sets to an empty value turns the option off for that section', () => {
  const { option } = setup();
  assert.equal(option('travel', 'post.copyright.license'), null);
  assert.equal(option('code', 'post.copyright.license'), 'Site licence');
});

test('the site options win over the theme default', () => {
  const { option } = setup();
  assert.equal(option('travel', 'post.toc.max_depth'), 4);
  assert.equal(option('code', 'post.copyright.enable'), true);
});

test('the theme default applies when neither the post, its section nor the site set the option', () => {
  const { option } = setup();
  assert.equal(option('code', 'post.toc.enable'), true);
  assert.equal(option('code', 'post.toc.min_headings'), 2);
  assert.equal(option('code', 'post_list.thumbnail'), false);
});

test('the fallback is used only for an option the theme does not define', () => {
  const { option } = setup();
  assert.equal(option('code', 'post.not_an_option', 'fallback'), 'fallback');
  assert.equal(option('code', 'post.toc.min_headings', 'fallback'), 2);
});

test('without a post the site options and the theme default apply', () => {
  const { hexo } = setup();
  assert.equal(sections.option(hexo, null, 'post.toc.max_depth'), 4);
  assert.equal(sections.option(hexo, null, 'post.toc.enable'), true);
});
