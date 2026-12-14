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
