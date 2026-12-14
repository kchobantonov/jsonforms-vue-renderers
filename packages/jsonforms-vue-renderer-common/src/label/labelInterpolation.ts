import { resolveData } from '@jsonforms/core';
import type { InjectionKey, MaybeRefOrGetter } from 'vue';
import { type TemplateSegment } from './interpolate';

export const LabelInterpolationContextKey: InjectionKey<MaybeRefOrGetter<unknown>> = Symbol(
  'jsonforms-label-interpolation-context',
);

export function nearestArrayItemPath(data: unknown, path: string): string | undefined {
  const segments = path.split('.');
  for (let end = segments.length - 1; end >= 0; end--) {
    if (!/^(0|[1-9]\d*)$/.test(segments[end])) continue;
    const parent = resolveData(data, segments.slice(0, end).join('.'));
    if (Array.isArray(parent)) return segments.slice(0, end + 1).join('.');
  }
}

export function nearestArrayItem(data: unknown, path: string) {
  const itemPath = nearestArrayItemPath(data, path);
  return itemPath === undefined ? undefined : resolveData(data, itemPath);
}

const entity = (char: string) => `&#${char.charCodeAt(0)};`;
const markdownSyntax = /[&<>"'\\`*_{}[\]()#+\-.!|~]/g;
const htmlValueDelimiters = /[&<>"'\s=`]/g;

export function escapeLabelMarkdown(
  text: string,
  index: number,
  segments: TemplateSegment[],
  allowHtml: boolean,
) {
  // Preserve ordinary code text. Encode backticks and line breaks supplied by
  // a value so it cannot close an authored code span or fence.
  const previous = segments
    .slice(0, index)
    .map((segment) => (segment.kind === 'literal' ? segment.text : ''))
    .join('');
  let codeTicks = 0;
  for (const match of previous.matchAll(/\\[\s\S]|`+/g)) {
    const value = match[0];
    if (value[0] !== '`') continue;
    if (!codeTicks) codeTicks = value.length;
    else if (value.length === codeTicks) codeTicks = 0;
  }
  if (codeTicks) {
    return text.replace(allowHtml ? htmlValueDelimiters : /[`\r\n]/g, entity);
  }
  return text.replace(allowHtml ? /[&<>"'\\`*_{}[\]()#+\-.!|~\s=]/g : markdownSyntax, entity);
}
