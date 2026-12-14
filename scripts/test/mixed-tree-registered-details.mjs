import { mountTemplateForm } from './template-composition.mjs';

function registeredDetail({ type, path, fields }, ...elements) {
  const matches = JSON.stringify({ type, ...fields });
  return {
    tester: `(schema, scope, path) =>
      scope === '#' && path === ${JSON.stringify(path)} &&
      Object.entries(${matches}).every(([key, value]) => schema[key] === value) ? 10 : -1`,
    uischema: { type: 'VerticalLayout', elements },
  };
}

export async function testMixedTreeRegisteredDetails(page, tag) {
  const id = 'https://example.test/recursive-detail';
  const amount = { $ref: '#/definitions/amount' };
  const label = (text) => ({ type: 'Label', text });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $id: id,
      type: ['object', 'boolean'],
      definitions: { amount: { type: 'number', minimum: 4 } },
      properties: {
        title: { type: 'string' },
        properties: { type: 'object', additionalProperties: { $ref: '#' } },
        count: amount,
        record: { type: 'object', patternProperties: { '^entry': amount } },
        list: { type: 'array', items: amount },
      },
    },
    uischema: { type: 'Control', scope: '#' },
    uischemas: [
      registeredDetail(
        { type: 'object', path: 'properties.name', fields: { $id: id } },
        label('Registered recursive detail'),
      ),
      registeredDetail(
        { type: 'object', path: 'properties.literal.name', fields: { $id: id } },
        label('Registered literal-key detail'),
        { type: 'Control', scope: '#/properties/title', label: 'Registered title' },
      ),
      ...[
        ['count', 'Registered declared property'],
        ['record.entryOne', 'Registered pattern property'],
        ['list.0', 'Registered array item'],
      ].map(([path, text]) =>
        registeredDetail({ type: 'number', path, fields: { minimum: 4 } }, label(text)),
      ),
    ],
    data: {
      properties: { name: { title: 'Sibling' }, 'literal.name': { title: 'Original' } },
      count: 6,
      record: { entryOne: 7 },
      list: [8],
    },
  });

  try {
    const tree = form.getByRole('region', { name: 'Value structure', exact: true }).first();
    const detail = form.getByRole('region', { name: 'Selected value', exact: true }).first();
    const search = tree.getByPlaceholder('Search tree...');
    await tree
      .getByRole('button', { name: 'Show primitive values', exact: true })
      .first()
      .press('Space');

    for (const [query, node, text] of [
      ['properties.name', 'name', 'Registered recursive detail'],
      ['count', 'count', 'Registered declared property'],
      ['record.entryOne', 'entryOne', 'Registered pattern property'],
      ['list.0', 'Item 0', 'Registered array item'],
      ['literal.name', 'literal.name', 'Registered literal-key detail'],
    ]) {
      await search.fill(query);
      await tree.getByText(node, { exact: true }).click();
      await detail.getByText(text, { exact: true }).waitFor();
    }

    const title = detail.getByRole('textbox', { name: 'Registered title', exact: true });
    await title.fill('Updated');
    await title.press('Tab');
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction(
        (el) =>
          el.latestData?.properties['literal.name'].title === 'Updated' &&
          el.latestData?.properties.name.title === 'Sibling',
        handle,
      );
    } finally {
      await handle.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
