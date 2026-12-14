import assert from 'node:assert/strict';
import { selectOneOf } from './oneof-select.mjs';

const native = (picker) => picker.evaluate((element) => element.tagName === 'SELECT');

export async function changeCollectionPageSize(page, picker, size) {
  if (await native(picker)) await picker.selectOption(String(size));
  else await selectOneOf(page, picker, String(size));
}

export async function assertCollectionPageSize(picker, size) {
  const shown = await picker.evaluate((element) => {
    if (element.tagName === 'SELECT') return element.value;
    const antdv = element.closest('.ant-select')?.querySelector('.ant-select-selection-item');
    const vuetify = element.closest('.v-select')?.querySelector('.v-select__selection-text');
    return (antdv ?? vuetify)?.textContent?.trim();
  });
  assert.equal(shown, String(size));
}

export async function assertCollectionPageSizes(page, picker, sizes) {
  if (await native(picker)) {
    assert.deepEqual(
      await picker
        .locator('option')
        .evaluateAll((options) => options.map((option) => Number(option.value))),
      sizes,
    );
    return;
  }
  const isAntdv = await picker.evaluate((element) => Boolean(element.closest('.ant-select')));
  const trigger = picker.locator(
    isAntdv
      ? 'xpath=ancestor::*[contains(@class, "ant-select")][last()]'
      : 'xpath=ancestor::*[contains(@class, "v-field")][last()]',
  );
  await trigger.click();
  const options = isAntdv
    ? page.locator('.ant-select-dropdown:visible .ant-select-item-option')
    : page.getByRole('listbox').getByRole('option');
  await options.first().waitFor();
  assert.deepEqual(
    (await options.allTextContents()).map((text) => Number(text.trim())),
    sizes,
  );
  await picker.press('Escape');
  await options.first().waitFor({ state: 'hidden' });
}
