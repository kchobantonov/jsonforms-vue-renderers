import type { Ajv, FuncKeywordDefinition } from 'ajv';
import keywords from 'ajv-keywords';
import dynamicDefaults, {
  type DynamicDefaultFunc,
} from 'ajv-keywords/dist/definitions/dynamicDefaults.js';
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
const hasOwn = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);

function providerFor(
  provider: Provider,
  providers: Record<string, DynamicDefaultFunc | undefined>,
) {
  const [name, args] =
    typeof provider === 'string' ? [provider, undefined] : [provider.func, provider.args];
  const factory = hasOwn(providers, name) ? providers[name] : undefined;
  if (!factory) throw new Error(`invalid "dynamicDefaults" keyword property value: ${name}`);
  return factory(args);
}

function withTemporalArguments(
  builtin: DynamicDefaultFunc | undefined,
  extended: DynamicDefaultFunc,
): DynamicDefaultFunc {
  return (args) => (Object.keys(args ?? {}).length ? extended : (builtin ?? extended))(args);
}

function computedDefaults(): FuncKeywordDefinition {
  const builtin = dynamicDefaults.DEFAULTS;
  const registry = {
    ...builtin,
    dynamic,
    searchParams,
    datetime: withTemporalArguments(builtin.datetime, datetimeOffset),
    date: withTemporalArguments(builtin.date, dateOffset),
    time: withTemporalArguments(builtin.time, timeOffset),
    dateUnit,
  };
  return {
    ...dynamicDefaults(),
    // Validate the initialized object in the same pass, starting with property counts.
    before: 'maxProperties',
    compile(schema: Record<string, Provider>, _parent, { opts, compositeRule }) {
      if (!opts.useDefaults || compositeRule) return () => true;
      const providers = Object.entries(schema).map(
        ([key, provider]) => [key, providerFor(provider, registry)] as const,
      );
      const replaceEmpty = opts.useDefaults === 'empty';
      return (data: Record<string, unknown>) => {
        for (const [key, provide] of providers) {
          const current = hasOwn(data, key) ? data[key] : undefined;
          if (current !== undefined && !(replaceEmpty && (current === null || current === '')))
            continue;
          const value = provide();
          if (value !== undefined) assignDefault(data, key, value);
        }
        return true;
      };
    },
  };
}

function assignDefault(data: Record<string, unknown>, key: string, value: unknown) {
  if (hasOwn(data, key)) data[key] = value;
  else
    Object.defineProperty(data, key, {
      value,
      enumerable: true,
      configurable: true,
      writable: true,
    });
}

export const ajvKeywords = (ajv: Ajv) => {
  keywords(ajv);

  ajv.removeKeyword('transform');
  ajv.addKeyword(transform());

  ajv.removeKeyword('dynamicDefaults');
  ajv.addKeyword(computedDefaults());
};
