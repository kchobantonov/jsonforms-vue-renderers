import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/validator-profile/schema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

export async function testValidatorTransforms(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: schema.properties.tidy,
    uischema: { type: 'Control', scope: '#/properties/code', label: 'Course code' },
    data: {
      code: '  ab-12  ',
      town: '  north harbour  ',
      note: '  PLEASE SEAT US TOGETHER  ',
      level: ' intermediate ',
    },
  });
  const code = form.getByRole('textbox', { name: 'Course code' });
  await code.waitFor();
  assert.equal(await code.inputValue(), 'AB-12');
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    code: 'AB-12',
    town: 'North Harbour',
    note: 'Please seat us together',
    level: 'Intermediate',
  });

  const element = await form.elementHandle();
  try {
    await code.fill('  cd-34  ');
    await code.press('Tab');
    await page.waitForFunction((el) => el.latestData?.code === 'CD-34', element);
    assert.equal(await code.inputValue(), 'CD-34');

    await element.evaluate((el) => {
      el.data = { ...el.latestData, level: 'constructor' };
    });
    await page.waitForFunction(
      (el) =>
        el.latestErrors?.some(
          ({ instancePath, keyword }) => instancePath === '/level' && keyword === 'enum',
        ),
      element,
    );
    assert.equal(await element.evaluate((el) => el.latestData.level), 'constructor');
  } finally {
    await element.evaluate((el) => el.remove());
    await element.dispose();
  }
}
