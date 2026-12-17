import assert from 'node:assert/strict';
import data from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/data.json' with { type: 'json' };
import { downloadDemoForm } from './form-document.mjs';
import { replaceJson } from './mixed-json.mjs';

function deepestFolder(data) {
  let folder = data.tree;
  for (let level = 1; level < 5; level++) folder = folder.children[0];
  return folder;
}

async function revealFolderPath(page, add) {
  const folders = page.locator('[data-array-item="0"]');
  for (let level = 0; level < 4; level++) {
    const folder = folders.nth(level);
    await folder.waitFor();
    const expanded = await folder.evaluate(
      (element) => element.closest('[aria-expanded]')?.getAttribute('aria-expanded') === 'true',
    );
    if (!expanded) await folder.click();
  }
  await add.nth(4).waitFor();
}

async function assertVuetifyFolderWidths(page, add) {
  const viewport = page.viewportSize();
  const folders = page.locator('[data-array-item="0"]');

  for (const width of [1920, 390]) {
    await page.setViewportSize({ width, height: viewport.height });
    for (let level = 0; level < 4; level++) {
      const { left, right } = await add.nth(level).evaluate((button) => {
        const { left, right } = button.closest('.v-toolbar').getBoundingClientRect();
        return { left, right };
      });
      const panel = await folders.nth(level).evaluate((heading) => {
        const { left, right } = heading.closest('.v-expansion-panel').getBoundingClientRect();
        return { left, right };
      });
      assert.ok(
        Math.abs(panel.left - left) <= 1 && Math.abs(panel.right - right) <= 1,
        `Level ${level + 1} accordion should align with its toolbar at ${width}px`,
      );
    }
    const deepestToolbar = await add
      .nth(4)
      .evaluate((button) => button.closest('.v-toolbar').getBoundingClientRect().width);
    assert.ok(
      deepestToolbar >= width / 2,
      `The deepest toolbar is ${deepestToolbar}px at ${width}px`,
    );
  }
  await page.setViewportSize(viewport);
}

export async function testTreeMaxDepthDemo(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-tree-max-depth?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const demo = page.getByRole('tab', { name: /^Demo\b/ });
  const add = page.getByRole('button', { name: /Add to Children/ });
  const remove = page.getByRole('button', { name: /^(Remove item|Delete button)/i });
  await revealFolderPath(page, add);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await add.count(), 5);
  assert.equal(await add.nth(3).isEnabled(), true);
  assert.equal(await add.nth(4).isDisabled(), true);
  if (tag.endsWith('-vuetify')) await assertVuetifyFolderWidths(page, add);
  const removeCount = await remove.count();

  const overflow = structuredClone(data);
  deepestFolder(overflow).children.push({ kind: 'file', name: 'Level 6' });
  await tab('Data').click();
  await replaceJson(page, page.locator('.monaco-editor:visible'), JSON.stringify(overflow));
  await page.getByRole('button', { name: 'Apply Data', exact: true }).click();
  await demo.click();
  await page.getByRole('button', { name: 'Go to first error', exact: true }).first().waitFor();
  await revealFolderPath(page, add);

  const limit = page
    .locator('.jsonforms-container-own-errors')
    .filter({ hasText: /(?:0 items|0 elements)/ });
  await limit.waitFor();
  assert.equal(await add.nth(4).isDisabled(), true);
  const overflowRemove = remove.nth(removeCount);
  await overflowRemove.waitFor();
  await tab('Data').click();
  assert.deepEqual((await downloadDemoForm(page)).document.data, overflow);
  await demo.click();
  await page.getByRole('button', { name: 'Go to first error', exact: true }).first().waitFor();
  await revealFolderPath(page, add);
  await overflowRemove.click();
  await page
    .getByRole('dialog', { name: 'Delete row?', exact: true })
    .getByRole('button', { name: 'Confirm', exact: true })
    .click();
  await limit.waitFor({ state: 'hidden' });
  await tab('Data').click();
  assert.deepEqual((await downloadDemoForm(page)).document.data, data);
}
