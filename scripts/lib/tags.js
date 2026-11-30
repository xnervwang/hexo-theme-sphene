'use strict';

const { isBlank, positiveNumber } = require('./config');

const STYLES = ['graph', 'sphere', 'wordcloud', 'index'];

// Option holding the script URL each style draws with; index needs none.
const LIBRARY_OPTION = { graph: 'd3', wordcloud: 'wordcloud2' };

function toArray(list) {
  if (!list) return [];
  if (Array.isArray(list)) return list;
  if (typeof list.toArray === 'function') return list.toArray();
  return typeof list[Symbol.iterator] === 'function' ? Array.from(list) : [];
}

function settings(theme) {
  const page = (theme && theme.tags_page) || {};
  const style = STYLES.includes(page.style) ? page.style : 'graph';
  let exclude = page.exclude;
  if (isBlank(exclude) || exclude === false) exclude = [];
  else if (!Array.isArray(exclude)) exclude = [exclude];
  const option = LIBRARY_OPTION[style];
  return {
    style,
    exclude: new Set(exclude.filter(name => !isBlank(name)).map(String)),
    height: Math.round(positiveNumber(page.height, 640)),
    library: option && !isBlank(page[option]) ? String(page[option]).trim() : ''
  };
}

// Everything the page script needs, computed once per build: the tags in
// page order, the posts they reference, and how often two shown tags appear
// on the same post. Post titles are newest first, like the tag pages.
// `onPost(post, entry)` sees each post with the entry made for it.
function pageData(ctx, tags, onPost) {
  const position = new Map(tags.map((tag, i) => [tag._id, i]));
  const posts = [];
  const postIndex = new Map();
  const postTags = [];
  const entries = tags.map(tag => {
    const own = toArray(tag.posts && typeof tag.posts.sort === 'function' ? tag.posts.sort('-date') : tag.posts);
    const refs = own.map(post => {
      if (!postIndex.has(post._id)) {
        postIndex.set(post._id, posts.length);
        const entry = { title: String(post.title || post.slug || ''), url: ctx.url_for(post.path) };
        if (onPost) onPost(post, entry);
        posts.push(entry);
        postTags.push(toArray(post.tags).map(t => position.get(t._id)).filter(i => i !== undefined).sort((a, b) => a - b));
      }
      return postIndex.get(post._id);
    });
    return { name: tag.name, url: ctx.url_for(tag.path), count: own.length, label: ctx._p('list.count', own.length), posts: refs };
  });
  const pairs = new Map();
  for (const shown of postTags) {
    for (let i = 0; i < shown.length; i++) {
      for (let j = i + 1; j < shown.length; j++) {
        const key = shown[i] + ',' + shown[j];
        pairs.set(key, (pairs.get(key) || 0) + 1);
      }
    }
  }
  const links = Array.from(pairs, ([key, weight]) => key.split(',').map(Number).concat(weight));
  return { tags: entries, posts, links };
}

// A Han name takes the initial of the last of these characters that does not
// sort after it in the pinyin collation. Each one is among the first common
// characters of its initial there (checked with ICU 75); I, U and V begin no
// syllable. A character with several readings follows the one ICU sorts it by.
const PINYIN_INITIALS = 'ABCDEFGHJKLMNOPQRSTWXYZ';
const PINYIN_FIRSTS = Array.from('阿八嚓咑妸发旮哈讥咔垃妈拏噢妑七呥仨他屲夕丫帀');
const pinyin = new Intl.Collator('zh-u-co-pinyin', { numeric: true, sensitivity: 'base' });
const HAN = /^\p{Script=Han}/u;
const CJK_START = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function indexKey(name) {
  const first = Array.from(String(name).normalize('NFKD').replace(/\p{M}/gu, ''))[0] || '';
  if (/^[A-Za-z]$/.test(first)) return first.toUpperCase();
  if (HAN.test(first)) {
    for (let i = PINYIN_FIRSTS.length - 1; i > 0; i--) {
      if (pinyin.compare(first, PINYIN_FIRSTS[i]) >= 0) return PINYIN_INITIALS[i];
    }
    return PINYIN_INITIALS[0];
  }
  return '#';
}

// Book-index groups: "#" for names starting with a digit or symbol, then
// A to Z by Latin letter or pinyin initial; within a group Latin names come
// first, then CJK names in pinyin order.
function indexGroups(data) {
  const groups = new Map();
  data.tags.forEach((tag, i) => {
    const key = indexKey(tag.name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({
      index: i,
      name: tag.name,
      count: tag.count,
      posts: tag.posts.map(p => data.posts[p])
    });
  });
  const script = name => (CJK_START.test(name) ? 1 : 0);
  return Array.from(groups.keys())
    .sort((a, b) => (a === '#' ? -1 : b === '#' ? 1 : a.localeCompare(b)))
    .map(key => ({
      key,
      entries: groups.get(key).sort((a, b) => script(a.name) - script(b.name) || pinyin.compare(a.name, b.name))
    }));
}

module.exports = { STYLES, settings, toArray, pageData, indexKey, indexGroups };
