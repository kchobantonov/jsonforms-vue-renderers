import dayjs, { type UnitType } from 'dayjs';
import customParsingPlugin from 'dayjs/plugin/customParseFormat';
import durationPlugin from 'dayjs/plugin/duration';
import timezonePlugin from 'dayjs/plugin/timezone'; // dependent on utc plugin
import utcPlugin from 'dayjs/plugin/utc';
import { allowsValidatorScript, reportProviderIssue } from './validatorPolicy';

// required for the custom save formats in the date, time and date-time pickers
dayjs.extend(customParsingPlugin);
dayjs.extend(utcPlugin);
dayjs.extend(timezonePlugin);
dayjs.extend(durationPlugin);

type Provider = (input: Record<string, unknown>) => unknown;

function runSynchronousProvider(evaluate: Provider, args: Record<string, unknown>) {
  const result = evaluate(args);
  if (!(result instanceof Promise)) return result;
  void result.catch(() => undefined);
  throw new Error('The dynamic default must return a value synchronously.');
}

export const dynamic = (args: Record<string, unknown> | undefined) => {
  let evaluate: Provider | undefined;
  return () => {
    if (!allowsValidatorScript()) {
      reportProviderIssue(
        'validator.scriptDisabled',
        'Enable jsonformsExtended.security.allowScriptEvaluation to run trusted computed defaults.',
      );
      return;
    }
    try {
      const source = args?.func;
      if (!args || typeof source !== 'string' || !source.trim())
        throw new Error('The dynamic default requires a function expression.');
      evaluate ??= new Function('args', `return (${source}\n)(args);`) as Provider;
      return runSynchronousProvider(evaluate, args);
    } catch (error) {
      reportProviderIssue(
        'validator.providerFailed',
        error instanceof Error ? error.message : String(error),
      );
    }
  };
};

type ProviderArgs = Record<string, unknown> | undefined;

function stringArg(args: ProviderArgs, key: string) {
  const value = args?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

export const searchParams = (args: ProviderArgs) => {
  const name = stringArg(args, 'param');
  return () => {
    if (typeof window === 'undefined') {
      reportProviderIssue(
        'validator.providerUnavailable',
        'The searchParams computed default requires a browser URL.',
      );
      return;
    }
    if (!name) return;
    const url = new URL(window.location.href);
    const queryValue = url.searchParams.get(name);
    if (queryValue !== null) return queryValue;
    const start = url.hash.indexOf('?');
    if (start >= 0) return new URLSearchParams(url.hash.slice(start + 1)).get(name) ?? undefined;
  };
};

function temporal(defaultFormat: string) {
  return (args: ProviderArgs) => () => {
    const date = nowOffset(args);
    return date.isValid()
      ? date.local().format(stringArg(args, 'format') ?? defaultFormat)
      : undefined;
  };
}

export const datetimeOffset = temporal('YYYY-MM-DDTHH:mm:ss.SSS');
export const timeOffset = temporal('HH:mm:ss.SSS');
export const dateOffset = temporal('YYYY-MM-DD');

export const dateUnit = (args: ProviderArgs) => () => {
  const date = nowOffset(args);
  const unit = (stringArg(args, 'unit') ?? 'millisecond') as UnitType;
  return date.isValid() ? date.local().get(unit) : undefined;
};

function nowOffset(args: ProviderArgs) {
  const supplied = stringArg(args, 'date');
  const date = dayjs(supplied === 'now' ? undefined : supplied);
  const duration = stringArg(args, 'duration');
  if (!date.isValid() || !duration) return date;
  const offset = dayjs.duration(duration);
  const operation = stringArg(args, 'op');
  return operation === 'subtract' || operation === 'substract'
    ? date.subtract(offset)
    : date.add(offset);
}
