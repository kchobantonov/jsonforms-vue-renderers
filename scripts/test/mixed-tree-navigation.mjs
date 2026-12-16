import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';
import { selectOneOf } from './oneof-select.mjs';

export async function testMixedNestedNavigation(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      $defs: {
        contactFields: { properties: { channel: { type: 'string' } } },
      },
      properties: {
        payload: {
          type: ['object', 'string'],
          properties: {
            profile: {
              type: ['object', 'null'],
              title: 'Profile',
              description: 'Saved profile settings',
              properties: {
                city: { type: 'string', title: 'City' },
                contactMethods: {
                  type: ['array', 'null', 'object'],
                  title: 'Contact methods',
                  items: { type: 'string' },
                  allOf: [{ $ref: '#/$defs/contactFields' }],
                },
              },
            },
          },
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/payload', label: 'Payload' },
    data: { payload: { profile: { city: 'Oslo', contactMethods: ['Phone'] } } },
  });

  try {
    const tree = form.getByRole('region', { name: 'Value structure', exact: true });
    const detail = form.getByRole('region', { name: 'Selected value', exact: true });
    const view = detail.getByRole('button', { name: 'View in tree', exact: true });
    await assertLabeledViewRow(view);
    const description = detail.getByText('Saved profile settings', { exact: true });
    await description.waitFor({ state: 'hidden' });
    await page.keyboard.press('Tab');
    await view.focus();
    await description.waitFor();
    assert.equal(await description.count(), 1);
    const tooltip = page
      .locator('[role="tooltip"], [data-slot="tooltip-content"]')
      .filter({ hasText: 'View in tree', visible: true })
      .first();
    await tooltip.waitFor({ timeout: 5000 });
    if (tag.endsWith('antdv')) {
      assert.equal(
        await tooltip.evaluate((element) => getComputedStyle(element).pointerEvents),
        'none',
      );
    }
    await view.press('Enter');

    const city = detail.getByRole('textbox', { name: 'City', exact: true });
    await city.waitFor();
    assert.equal(await city.inputValue(), 'Oslo');
    const profileSelector = detail.getByRole('combobox', { name: 'profile', exact: false });
    await profileSelector.waitFor();
    await city.fill('Bergen');
    await city.press('Tab');
    const host = await form.elementHandle();
    try {
      await page.waitForFunction(
        (element) => element.latestData?.payload.profile.city === 'Bergen',
        host,
      );
    } finally {
      await host.dispose();
    }

    await assertLabeledViewRow(view);
    await view.press('Space');
    const methodType = detail.getByRole('combobox', { name: /contact.?methods/i });
    await methodType.waitFor({ timeout: 5000 });
    await city.waitFor({ state: 'hidden' });
    await detail
      .getByText('Phone', { exact: true })
      .or(detail.locator('input[value="Phone"]'))
      .first()
      .waitFor({ timeout: 5000 });
    await tree.getByText('contactMethods', { exact: true }).waitFor();
    assert.equal(
      await form.getByRole('region', { name: 'Value structure', exact: true }).count(),
      1,
    );
    assert.equal(await view.count(), 0);
    const search = tree.getByRole('textbox', { name: 'Search tree...' });
    await search.fill('contactMethods');
    await selectOneOf(page, methodType, 'null');
    const confirmation = page.getByRole('dialog', { name: 'Change value type?', exact: true });
    await confirmation.getByRole('button', { name: 'Confirm', exact: true }).click();
    await confirmation.waitFor({ state: 'hidden' });
    await methodType.waitFor();
    const readProfile = () => form.evaluate((element) => element.latestData.payload.profile);
    assert.deepEqual(await readProfile(), { city: 'Bergen', contactMethods: null });
    await tree.getByText('contactMethods', { exact: true }).waitFor({ state: 'hidden' });
    assert.equal(await search.inputValue(), 'contactMethods');

    await selectOneOf(page, methodType, 'array');
    await tree.getByText('contactMethods', { exact: true }).waitFor();
    assert.deepEqual(await readProfile(), {
      city: 'Bergen',
      contactMethods: [],
    });
    assert.equal(await search.inputValue(), 'contactMethods');
    await methodType.waitFor();
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function assertLabeledViewRow(view) {
  await view.waitFor();
  const layout = await view.evaluate((button) => {
    const row = button.closest('.jsonforms-mixed-type-row');
    const control = row.querySelector('.ant-select, .v-field, button[role="combobox"]');
    const label = row.parentElement.querySelector('label');
    const selector = control.getBoundingClientRect();
    const action = button.getBoundingClientRect();
    return {
      labelIsAboveRow: label.getBoundingClientRect().bottom <= row.getBoundingClientRect().top + 1,
      centered: Math.abs(selector.y + selector.height / 2 - action.y - action.height / 2) <= 2,
      inline: selector.right <= action.left + 1,
    };
  });
  assert.deepEqual(layout, { labelIsAboveRow: true, centered: true, inline: true });
}
