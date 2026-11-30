'use strict';

// Runs every *.test.js file in one directory with node:test.
// usage: node tools/run-node-tests.js unit|static
//
// The files are passed by name because `node --test <dir>` reads its
// arguments as paths on Node 20 and as glob patterns from Node 21, and
// Windows shells do not expand globs.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const dir = path.resolve(__dirname, '..', process.argv[2] || '');
const files = fs.readdirSync(dir).filter(name => name.endsWith('.test.js')).sort().map(name => path.join(dir, name));
if (!files.length) {
  console.error('No *.test.js files in ' + dir);
  process.exit(2);
}
const run = spawnSync(process.execPath, ['--test'].concat(files), { stdio: 'inherit' });
process.exit(run.status === null ? 1 : run.status);
