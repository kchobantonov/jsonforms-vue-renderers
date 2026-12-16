export function oneOfTriggers(form) {
  return form
    .locator('[data-oneof-field]')
    .getByRole('combobox')
    .filter({
      hasNot: form.page().getByRole('combobox'),
    });
}

export async function selectOneOf(page, selector, label) {
  const option = await openSelect(page, selector);
  await option(label).click();
}

export async function openSelect(page, selector) {
  const field = (className) =>
    selector.locator(
      `xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " ${className} ")][1]`,
    );
  const antd = field('ant-select');
  if (await antd.count()) {
    await antd.click();
    return (label) =>
      page.locator('.ant-select-dropdown:visible .ant-select-item-option').getByText(label, {
        exact: true,
      });
  }

  const vuetify = field('v-field');
  await ((await vuetify.count()) ? vuetify : selector).click();
  return (label) => page.getByRole('option', { name: label, exact: true });
}

export async function waitForOneOfLabel(field, label) {
  await field.getByText(label, { exact: true }).filter({ visible: true }).first().waitFor();
}
