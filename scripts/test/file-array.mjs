import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testReferencedFileArray(page, tag) {
  const keep = 'data:text/plain;filename=keep.txt;base64,YQ==';
  const spare = 'data:text/plain;filename=spare.txt;base64,Yg==';
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $ref: '#/$defs/attachments',
      $defs: { attachments: { type: 'array', items: { type: 'string', format: 'binary' } } },
      minItems: 1,
      allOf: [{ maxItems: 2 }, { contains: { pattern: ';filename=keep[.]txt;' } }],
    },
    uischema: { type: 'Control', scope: '#', options: { format: 'file' } },
    config: { restrict: true },
    data: [keep, spare],
  });
  const picker = form.locator('input[type="file"][multiple]');
  const remove = (name) => form.getByRole('button', { name: `Remove ${name}`, exact: true });
  const clear = form.getByRole('button', { name: 'Clear all attachments', exact: true });
  const stored = () => form.evaluate((el) => el.latestData);
  try {
    await remove('spare.txt').waitFor();
    assert.equal(await remove('keep.txt').count(), 0);
    assert.equal(await clear.count(), 0);
    await picker.setInputFiles({
      name: 'extra.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('c'),
    });
    await form.getByText('Choose no more than 2 attachments.', { exact: true }).waitFor();
    assert.deepEqual(await stored(), [keep, spare]);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    await remove('spare.txt').click();
    await remove('spare.txt').waitFor({ state: 'detached' });
    assert.deepEqual(await stored(), [keep]);
    await form.evaluate((el, value) => (el.data = [value]), spare);
    await form.getByText('spare.txt', { exact: true }).waitFor();
    assert.equal(await remove('spare.txt').count(), 0);

    await form.evaluate((el) => (el.config = { restrict: false }));
    await clear.click();
    await form.getByText('spare.txt', { exact: true }).waitFor({ state: 'hidden' });
    assert.deepEqual(await stored(), []);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
