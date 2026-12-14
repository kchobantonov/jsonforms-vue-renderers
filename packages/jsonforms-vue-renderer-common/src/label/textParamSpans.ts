import { h } from 'vue';

export interface TextParamSubstitution {
  name: string;
  start: number;
  end: number;
}
interface TextParamPart {
  text: string;
  name?: string;
}
export function textParamSpansEnabled(
  options: Record<string, unknown> | undefined,
  config: unknown,
): boolean {
  const host = config as
    | { jsonformsExtended?: { markup?: { textParamSpans?: unknown } } }
    | undefined;
  const local = options?.textParamSpans;
  return typeof local === 'boolean'
    ? local
    : host?.jsonformsExtended?.markup?.textParamSpans === true;
}
function splitTextParamSpans(
  text: string,
  substitutions?: readonly TextParamSubstitution[],
): TextParamPart[] {
  if (!substitutions?.length) return [{ text }];
  const parts: TextParamPart[] = [];
  let offset = 0;
  for (const { name, start, end } of substitutions) {
    if (start > offset) parts.push({ text: text.slice(offset, start) });
    parts.push({ text: text.slice(start, end), name });
    offset = end;
  }
  if (offset < text.length) parts.push({ text: text.slice(offset) });
  return parts;
}

export function textParamNodes(text: string, substitutions?: readonly TextParamSubstitution[]) {
  return splitTextParamSpans(text, substitutions).map(({ name, text }) =>
    name ? h('span', { 'data-text-param': name }, text) : text,
  );
}
