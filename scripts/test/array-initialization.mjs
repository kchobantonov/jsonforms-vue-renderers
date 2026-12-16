import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testArrayInitialization(page, tag) {
  const item = {
    type: 'object',
    allOf: [{ $ref: '#/definitions/details' }],
    properties: {
      name: { type: 'string' },
      active: { type: 'boolean', default: false },
      preferences: { type: 'object', properties: { name: { type: 'string' } } },
    },
  };
  const variantOptions = [
    { type: 'Control', options: { table: true, columnDefs: [{ field: 'name' }] } },
    { type: 'Control', options: { detail: 'GENERATED' } },
    { type: 'ListWithDetail' },
    { type: 'Control', options: { variant: 'tuple' } },
  ];
  if (tag.endsWith('vuetify')) {
    variantOptions.push({ type: 'Control', options: { variant: 'ag-grid' } });
  }
  for (const variant of variantOptions) {
    const tuple = variant.options?.variant === 'tuple';
    const form = await mountTemplateForm(page, tag, {
      schema: {
        type: 'object',
        definitions: {
          details: { allOf: [{ properties: { tags: { type: 'array', default: ['new'] } } }] },
        },
        properties: {
          entries: tuple
            ? { type: 'array', items: [{ type: 'string' }], additionalItems: item }
            : { type: 'array', items: item },
        },
      },
      data: { entries: [] },
      validationMode: 'NoValidation',
      uischema: { scope: '#/properties/entries', ...variant },
    });
    try {
      const add = form.getByRole('button', { name: /^Add/ }).first();
      await add.waitFor();
      assert.deepEqual(await form.evaluate((el) => el.latestData), { entries: [] });
      await add.click();
      if (variant.options?.detail === 'GENERATED') {
        await form.locator('[data-array-item="0"]').waitFor();
      }
      const entries = tuple
        ? ['', { active: false, tags: ['new'] }]
        : [{ active: false, tags: ['new'] }];
      assert.deepEqual(
        await form.evaluate((el) => el.latestData),
        { entries },
        JSON.stringify(variant),
      );
      await add.click();
      const copies = await form.evaluate((el) => {
        const [first, second] = el.latestData.entries.filter((entry) => typeof entry === 'object');
        return first !== second && first.tags !== second.tags;
      });
      assert.equal(copies, true);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}
