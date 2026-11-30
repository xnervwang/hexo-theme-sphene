'use strict';

const fs = require('fs');
const path = require('path');
const { REPO } = require('./paths');

// Copies the theme into `dest` with the files its package.json publishes, so
// a build sees what a site installing the package gets and needs no
// symbolic link in the checkout.
function copyTheme(dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
  for (const entry of ['package.json'].concat(pkg.files)) {
    fs.cpSync(path.join(REPO, entry), path.join(dest, entry), { recursive: true });
  }
}

module.exports = { copyTheme };
