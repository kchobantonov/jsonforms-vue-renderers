import assert from 'node:assert/strict';
import detailData from '@chobantonov/jsonforms-extended-spec/examples/array-detail-modes/data.json' with { type: 'json' };
import shipmentData from '@chobantonov/jsonforms-extended-spec/examples/additional-items-pagination/data.json' with { type: 'json' };
import { changeCollectionPageSize } from './collection-pager.mjs';
import { downloadDemoForm } from './form-document.mjs';

const demoQuery = (webcomponent) => `?drawer=false&use-webcomponent=${webcomponent}`;

async function readDemoData(page) {
  await page.getByRole('tab', { name: 'Data', exact: true }).click();
  return (await downloadDemoForm(page)).document.data;
}

async function testArrayDetailModes(page, origin, tag, webcomponent) {
  await page.goto(`${origin}#/examples/spec-array-detail-modes${demoQuery(webcomponent)}`);
  const collection = (name) =>
    page.getByText(name, { exact: true }).locator('xpath=ancestor::*[@tabindex="-1"][1]');
  await collection('default').getByRole('table').waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  for (const key of ['generate', 'fallback']) {
    const array = collection(key);
    await array.getByRole('textbox', { name: 'Name', exact: true }).waitFor();
    assert.equal(
      await array.getByRole('textbox', { name: 'Note', exact: true }).inputValue(),
      detailData[key][0].note,
    );
    assert.equal(await array.getByRole('textbox', { name: 'Registered name' }).count(), 0);
  }

  for (const key of ['registered', 'generatedSpelling']) {
    const array = collection(key);
    await array.getByRole('textbox', { name: 'Registered name', exact: true }).waitFor();
    assert.equal(await array.getByRole('textbox', { name: 'Note', exact: true }).count(), 0);
  }

  const inline = collection('inline');
  const inlineNote = inline.getByRole('textbox', { name: 'Inline note', exact: true });
  const inlineName = inline.getByRole('textbox', { name: 'Inline name', exact: true });
  assert.equal(await inlineNote.inputValue(), detailData.inline[0].note);
  assert.equal(
    await inlineNote.evaluate(
      (element, name) => {
        const target = element.getRootNode().getElementById(name);
        return !!(
          target && element.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING
        );
      },
      await inlineName.getAttribute('id'),
    ),
    true,
  );

  const edited = collection('registered').getByRole('textbox', { name: 'Registered name' });
  await edited.fill('Ada revised');
  await edited.press('Tab');
  const expected = structuredClone(detailData);
  expected.registered[0].name = 'Ada revised';
  assert.deepEqual(await readDemoData(page), expected);
}

async function testAdditionalItemsPagination(page, origin, tag, webcomponent) {
  await page.goto(`${origin}#/examples/spec-additional-items-pagination${demoQuery(webcomponent)}`);
  const shipment = page.getByRole('group', { name: 'Paginated shipment', exact: true });
  const items = shipment.getByRole('region', { name: 'Additional items', exact: true });
  const rows = items.locator('[data-tuple-index]');
  const pager = items.getByRole('navigation', { name: 'Pagination', exact: true });
  const pageIndicator = (number, total = 3) =>
    pager.locator('[aria-live="polite"]').filter({ hasText: `Page ${number} of ${total}` });
  await pageIndicator(1).waitFor();
  assert.equal(await rows.count(), 5);
  await pager.getByRole('button', { name: 'Next page', exact: true }).click();
  await pageIndicator(2).waitFor();
  assert.equal(await rows.first().locator('input').inputValue(), shipmentData.manifest[6]);
  await pager.getByRole('button', { name: 'Previous page', exact: true }).click();
  await pageIndicator(1).waitFor();
  await items.getByRole('button', { name: 'Add item', exact: true }).press('Enter');
  await pageIndicator(3).waitFor();
  assert.equal(await rows.count(), 3);
  for (const index of [13, 12, 11]) {
    const row = rows.and(items.locator(`[data-tuple-index="${index}"]`));
    await row.getByRole('button', { name: `Delete Item ${index + 1}`, exact: true }).click();
    await row.waitFor({ state: 'hidden' });
  }
  await pageIndicator(2, 2).waitFor();
  assert.equal(await rows.count(), 5);
  assert.equal(
    await shipment.getByRole('textbox', { name: 'Shipment reference' }).inputValue(),
    shipmentData.manifest[0],
  );

  if (tag.endsWith('-vuetify')) {
    const size = pager.getByRole('combobox', { name: 'Items per page', exact: true });
    await changeCollectionPageSize(page, size, 50);
    await pageIndicator(1, 1).waitFor();
    for (const direction of ['First', 'Previous', 'Next', 'Last']) {
      const button = pager.getByRole('button', { name: new RegExp(`^${direction} page$`, 'i') });
      assert.equal(await button.isDisabled(), true);
    }
    await changeCollectionPageSize(page, size, 5);
    await pageIndicator(1, 2).waitFor();
    assert.equal(
      await pager.getByRole('button', { name: 'Next page', exact: true }).isEnabled(),
      true,
    );
  }

  await page.getByRole('tab', { name: 'Unpaginated items', exact: true }).click();
  const unpaginated = page
    .getByRole('group', { name: 'Unpaginated shipment (config default)', exact: true })
    .getByRole('region', { name: 'Additional items', exact: true });
  await unpaginated.waitFor();
  assert.equal(await unpaginated.locator('[data-tuple-index]').count(), 2);
  const addUnpaginated = unpaginated.getByRole('button', { name: 'Add item', exact: true });
  for (const index of [3, 4, 5, 6]) {
    await addUnpaginated.press('Enter');
    await unpaginated.locator(`[data-tuple-index="${index}"]`).waitFor();
  }
  assert.equal(await unpaginated.locator('[data-tuple-index]').count(), 6);
  assert.equal(await unpaginated.getByRole('navigation', { name: 'Pagination' }).count(), 0);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.deepEqual(await readDemoData(page), {
    allPackages: [...shipmentData.allPackages, '', '', '', ''],
    manifest: shipmentData.manifest.slice(0, 11),
  });
}

export async function testArrayDetailDemos(page, origin, tag, webcomponent) {
  await testArrayDetailModes(page, origin, tag, webcomponent);
  await testAdditionalItemsPagination(page, origin, tag, webcomponent);
}
