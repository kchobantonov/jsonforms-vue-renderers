import { Resolve, type JsonSchema, type JsonSchema7 } from '@jsonforms/core';

type StringMatch = 'none' | 'some' | 'all';
type ScopedSchema = JsonSchema & Pick<JsonSchema7, 'const'>;

const typeOnlyKeywords = new Set([
  'type',
  '$ref',
  'allOf',
  'anyOf',
  'oneOf',
  'not',
  '$id',
  '$schema',
  '$defs',
  'definitions',
  '$comment',
  'title',
  'description',
  'default',
  'examples',
  'readOnly',
  'writeOnly',
]);

function ownStringMatch(schema: ScopedSchema): StringMatch {
  const { type, const: fixed, enum: values } = schema;
  const types = Array.isArray(type) ? type : [type];
  if (type !== undefined && !types.includes('string')) return 'none';
  if (fixed !== undefined && typeof fixed !== 'string') return 'none';
  if (Array.isArray(values) && !values.some((value) => typeof value === 'string')) return 'none';
  return Object.keys(schema).every((key) => typeOnlyKeywords.has(key)) ? 'all' : 'some';
}

function intersection(matches: StringMatch[]): StringMatch {
  if (matches.includes('none')) return 'none';
  return matches.includes('some') ? 'some' : 'all';
}

function union(matches: StringMatch[]): StringMatch {
  if (matches.includes('all')) return 'all';
  return matches.includes('some') ? 'some' : 'none';
}

function exclusiveUnion(matches: StringMatch[]): StringMatch {
  const possible = matches.filter((match) => match !== 'none');
  if (possible.length < 2) return possible[0] ?? 'none';
  return possible.filter((match) => match === 'all').length >= 2 ? 'none' : 'some';
}

function negate(match: StringMatch): StringMatch {
  if (match === 'all') return 'none';
  return match === 'none' ? 'all' : 'some';
}

export function resolveImageScope(schema: JsonSchema, scope: string, root: JsonSchema) {
  try {
    return Resolve.schema(schema, scope, root);
  } catch {
    return undefined;
  }
}

export function imageScopePermitsString(
  schema: JsonSchema | boolean | undefined,
  root: JsonSchema,
) {
  if (schema === undefined) return false;
  const active = new WeakSet<object>();

  // Classify which strings can match, without validating the current image URL.
  // Unknown value restrictions and recursive references are treated conservatively.
  function match(candidate: ScopedSchema | boolean | undefined): StringMatch {
    if (typeof candidate === 'boolean') return candidate ? 'all' : 'none';
    if (!candidate || active.has(candidate)) return 'some';
    active.add(candidate);
    const result = intersection([ownStringMatch(candidate), ...branchMatches(candidate)]);
    active.delete(candidate);
    return result;
  }

  function branchMatches(candidate: ScopedSchema) {
    const { $ref, allOf, anyOf, oneOf, not } = candidate;
    const constraints: StringMatch[] = [];
    if (typeof $ref === 'string') constraints.push(match(resolveImageScope(root, $ref, root)));
    if (Array.isArray(allOf)) constraints.push(...allOf.map(match));
    if (Array.isArray(anyOf)) constraints.push(union(anyOf.map(match)));
    if (Array.isArray(oneOf)) constraints.push(exclusiveUnion(oneOf.map(match)));
    if (not !== undefined) constraints.push(negate(match(not)));
    return constraints;
  }

  return match(schema) !== 'none';
}
