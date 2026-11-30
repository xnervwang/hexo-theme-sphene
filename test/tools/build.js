'use strict';

// Builds the test site once per variant into out/<variant>/.
// usage: node tools/build.js [variant ...]   (no argument builds every variant)
//
// Each variant runs in its own Node process, after the cache file and its
// output are removed, so no state carries over from one variant to the next.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const yaml = require('js-yaml');
const paths = require('../lib/paths');
const { merge } = require('../lib/merge');
const { copyTheme } = require('../lib/theme-copy');
const variants = require('../site/variants');

function writeConfig(name) {
  const site = yaml.load(fs.readFileSync(path.join(paths.SITE, '_config.yml'), 'utf8'));
  const theme = yaml.load(fs.readFileSync(path.join(paths.SITE, 'theme.yml'), 'utf8'));
  const variant = variants[name];
  const root = paths.root(name);
  const config = Object.assign(merge(site, variant.site || {}), {
    url: 'https://example.com' + root.replace(/\/$/, ''),
    root,
    public_dir: path.relative(paths.TEST, paths.out(name)).split(path.sep).join('/'),
    theme_config: merge(theme, variant.theme || {})
  });
  fs.mkdirSync(paths.CONFIGS, { recursive: true });
  const file = path.join(paths.CONFIGS, name + '.yml');
  fs.writeFileSync(file, yaml.dump(config, { lineWidth: -1 }));
  return file;
}

function build(name) {
  const config = writeConfig(name);
  fs.rmSync(path.join(paths.TEST, 'db.json'), { force: true });
  fs.rmSync(paths.out(name), { recursive: true, force: true });
  fs.rmSync(paths.result(name), { force: true });
  const started = Date.now();
  const args = [path.join(__dirname, 'hexo-generate.js'), config, paths.result(name), variants[name].renderer || ''];
  const run = spawnSync(process.execPath, args, {
    cwd: paths.TEST,
    encoding: 'utf8',
    env: Object.assign({}, process.env, { NO_COLOR: '1', FORCE_COLOR: '0' }),
    maxBuffer: 64 * 1024 * 1024
  });
  fs.writeFileSync(paths.log(name), (run.stdout || '') + (run.stderr || ''));
  const result = fs.existsSync(paths.result(name)) ? JSON.parse(fs.readFileSync(paths.result(name), 'utf8')) : null;
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (run.status !== 0 || !result) {
    console.error(`${name}: build failed (exit ${run.status}) in ${seconds}s; log in ${paths.log(name)}`);
    console.error((run.stderr || run.stdout || '').split('\n').slice(-30).join('\n'));
    return false;
  }
  console.log(`${name}: ${result.files} files, ${result.warnings.length} warnings, ${result.errors.length} errors in ${seconds}s`);
  return true;
}

const wanted = process.argv.slice(2);
for (const name of wanted) {
  if (!variants[name]) {
    console.error(`Unknown variant ${name}; known: ${Object.keys(variants).join(', ')}`);
    process.exit(2);
  }
}
copyTheme(paths.THEME_COPY);
let ok = true;
for (const name of wanted.length ? wanted : Object.keys(variants)) ok = build(name) && ok;
process.exit(ok ? 0 : 1);
