'use strict';

// Pairing a translation with the post it translates: by a file name ending
// in a language's pair_suffix, or by front-matter `lang` and `translation`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { REPO } = require('../lib/paths');
const { stubHexo } = require('../lib/stub-hexo');

const i18n = require(REPO + '/scripts/lib/i18n');

const I18N = { i18n: { enable: true, languages: ['zh-CN', 'zh-TW', 'en'], default: 'zh-CN' } };

const post = (id, extra = {}) => Object.assign({ _id: id, slug: id, source: '_posts/' + id + '.md' }, extra);

function load(posts) {
  const hexo = stubHexo({ theme: I18N, posts });
  i18n.originals.posts = () => posts;
  i18n.originals.pages = () => [];
  i18n.load(hexo);
  const table = i18n.table(hexo);
  const versions = id => Object.fromEntries(Array.from(table.ofPost.get(id).versions, ([lang, p]) => [lang, p._id]));
  return { hexo, table, versions };
}

test('a file name ending in _en or _tw makes the post a translation of the post named without it', () => {
  const { table, versions, hexo } = load([post('notes'), post('notes_en'), post('notes_tw')]);
  assert.deepEqual(versions('notes'), { 'zh-CN': 'notes', en: 'notes_en', 'zh-TW': 'notes_tw' });
  assert.equal(table.translations.get('notes_en').lang, 'en');
  assert.equal(table.translations.get('notes_tw').lang, 'zh-TW');
  assert.equal(table.articles.size, 1);
  assert.deepEqual(hexo.warnings, []);
});

test('lang and translation pair a post by file name, with or without _posts/ and the extension', () => {
  const posts = [
    post('field'), post('field-english', { lang: 'en', translation: '_posts/field.md' }),
    post('garden'), post('garden-english', { lang: 'en', translation: 'garden.md' }),
    post('river'), post('river-english', { lang: 'en', translation: 'river' })
  ];
  const { versions } = load(posts);
  assert.deepEqual(versions('field'), { 'zh-CN': 'field', en: 'field-english' });
  assert.deepEqual(versions('garden'), { 'zh-CN': 'garden', en: 'garden-english' });
  assert.deepEqual(versions('river'), { 'zh-CN': 'river', en: 'river-english' });
});

test('translation may name the slug of the post', () => {
  const posts = [post('lake', { slug: 'a-lake' }), post('lake-english', { lang: 'en', translation: 'a-lake' })];
  const { versions } = load(posts);
  assert.deepEqual(versions('lake'), { 'zh-CN': 'lake', en: 'lake-english' });
});

test('a suffix does not pair a post whose lang names another language', () => {
  const { table } = load([post('notes'), post('notes_en', { lang: 'zh-TW' })]);
  assert.equal(table.translations.has('notes_en'), false);
  assert.equal(table.articles.size, 2);
});

test('a translation that names no post warns and stays a post of its own', () => {
  const { table, hexo } = load([post('orphan', { lang: 'en', translation: 'missing.md' })]);
  assert.equal(table.translations.size, 0);
  assert.match(hexo.warnings.join('\n'), /_posts\/orphan\.md has translation "missing\.md", which names no other post/);
});

test('a translation without the lang of another language warns and stays a post of its own', () => {
  const { table, hexo } = load([post('base'), post('nolang', { translation: 'base.md' })]);
  assert.equal(table.translations.size, 0);
  assert.match(hexo.warnings.join('\n'), /_posts\/nolang\.md has translation but its lang is not one of the other languages/);
});

test('a second translation into the same language warns and stays a post of its own', () => {
  const { versions, table, hexo } = load([post('notes'), post('notes_en'), post('zz-copy', { lang: 'en', translation: 'notes' })]);
  assert.deepEqual(versions('notes'), { 'zh-CN': 'notes', en: 'notes_en' });
  assert.equal(table.translations.has('zz-copy'), false);
  assert.match(hexo.warnings.join('\n'), /_posts\/zz-copy\.md is a second en version of _posts\/notes\.md/);
});

test('with i18n off nothing is paired', () => {
  const posts = [post('notes'), post('notes_en')];
  const hexo = stubHexo({ posts });
  i18n.originals.posts = () => posts;
  i18n.load(hexo);
  assert.equal(i18n.table(hexo), null);
  assert.equal(i18n.isTranslation(hexo, posts[1]), false);
});
