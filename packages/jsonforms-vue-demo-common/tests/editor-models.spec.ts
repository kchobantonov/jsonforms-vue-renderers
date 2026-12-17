import { expect, it } from 'vitest';
import { useDemoEditorModels } from '../src/app/useDemoEditorModels';

it('restores committed example data and keeps the authored Data reset source', () => {
  const { state, models, originals, loadExample, setData } = useDemoEditorModels();
  const first = { name: 'imported-form', label: 'First import', data: { name: 'First' } };
  const second = { name: 'another-example', label: 'Another example', data: { name: 'Second' } };
  loadExample(first);
  setData({ name: 'Edited' });
  models.data = '{"name":"Unapplied draft"}';
  loadExample(second);
  setData(undefined);
  loadExample(first);

  expect(state.data).toEqual({ name: 'Edited' });
  expect(JSON.parse(models.data)).toEqual({ name: 'Edited' });
  expect(JSON.parse(originals.data)).toEqual({ name: 'First' });
  loadExample(second);
  expect(state.data).toBeUndefined();
  expect(models.data).toBe('');

  loadExample({ ...first, data: { name: 'New import' } });
  expect(state.data).toEqual({ name: 'New import' });
});

it('retains the Data draft on validation-only events and replaces it on form edits', () => {
  const { state, models, setData, onChange } = useDemoEditorModels();
  setData({ name: 'Original' });
  models.data = '{"name":"Draft"}';

  const error = {
    instancePath: '',
    schemaPath: '#/required',
    keyword: 'required',
    params: { missingProperty: 'email' },
  };
  onChange({ data: { name: 'Original' }, errors: [error] });
  expect(state.data).toEqual({ name: 'Original' });
  expect(models.data).toBe('{"name":"Draft"}');

  onChange({ data: { name: 'Edited in the form' }, errors: [] });
  expect(JSON.parse(models.data)).toEqual({ name: 'Edited in the form' });
});

it('refreshes the Data editor when validation mutates the existing object', () => {
  const { state, models, setData, onChange, applyModel } = useDemoEditorModels();
  const input = { code: 'ab-12' };
  setData(input);
  input.code = 'AB-12';
  onChange({ data: input, errors: [] });
  expect(JSON.parse(models.data)).toEqual({ code: 'AB-12' });

  models.data = '{"code":"cd-34"}';
  applyModel('data');
  state.data.code = 'CD-34';
  onChange({ data: state.data, errors: [] });
  expect(JSON.parse(models.data)).toEqual({ code: 'CD-34' });
});

it('preserves a Data draft across actions that leave committed data unchanged', () => {
  const { state, models, setData, applyExampleAction } = useDemoEditorModels();
  setData({ name: 'Original' });
  models.data = '{"name":"Unapplied"';

  applyExampleAction({
    label: 'Change config',
    apply: ({ data }) => ({ data, config: { trim: true } }),
  });
  expect(state.config).toEqual({ trim: true });
  expect(state.data).toEqual({ name: 'Original' });
  expect(models.data).toBe('{"name":"Unapplied"');

  applyExampleAction({ label: 'Clone data', apply: () => ({ data: { name: 'Original' } }) });
  expect(models.data).toBe('{"name":"Unapplied"');

  applyExampleAction({ label: 'Replace data', apply: () => ({ data: { name: 'Updated' } }) });
  expect(JSON.parse(models.data)).toEqual({ name: 'Updated' });
});
