'use strict';

const fs = require('fs');
const paths = require('../lib/paths');
const { start } = require('./server');

// Serves out/ for the whole run. The address reaches the test workers
// through the environment, which they inherit from the runner.
module.exports = async () => {
  if (!fs.existsSync(paths.result('default'))) throw new Error('out/default is missing; run "npm run build" in test/ first');
  const server = await start();
  process.env.SPHENE_BASE_URL = `http://127.0.0.1:${server.address().port}`;
  return () => new Promise(resolve => server.close(resolve));
};
