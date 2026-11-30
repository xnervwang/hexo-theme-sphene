'use strict';

// Static server for the generated sites: /v/<name>/... serves out/<name>/,
// everything else serves out/default/. It listens on 127.0.0.1 only, on a
// port the system picks. A missing file gets the site's 404.html with status
// 404, as a static host would.

const fs = require('fs');
const http = require('http');
const path = require('path');
const paths = require('../lib/paths');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function siteOf(pathname) {
  const m = /^\/v\/([^/]+)(\/.*)?$/.exec(pathname);
  if (m && fs.existsSync(paths.out(m[1]))) return { dir: paths.out(m[1]), rest: m[2] || '/' };
  return { dir: paths.out('default'), rest: pathname };
}

function fileFor(dir, rest) {
  const full = path.join(dir, rest);
  if (!full.startsWith(dir)) return null;
  if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
    const index = path.join(full, 'index.html');
    return fs.existsSync(index) ? index : null;
  }
  return fs.existsSync(full) ? full : null;
}

function handle(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const { dir, rest } = siteOf(pathname);
  if (rest.endsWith('/') === false && fs.existsSync(path.join(dir, rest)) && fs.statSync(path.join(dir, rest)).isDirectory()) {
    res.writeHead(301, { Location: req.url.replace(/(\?|#|$)/, '/$1') }).end();
    return;
  }
  const file = fileFor(dir, rest);
  const status = file ? 200 : 404;
  const body = file || path.join(dir, '404.html');
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(body)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(body).pipe(res);
}

function start() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(handle);
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

module.exports = { start };

if (require.main === module) {
  start().then(server => console.log(`Serving out/ at http://127.0.0.1:${server.address().port}/`));
}
