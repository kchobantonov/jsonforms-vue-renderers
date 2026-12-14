const JSONFORMS_EXTENDED_CONFIG_KEY = 'jsonformsExtended';

/**
 * The template grammar, and what an expression is allowed to see.
 *
 * Deliberately free of any CEL import. Splitting a template is pure string
 * work, and doing it here means two things: the grammar can be tested without
 * the evaluator, and a label whose text turns out to contain **no**
 * placeholders never downloads one.
 */

/** One piece of a split template. */
export type TemplateSegment =
  | { kind: 'literal'; text: string }
  | { kind: 'expression'; source: string };

function quotedEnd(text: string, start: number) {
  const quote = text[start];
  const triple = quote.repeat(3);
  const delimiter = text.startsWith(triple, start) ? triple : quote;
  const raw = /(?:^|[^\w])(?:r|rb|br)$/i.test(text.slice(Math.max(0, start - 3), start));
  for (let cursor = start + delimiter.length; cursor < text.length; cursor++) {
    if (!raw && text[cursor] === '\\') cursor++;
    else if (text.startsWith(delimiter, cursor)) return cursor + delimiter.length;
  }
  return -1;
}

function expressionEnd(text: string, start: number) {
  const tokens = /[{}"']/g;
  tokens.lastIndex = start;
  let depth = 1;
  for (let match = tokens.exec(text); match; match = tokens.exec(text)) {
    switch (match[0]) {
      case '{':
        depth += 1;
        break;
      case '}':
        if (--depth === 0) return match.index;
        break;
      case '"':
      case "'": {
        const end = quotedEnd(text, match.index);
        if (end === -1) return end;
        tokens.lastIndex = end;
      }
    }
  }
  return -1;
}

/** A single brace opens a CEL expression. Doubled braces are literal text. */
export function splitTemplate(text: string): TemplateSegment[] {
  const markers = /{{|}}|{/g;
  const segments: TemplateSegment[] = [];
  let literal = '';
  let cursor = 0;
  for (let match = markers.exec(text); match; match = markers.exec(text)) {
    literal += text.slice(cursor, match.index);
    cursor = match.index;
    if (match[0].length === 2) {
      literal += match[0][0];
      cursor += 2;
      continue;
    }
    const end = expressionEnd(text, cursor + 1);
    if (end === -1) break;
    if (literal) segments.push({ kind: 'literal', text: literal });
    segments.push({ kind: 'expression', source: text.slice(cursor + 1, end) });
    literal = '';
    cursor = end + 1;
    markers.lastIndex = cursor;
  }
  literal += text.slice(cursor);
  if (literal) segments.push({ kind: 'literal', text: literal });
  return segments;
}

/** Whether a split template has anything to evaluate. */
export const hasExpressions = (segments: TemplateSegment[]): boolean =>
  segments.some((segment) => segment.kind === 'expression');

// ------------------------------------------------------------- the scope

const namespaced = (config: unknown): Record<string, unknown> | undefined =>
  (config as Record<string, unknown> | undefined)?.[JSONFORMS_EXTENDED_CONFIG_KEY] as
    | Record<string, unknown>
    | undefined;

/**
 * Whether the host permits an expression to read the form's data.
 *
 * Section 12's gate, and it defaults **closed** like the others - unlike the
 * Markdown gate, which opens a parser rather than a reader. What this opens
 * is exactly what section 11 calls dynamic resolution: values out of the
 * form's data and the host's context, into the UI.
 */
export const dynamicValuesEnabled = (config: unknown): boolean =>
  (namespaced(config)?.['dynamicValues'] as Record<string, unknown> | undefined)?.['enabled'] ===
  true;

interface NamespaceScopeInput {
  data?: unknown;
  item?: unknown;
  locale?: string;
  config?: unknown;
  context?: unknown;
  dynamicAllowed: boolean;
}

/**
 * What a **`textParams` value** may reference.
 *
 * This is the only place the form's data is reachable. A parameter's value is
 * the right-hand side of a declaration the author wrote in the UI schema, and
 * the UI schema is where knowledge of the data model belongs.
 *
 * The four namespaces appear only when the gate is open, so a parameter that
 * reaches for `data` while it is shut fails with an unknown identifier rather
 * than quietly resolving.
 */
export const buildNamespaceScope = (input: NamespaceScopeInput): Record<string, unknown> => {
  const scope: Record<string, unknown> = { locale: input.locale ?? 'en' };
  if (input.dynamicAllowed) {
    scope.data = input.data ?? {};
    Object.defineProperty(scope, 'item', {
      enumerable: true,
      get: () => input.item,
    });
    scope.config = input.config ?? {};
    scope.context = input.context ?? {};
  }
  return scope;
};
