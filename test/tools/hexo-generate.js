'use strict';

// Runs one `hexo generate` with the given site configuration and writes the
// warnings and errors Hexo logged to a JSON file.
// usage: node tools/hexo-generate.js CONFIG RESULT_JSON [marked]
//
// Hexo loads every hexo-* package of the site, so hexo-renderer-marked is
// installed under another name and loaded here only when asked for; it then
// takes the Markdown extensions over from hexo-renderer-markdown-it.

const fs = require('fs');
const path = require('path');
const { format } = require('util');
const Hexo = require('hexo');
const paths = require('../lib/paths');

const [config, resultFile, renderer] = process.argv.slice(2);

// An error logged as log.error({ err }, message, ...) keeps its message.
function text(args) {
  const list = args.slice();
  let detail = '';
  if (list.length && typeof list[0] === 'object' && list[0] !== null) {
    const first = list.shift();
    const err = first.err || first;
    detail = err && err.message ? ' (' + err.message + ')' : '';
  }
  return format(...list) + detail;
}

function countFiles(dir) {
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir, { withFileTypes: true })
    .reduce((n, entry) => n + (entry.isDirectory() ? countFiles(path.join(dir, entry.name)) : 1), 0);
}

(async () => {
  const hexo = new Hexo(paths.TEST, { config });
  const logged = { warnings: [], errors: [] };
  for (const [level, list] of [['warn', logged.warnings], ['error', logged.errors], ['fatal', logged.errors]]) {
    const original = hexo.log[level].bind(hexo.log);
    hexo.log[level] = (...args) => {
      list.push(text(args));
      return original(...args);
    };
  }
  await hexo.init();
  if (renderer === 'marked') await hexo.loadPlugin(require.resolve('renderer-marked'));
  await hexo.call('generate', {});
  await hexo.exit();
  const publicDir = path.resolve(paths.TEST, hexo.config.public_dir);
  fs.writeFileSync(resultFile, JSON.stringify(Object.assign({ files: countFiles(publicDir) }, logged), null, 2));
})().catch(err => {
  console.error(err);
  process.exit(1);
});
