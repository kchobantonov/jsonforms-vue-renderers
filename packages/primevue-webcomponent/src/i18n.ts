import type { Translator } from '@jsonforms/core';
import get from 'lodash/get';
import memoize from 'lodash/memoize';
import template from 'lodash/template';

export const createTranslator = (
  locale: string,
  translations?: Record<string, unknown>,
): Translator => {
  let messages = translations?.[locale];
  if (!messages && locale.includes('-')) {
    messages = translations?.[locale.slice(0, locale.indexOf('-'))];
  }
  messages ??= translations?.en;

  return ((id: string, fallback?: string, values?: Record<string, unknown>) => {
    const message = messages ? get(messages, id) : fallback;
    if (typeof message !== 'string') return fallback;
    return values ? interpolate(message)(values) : message;
  }) as Translator;
};

const interpolate = memoize((message: string) =>
  template(message, { interpolate: /\${([\s\S]+?)}/g }),
);
