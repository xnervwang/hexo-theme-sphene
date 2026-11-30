/* global hexo */
'use strict';

const { htmlToText } = require('../lib/text');
const { positiveNumber } = require('../lib/config');
const sections = require('../lib/sections');

const CJK_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;
const WORD = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu;

function count(text) {
  const cjk = (text.match(CJK_CHAR) || []).length;
  const words = (text.replace(CJK_CHAR, ' ').match(WORD) || []).length;
  return { cjk, words };
}

hexo.extend.helper.register('sphene_reading', function(post) {
  const cjkRate = positiveNumber(sections.option(hexo, post, 'post.reading.cjk_per_minute'), 300);
  const wordRate = positiveNumber(sections.option(hexo, post, 'post.reading.words_per_minute'), 200);
  const { cjk, words } = count(htmlToText(post.content));
  const minutes = Math.max(1, Math.round(cjk / cjkRate + words / wordRate));
  return {
    cjk,
    words,
    minutes,
    cjk_text: cjk.toLocaleString('en-US'),
    words_text: words.toLocaleString('en-US')
  };
});
