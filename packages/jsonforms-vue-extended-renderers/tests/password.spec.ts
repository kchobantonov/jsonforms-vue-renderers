import type { ControlElement } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { isPasswordControl, passwordBoxCount } from '@chobantonov/jsonforms-vue-renderer-common';

it('selects passwords from either string format without matching numeric fields', () => {
  const control: ControlElement = { type: 'Control', scope: '#' };
  const uiPassword = { ...control, options: { format: 'password' } };
  const context = { config: {}, rootSchema: {} };
  expect(isPasswordControl(control, { type: 'string', format: 'password' }, context)).toBe(true);
  expect(isPasswordControl(uiPassword, { type: 'string' }, context)).toBe(true);
  expect(isPasswordControl(control, { type: 'string' }, context)).toBe(false);
  expect(isPasswordControl(uiPassword, { type: 'number' }, context)).toBe(false);
});

it('uses the upper bound for boxes and falls back for missing bounds and overlength data', () => {
  const schema = { minLength: 1, maxLength: 3 };
  expect(passwordBoxCount('otp', schema, '😀00')).toBe(3);
  expect(passwordBoxCount('otp', schema, '😀000')).toBeUndefined();
  expect(passwordBoxCount('otp', { maxLength: 3 }, '00')).toBeUndefined();
  expect(passwordBoxCount('otp', { minLength: 4, maxLength: 3 }, '')).toBeUndefined();
  expect(passwordBoxCount(undefined, schema, '')).toBeUndefined();
});
