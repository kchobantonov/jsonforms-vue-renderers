import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const branchKeys = Array.from({ length: 30 }, (_, index) => `record${index + 1}`);

const properties = Object.fromEntries(
  branchKeys.map((key) => [
    key,
    { type: 'object', properties: { note: { type: 'string', title: `Note for ${key}` } } },
  ]),
);

export async function testMixedTreeViewports(page, tag) {
  const viewport = page.viewportSize();
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { payload: { type: ['object', 'string'], properties } },
    },
    uischema: { type: 'Control', scope: '#/properties/payload', label: 'Payload' },
    data: {
      payload: Object.fromEntries(branchKeys.map((key) => [key, { note: `Saved ${key}` }])),
    },
  });

  try {
    const tree = form.getByRole('region', { name: 'Value structure', exact: true });
    const detail = form.getByRole('region', { name: 'Selected value', exact: true });
    const lastNote = detail.getByRole('textbox', { name: 'Note for record30', exact: true });
    const splitter = tag.endsWith('-shadcn')
      ? form.locator('.jsonforms-shadcn-mixed-tree-layout')
      : undefined;
    const divider = splitter?.locator('[data-slot="resizable-handle"]');
    await lastNote.waitFor();
    const treeBox = await tree.boundingBox();
    const detailBox = await detail.boundingBox();
    assert.ok(treeBox.x + treeBox.width <= detailBox.x);
    assert.ok(treeBox.height < viewport.height);
    assert.ok(detailBox.height < viewport.height);

    await assertIndependentScrolling(page, form, tree, detail);
    assert.equal(await lastNote.inputValue(), 'Saved record30');

    // Exercise wide tree content independently of each library's label truncation.
    await tree.locator('[data-mixed-tree-root]').evaluate((row) => {
      row.style.minInlineSize = '1000px';
    });
    await tree.evaluate((element) => (element.scrollLeft = 180));
    assert.ok(await tree.evaluate((element) => element.scrollLeft > 0));
    assert.equal(await detail.evaluate((element) => element.scrollLeft), 0);
    assert.ok((await tree.boundingBox()).height <= treeBox.height + 1);

    if (splitter) {
      assert.equal(await splitter.getAttribute('data-orientation'), 'horizontal');
      assert.ok(await divider.isVisible());
      await lastNote.focus();
    }
    await page.setViewportSize({ ...viewport, width: 440 });
    await waitForMixedTreePanesStacked(page, form);
    if (splitter) {
      assert.equal(await splitter.getAttribute('data-orientation'), 'vertical');
      await divider.waitFor({ state: 'hidden' });
      assert.ok(
        await lastNote.evaluate((element) => element.getRootNode().activeElement === element),
      );
    }
    await assertIndependentScrolling(page, form, tree, detail);
    assert.equal(await lastNote.inputValue(), 'Saved record30');
    if (splitter) {
      await page.setViewportSize(viewport);
      await divider.waitFor({ state: 'visible' });
      assert.equal(await splitter.getAttribute('data-orientation'), 'horizontal');
    }
  } finally {
    await form.evaluate((element) => element.remove());
    await page.setViewportSize(viewport);
  }
}

export async function waitForMixedTreePanesStacked(page, form) {
  const host = await form.elementHandle();
  try {
    await page.waitForFunction((element) => {
      const tree = element.shadowRoot.querySelector('[data-mixed-pane="tree"]');
      const detail = element.shadowRoot.querySelector('[data-mixed-pane="detail"]');
      return tree.getBoundingClientRect().bottom <= detail.getBoundingClientRect().top;
    }, host);
  } finally {
    await host.dispose();
  }
}

async function assertIndependentScrolling(page, form, tree, detail) {
  await form.evaluate((element) => {
    for (const pane of element.shadowRoot.querySelectorAll('[data-mixed-pane]')) {
      pane.scrollTop = 0;
    }
  });
  await scrollToEnd(page, tree);
  assert.ok(await detail.evaluate((element) => element.scrollTop <= 1));
  await tree.evaluate((element) => (element.scrollTop = 0));

  await scrollToEnd(page, detail);
  assert.ok(await tree.evaluate((element) => element.scrollTop <= 1));
}

async function scrollToEnd(page, pane) {
  await pane.press('End');
  const element = await pane.elementHandle();
  try {
    await page.waitForFunction(
      (element) =>
        element.scrollTop > 0 &&
        element.scrollHeight - element.scrollTop - element.clientHeight <= 1,
      element,
    );
  } finally {
    await element.dispose();
  }
}
