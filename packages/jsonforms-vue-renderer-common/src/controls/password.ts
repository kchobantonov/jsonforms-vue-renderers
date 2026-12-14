import { and, formatIs, isStringControl, optionIs, or } from '@jsonforms/core';

export const isPasswordControl = and(
  isStringControl,
  or(formatIs('password'), optionIs('format', 'password')),
);

export function passwordBoxCount(
  variant: unknown,
  schema: { minLength?: number; maxLength?: number },
  value: unknown,
) {
  const { minLength, maxLength } = schema;
  if (variant !== 'otp' || minLength === undefined || maxLength === undefined) return;
  if (!Number.isInteger(minLength) || !Number.isInteger(maxLength)) return;
  if (minLength < 0 || maxLength <= 0 || minLength > maxLength) return;
  if (typeof value === 'string' && Array.from(value).length > maxLength) return;
  return maxLength;
}
