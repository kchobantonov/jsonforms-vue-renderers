import type { InjectionKey, MaybeRefOrGetter } from 'vue';
import { type TemplateSegment } from './interpolate';

export const LabelInterpolationContextKey: InjectionKey<MaybeRefOrGetter<unknown>> = Symbol(
  'jsonforms-label-interpolation-context',
);

const entity = (char: string) => `&#${char.charCodeAt(0)};`;
const markdownSyntax = /[&<>"'\\`*_{}[\]()#+\-.!|~]/g;
const htmlValueDelimiters = /[&<>"'\s=`]/g;

export function literalTemplateText(segments: readonly TemplateSegment[]) {
  return segments.map((segment) => (segment.kind === 'literal' ? segment.text : '')).join('');
}

export function escapeLabelMarkdown(
  text: string,
  index: number,
  segments: TemplateSegment[],
  allowHtml: boolean,
) {
  // Preserve ordinary code text. Encode backticks and line breaks supplied by
  // a value so it cannot close an authored code span or fence.
  const previous = literalTemplateText(segments.slice(0, index));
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
