import assert from 'node:assert/strict';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/split-layout/uischema.json' with { type: 'json' };
import { setDemoLocale } from './demo-drawers.mjs';
import { downloadDemoForm } from './form-document.mjs';

async function paneWidths(splitter) {
  return splitter
    .locator(':scope > [data-split-pane]')
    .evaluateAll((panes) => panes.map((pane) => pane.getBoundingClientRect().width));
}

function assertShares(widths, shares) {
  assert.equal(widths.length, shares.length);
  const total = widths.reduce((sum, width) => sum + width, 0);
  shares.forEach((share, index) => {
    assert.ok(Math.abs(widths[index] / total - share) < 0.025, `Unexpected widths: ${widths}`);
  });
}

async function testRtlBounds(page) {
  const toggleDirection = async (rtl) => {
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await settings.getByRole('checkbox', { name: 'RTL direction' }).setChecked(rtl);
    await settings.getByRole('button', { name: 'Close settings', exact: true }).click();
  };
  await toggleDirection(true);
  const handle = page.getByRole('separator', { name: 'Resize pane 1', exact: true });
  const row = handle.locator('..');
  assert.equal(await handle.evaluate((el) => getComputedStyle(el).direction), 'rtl');
  await handle.press('Home');
  assertShares(await paneWidths(row), [0, 1]);
  await handle.press('End');
  assertShares(await paneWidths(row), [1, 0]);
  await toggleDirection(false);
}

export async function testSpecSplitLayoutDemo(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-split-layout?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const field = (name) =>
    page.getByRole('textbox', { name, exact: true }).filter({ visible: true });
  const split = (name, direction) =>
    page.locator(`[data-split-layout="${direction}"]:visible`).filter({ has: field(name) });
  const separator = (root) => root.getByRole('separator');
  const queue = field('Queue');
  await queue.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  const horizontal = split('Queue', 'row');
  if (tag.endsWith('shadcn')) {
    assert.equal(await horizontal.getAttribute('data-slot'), 'resizable-panel-group');
    assert.equal(await separator(horizontal).getAttribute('data-slot'), 'resizable-handle');
  }
  assertShares(await paneWidths(horizontal), [2 / 3, 1 / 3]);
  assert.equal(await separator(horizontal).getAttribute('aria-orientation'), 'vertical');
  const before = (await paneWidths(horizontal))[0];
  await separator(horizontal).press('ArrowRight');
  const resized = (await paneWidths(horizontal))[0];
  assert.ok(resized > before);
  await queue.fill('Updated queue');
  await queue.press('Tab');
  assert.equal((await paneWidths(horizontal))[0], resized);
  assert.deepEqual((await downloadDemoForm(page)).document.uischema, uischema);
  if (tag.endsWith('-shadcn')) await testRtlBounds(page);

  await tab('Vertical splitter').click();
  const vertical = split('Map note', 'column');
  await field('Map note').waitFor();
  assert.equal(await vertical.getAttribute('data-split-layout'), 'column');
  assert.equal(await separator(vertical).getAttribute('aria-orientation'), 'horizontal');
  assert.equal(await vertical.evaluate((el) => el.style.height), '16rem');

  await tab('Fixed boundary').click();
  const fixed = split('Notes', 'row');
  await separator(fixed).waitFor();
  assert.equal(await separator(fixed).getAttribute('tabindex'), null);
  assert.equal(await separator(fixed).getAttribute('aria-valuenow'), null);

  await tab('Hidden pane').click();
  const conditional = split('Summary', 'row');
  await conditional.waitFor();
  assert.equal(await separator(conditional).count(), 0);
  const audit = page.getByRole('checkbox', { name: 'Show audit pane', exact: true });
  await audit.click();
  await field('Audit').waitFor();
  await separator(conditional).waitFor();
  await audit.click();
  await separator(conditional).waitFor({ state: 'hidden' });

  await tab('Three panes').click();
  const weighted = split('Booked by', 'row');
  await field('Booked by').waitFor();
  assertShares(await paneWidths(weighted), [0.25, 0.5, 0.25]);
  await separator(weighted).first().press('ArrowRight');
  await page.getByRole('checkbox', { name: 'Show team pane', exact: true }).click();
  await field('Team').waitFor({ state: 'hidden' });
  assertShares(await paneWidths(weighted), [0.5, 0.5]);
  assert.equal(await separator(weighted).count(), 1);

  await setDemoLocale(page, tag, 'bg', 'Bulgarian (bg)');
  await tab('Три панела').waitFor();
  await setDemoLocale(page, tag, 'en', 'English (en)');
}
