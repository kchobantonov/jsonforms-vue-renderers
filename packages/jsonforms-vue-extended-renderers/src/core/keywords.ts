import type { Ajv, FuncKeywordDefinition } from 'ajv';
import keywords from 'ajv-keywords';
import dynamicDefaults from 'ajv-keywords/dist/definitions/dynamicDefaults.js';
import transform from './transform';

import {
  dateOffset,
  datetimeOffset,
  dateUnit,
  dynamic,
  searchParams,
  timeOffset,
} from './dynamicDefaults';

type Provider = string | { func: string; args: Record<string, unknown> };

function providerFor(provider: Provider) {
  const [name, args] =
    typeof provider === 'string' ? [provider, undefined] : [provider.func, provider.args];
  if (name === 'dynamic') return dynamic(args);
  const factory = Object.prototype.hasOwnProperty.call(dynamicDefaults.DEFAULTS, name)
    ? dynamicDefaults.DEFAULTS[name]
    : undefined;
  if (!factory) throw new Error(`invalid "dynamicDefaults" keyword property value: ${name}`);
  return factory(args);
}

function computedDefaults(): FuncKeywordDefinition {
  return {
    ...dynamicDefaults(),
    compile(schema: Record<string, Provider>, _parent, { opts, compositeRule }) {
      if (!opts.useDefaults || compositeRule) return () => true;
      const providers = Object.entries(schema).map(
        ([key, provider]) => [key, providerFor(provider)] as const,
      );
      const replaceEmpty = opts.useDefaults === 'empty';
      return (data: Record<string, unknown>) => {
        for (const [key, provide] of providers) {
          const current = data[key];
          if (current !== undefined && !(replaceEmpty && (current === null || current === '')))
            continue;
          const value = provide();
          if (value !== undefined) data[key] = value;
        }
        return true;
      };
    },
  };
}

export const ajvKeywords = (ajv: Ajv) => {
  keywords(ajv);

  ajv.removeKeyword('transform');
  ajv.addKeyword(transform());

  Object.assign(dynamicDefaults.DEFAULTS, {
    searchParams,
    datetime: datetimeOffset,
    date: dateOffset,
    time: timeOffset,
    dateUnit,
  });
  ajv.removeKeyword('dynamicDefaults');
  ajv.addKeyword(computedDefaults());
};
