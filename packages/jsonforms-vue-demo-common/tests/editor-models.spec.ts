import { expect, it } from 'vitest';
import { useDemoEditorModels } from '../src/app/useDemoEditorModels';

it('retains the Data draft on validation-only events and replaces it on form edits', () => {
  const { state, models, setData, onChange, errors } = useDemoEditorModels();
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
  expect(errors.value).toEqual([error]);
  expect(models.data).toBe('{"name":"Draft"}');

  onChange({ data: { name: 'Edited in the form' }, errors: [] });
  expect(errors.value).toEqual([]);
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
