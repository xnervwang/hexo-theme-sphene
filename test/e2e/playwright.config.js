'use strict';

const path = require('path');
const { defineConfig, devices } = require('@playwright/test');

// SPHENE_CHROMIUM points the Chromium projects at a Chromium already on the
// machine instead of the one Playwright downloads.
const chromium = process.env.SPHENE_CHROMIUM ? { launchOptions: { executablePath: process.env.SPHENE_CHROMIUM } } : {};

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: '*.spec.js',
  outputDir: path.join(__dirname, 'results'),
  globalSetup: require.resolve('./global-setup'),
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { outputFolder: path.join(__dirname, 'report'), open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], ...chromium } },
    { name: 'firefox-desktop', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'] } },
    { name: 'pixel-7', use: { ...devices['Pixel 7'], ...chromium } },
    { name: 'iphone-17', use: { ...devices['iPhone 17'] } },
    { name: 'ipad', use: { ...devices['iPad (gen 7)'] } }
  ]
});
