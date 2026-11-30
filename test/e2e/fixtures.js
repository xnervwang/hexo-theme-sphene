'use strict';

const base = require('@playwright/test');

// baseURL comes from the server global-setup.js started. Every test fails
// on an uncaught exception in the page.
const test = base.test.extend({
  baseURL: async ({}, use) => {
    await use(process.env.SPHENE_BASE_URL);
  },
  pageErrors: [async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await use(errors);
    base.expect(errors, 'uncaught exceptions in the page').toEqual([]);
  }, { auto: true }]
});

// Site addresses of a variant built below /v/<name>/.
const variant = (name, address = '') => (name === 'default' ? '/' : `/v/${name}/`) + address;

// Playwright sets navigator.webdriver, which the language script treats like
// a crawler and never redirects. Tests of the redirect run as a reader's
// browser would, without it.
async function asReader(context) {
  await context.addInitScript(() => {
    Object.defineProperty(Object.getPrototypeOf(navigator), 'webdriver', { get: () => false, configurable: true });
  });
}

// Horizontal overflow of the document in CSS pixels.
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

module.exports = { test, expect: base.expect, devices: base.devices, variant, asReader, overflow };
