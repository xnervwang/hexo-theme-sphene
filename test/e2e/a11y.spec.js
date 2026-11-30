'use strict';

// Accessibility smoke test: axe-core finds no serious or critical problem on
// the home page, a long post and the page of all tags. Code blocks, their
// copy buttons and the wide table of the long post are checked on their own
// below, where the known problems are marked.

const AxeBuilder = require('@axe-core/playwright').default;
const { test, expect } = require('./fixtures');
const { settleFonts, settleTags } = require('./pages');

const WIDE_CONTENT = ['.post-body figure.highlight', '.post-body > table'];
const CHECKED_BELOW = WIDE_CONTENT.concat('.post-body .code-copy');

const severe = violations => violations
  .filter(v => v.impact === 'serious' || v.impact === 'critical')
  .map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 5).map(n => n.target.join(' ')) }));

async function open(page, address) {
  await page.goto(address);
  if (address === '/tags/') await settleTags(page);
  await settleFonts(page);
}

for (const [name, address] of [['home page', '/'], ['long post', '/long-guide/'], ['page of all tags', '/tags/'], ['English home page', '/en/']]) {
  test(`${name} has no serious or critical accessibility problems`, async ({ page }) => {
    await open(page, address);
    let axe = new AxeBuilder({ page });
    for (const selector of CHECKED_BELOW) axe = axe.exclude(selector);
    expect(severe((await axe.analyze()).violations)).toEqual([]);
  });
}

test('comments in highlighted code meet the WCAG AA contrast ratio', async ({ page }) => {
  test.fixme(true, 'the comment colour #8a8073 on the code background #ebe6dd has a contrast ratio of 3.11:1, below the 4.5:1 of WCAG AA (axe color-contrast)');
  await open(page, '/long-guide/');
  const { violations } = await new AxeBuilder({ page }).include('.post-body figure.highlight').withRules(['color-contrast']).analyze();
  expect(severe(violations)).toEqual([]);
});

test('the label of the code copy button meets the WCAG AA contrast ratio', async ({ page }) => {
  test.fixme(true, 'the label colour #857b70 on the button background #f5f0e6 has a contrast ratio of 3.65:1, below the 4.5:1 of WCAG AA; touch screens always show the button (axe color-contrast)');
  await open(page, '/long-guide/');
  await page.locator('.post-body .code-block').first().hover();
  const { violations } = await new AxeBuilder({ page }).include('.post-body .code-copy').withRules(['color-contrast']).analyze();
  expect(severe(violations)).toEqual([]);
});

test('code blocks and tables that scroll sideways can be reached with the keyboard', async ({ page }) => {
  test.fixme(true, 'a code block or table wider than the text column scrolls but cannot take focus, so keyboard users cannot scroll it (axe scrollable-region-focusable)');
  await open(page, '/long-guide/');
  let axe = new AxeBuilder({ page }).withRules(['scrollable-region-focusable']);
  for (const selector of WIDE_CONTENT) axe = axe.include(selector);
  expect(severe((await axe.analyze()).violations)).toEqual([]);
});
