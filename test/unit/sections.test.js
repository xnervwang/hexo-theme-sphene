'use strict';

// Which section a post belongs to: its front-matter `section`, else the first
// of its categories, in front-matter order, that a section lists, else
// sections.default. Mistakes in the option are reported while the site builds.

const test = require('node:test');
const assert = require('node:assert/strict');
const { REPO } = require('../lib/paths');
const { stubHexo } = require('../lib/stub-hexo');

const sections = require(REPO + '/scripts/lib/sections');

const ITEMS = [
  { key: 'tech', categories: ['Code', 'Databases'] },
  { key: 'life', categories: ['Travel', 'Photos'] },
  { key: 'essays', categories: ['Essays'] }
];

const CODE = { _id: 'c-code', name: 'Code' };
const TRAVEL = { _id: 'c-travel', name: 'Travel' };
const OTHER = { _id: 'c-other', name: 'Other' };

// Hexo hands out a post's categories in the order the site first saw each
// one; PostCategory keeps the order of the post's front-matter.
function build(posts, links, options = {}) {
  const hexo = stubHexo({ theme: { sections: Object.assign({ items: ITEMS }, options) }, posts, links });
  sections.load(hexo);
  return { hexo, sectionKey: post => (sections.sectionOf(hexo, post) || {}).key || null };
}

test('front-matter section wins over the categories', () => {
  const post = { _id: 'p', section: 'essays', categories: [CODE] };
  const { sectionKey, hexo } = build([post], { p: [CODE._id] });
  assert.equal(sectionKey(post), 'essays');
  assert.deepEqual(hexo.warnings, []);
});

test('the first category in front-matter order that a section lists decides', () => {
  const post = { _id: 'p', categories: [CODE, TRAVEL] };
  const { sectionKey } = build([post], { p: [TRAVEL._id, CODE._id] });
  assert.equal(sectionKey(post), 'life');
});

test('categories no section lists are passed over', () => {
  const post = { _id: 'p', categories: [OTHER, CODE] };
  const { sectionKey } = build([post], { p: [OTHER._id, CODE._id] });
  assert.equal(sectionKey(post), 'tech');
});

test('a post in no listed category goes to sections.default', () => {
  const post = { _id: 'p', categories: [OTHER] };
  const { sectionKey } = build([post], { p: [OTHER._id] }, { default: 'essays' });
  assert.equal(sectionKey(post), 'essays');
});

test('without sections.default such a post goes to the first section', () => {
  const post = { _id: 'p', categories: [] };
  const { sectionKey } = build([post], {});
  assert.equal(sectionKey(post), 'tech');
});

test('a category listed by two sections warns and belongs to the first', () => {
  const items = [{ key: 'tech', categories: ['Code', 'Travel'] }, { key: 'life', categories: ['Travel'] }];
  const post = { _id: 'p', categories: [TRAVEL] };
  const { sectionKey, hexo } = build([post], { p: [TRAVEL._id] }, { items });
  assert.equal(sectionKey(post), 'tech');
  assert.equal(hexo.warnings.length, 1);
  assert.match(hexo.warnings[0], /category "Travel" is listed in sections "tech" and "life"; its posts go to "tech"/);
});

test('a front-matter section that names no section warns and the categories decide', () => {
  const post = { _id: 'p', source: '_posts/p.md', section: 'nowhere', categories: [TRAVEL] };
  const { sectionKey, hexo } = build([post], { p: [TRAVEL._id] });
  assert.equal(sectionKey(post), 'life');
  assert.match(hexo.warnings.join('\n'), /_posts\/p\.md has section "nowhere", which is not the key of a section/);
});

test('a sections.default that names no section warns and uses the first section', () => {
  const post = { _id: 'p', categories: [] };
  const { sectionKey, hexo } = build([post], {}, { default: 'nowhere' });
  assert.equal(sectionKey(post), 'tech');
  assert.match(hexo.warnings.join('\n'), /sections\.default "nowhere" is not the key of a section; posts outside every section go to "tech"/);
});

test('a site without sections gives every post no section', () => {
  const post = { _id: 'p', categories: [CODE] };
  const hexo = stubHexo({ posts: [post], links: { p: [CODE._id] } });
  sections.load(hexo);
  assert.equal(sections.sectionOf(hexo, post), null);
});
