import {
  Resolve,
  toDataPathSegments,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import type { Ajv, ValidateFunction } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import { isolateValueSchema } from '../objects/isolatedSchema';

type SchemaNode = {
  $ref?: string;
  properties?: Record<string, JsonSchema | boolean>;
  required?: string[];
  allOf?: SchemaNode[];
  if?: JsonSchema | boolean;
  then?: SchemaNode;
  else?: SchemaNode;
  dependencies?: Record<string, SchemaNode | string[]>;
};

type Diagnostic = 'conditional.referenceFailed' | 'conditional.evaluationFailed';
export interface ConditionalProjection {
  schema: JsonSchema;
  known: ReadonlySet<string>;
  diagnostics: Diagnostic[];
}

const owns = (value: object, name: string) => Object.prototype.hasOwnProperty.call(value, name);
const plans = new WeakMap<JsonSchema, WeakMap<JsonSchema, ConditionalPlan>>();
const validators = new WeakMap<Ajv, WeakMap<JsonSchema, WeakMap<JsonSchema, ValidateFunction>>>();
const originalSchemas = new WeakMap<JsonSchema, JsonSchema>();

export function isWholeValueControl(ui: UISchemaElement) {
  return ui.type === 'Control' && (ui as { scope?: string }).scope === '#';
}

export function conditionalSchemaFor(ui: UISchemaElement, schema: JsonSchema) {
  return isWholeValueControl(ui) ? (originalSchemas.get(schema) ?? schema) : schema;
}

function resolveReference(schema: SchemaNode, root: JsonSchema, failed: () => void): unknown {
  if (!schema.$ref) return;
  try {
    const resolved = Resolve.schema(root, schema.$ref, root);
    if (resolved !== undefined) return resolved;
  } catch {
    // Treat unresolved and invalid references alike at the authoring boundary.
  }
  failed();
}

function hasConditionalBranch(node: SchemaNode): node is SchemaNode & { if: JsonSchema | boolean } {
  return node.if !== undefined && (node.then !== undefined || node.else !== undefined);
}

function declaresFields(node: SchemaNode, inAllOf: boolean) {
  return (
    hasConditionalBranch(node) ||
    Object.keys(node.dependencies ?? {}).length > 0 ||
    (inAllOf && (Object.keys(node.properties ?? {}).length > 0 || !!node.required?.length))
  );
}

type Contribution = SchemaNode | string[];
type Dependency = { name: string; target: PlanNode | string[] };
type Branch = {
  condition: JsonSchema | boolean;
  whenTrue?: PlanNode;
  whenFalse?: PlanNode;
};
type PlanNode = {
  fields: SchemaNode;
  inherited: PlanNode[];
  branch?: Branch;
  dependencies: Dependency[];
};
type ConditionalPlan = {
  tree?: PlanNode;
  known: ReadonlySet<string>;
  diagnostics: Diagnostic[];
  hasFields: boolean;
};

function buildPlan(schema: JsonSchema, root: JsonSchema): ConditionalPlan {
  const known = new Set<string>();
  const diagnostics = new Set<Diagnostic>();
  const ancestry = new Set<object>();
  let hasFields = false;

  function buildBranch(node: SchemaNode): Branch | undefined {
    if (!hasConditionalBranch(node)) return;
    return {
      condition: node.if,
      whenTrue: visit(node.then, false),
      whenFalse: visit(node.else, false),
    };
  }

  function buildDependencies(node: SchemaNode): Dependency[] {
    const dependencies: Dependency[] = [];
    for (const [name, value] of Object.entries(node.dependencies ?? {})) {
      const target = Array.isArray(value) ? value : visit(value, false);
      if (target) dependencies.push({ name, target });
    }
    return dependencies;
  }

  function visit(value: unknown, inAllOf: boolean): PlanNode | undefined {
    if (!value || typeof value !== 'object' || ancestry.has(value)) return;
    ancestry.add(value);
    const fields = value as SchemaNode;
    hasFields ||= declaresFields(fields, inAllOf);
    Object.keys(fields.properties ?? {}).forEach((name) => known.add(name));
    const referenced = resolveReference(fields, root, () =>
      diagnostics.add('conditional.referenceFailed'),
    );
    const inherited = [
      visit(referenced, inAllOf),
      ...(fields.allOf ?? []).map((part) => visit(part, true)),
    ].filter((part) => part !== undefined);
    const branch = buildBranch(fields);
    const dependencies = buildDependencies(fields);
    ancestry.delete(value);
    return { fields, inherited, branch, dependencies };
  }

  const tree = visit(schema, false);
  return {
    tree,
    known,
    diagnostics: [...diagnostics],
    hasFields: hasFields || diagnostics.size > 0,
  };
}

function conditionalPlan(schema: JsonSchema, root: JsonSchema): ConditionalPlan {
  let entries = plans.get(root);
  if (!entries) plans.set(root, (entries = new WeakMap()));
  let plan = entries.get(schema);
  if (!plan) {
    plan = buildPlan(schema, root);
    entries.set(schema, plan);
  }
  return plan;
}

export function hasConditionalFields(schema: JsonSchema, root: JsonSchema): boolean {
  return conditionalPlan(schema, root).hasFields;
}

function evaluate(
  condition: JsonSchema | boolean,
  root: JsonSchema,
  ajv: Ajv,
  data: unknown,
): boolean {
  if (typeof condition === 'boolean') return condition;
  let roots = validators.get(ajv);
  if (!roots) validators.set(ajv, (roots = new WeakMap()));
  let conditions = roots.get(root);
  if (!conditions) roots.set(root, (conditions = new WeakMap()));
  let validate = conditions.get(condition);
  if (!validate) {
    validate = ajv.compile(isolateValueSchema(condition, root));
    conditions.set(condition, validate);
  }
  return Boolean(validate(cloneDeep(data)));
}

function collectContributions(plan: ConditionalPlan, root: JsonSchema, ajv: Ajv, data: unknown) {
  const contributions: Contribution[] = [];
  const diagnostics = new Set(plan.diagnostics);

  function visitBranch(branch: Branch | undefined) {
    if (!branch) return;
    let matches: boolean;
    try {
      matches = evaluate(branch.condition, root, ajv, data);
    } catch {
      diagnostics.add('conditional.evaluationFailed');
      return;
    }
    visit(matches ? branch.whenTrue : branch.whenFalse);
  }

  function visitDependencies(dependencies: Dependency[]) {
    if (data === null || typeof data !== 'object') return;
    for (const { name, target } of dependencies) {
      if (!owns(data, name)) continue;
      if (Array.isArray(target)) contributions.push(target);
      else visit(target);
    }
  }

  function visit(node: PlanNode | undefined) {
    if (!node) return;
    contributions.push(node.fields);
    node.inherited.forEach(visit);
    visitBranch(node.branch);
    visitDependencies(node.dependencies);
  }

  visit(plan.tree);
  return { contributions, diagnostics: [...diagnostics] };
}

function mergeProperty(previous: JsonSchema | boolean | undefined, next: JsonSchema | boolean) {
  if (previous === undefined) return next;
  return {
    ...(typeof previous === 'object' ? previous : {}),
    ...(typeof next === 'object' ? next : {}),
    allOf: [previous, next],
  } as JsonSchema;
}

function project(
  schema: JsonSchema,
  contributions: Contribution[],
  known: ReadonlySet<string>,
  diagnostics: Diagnostic[],
) {
  const required = new Set<string>();
  const properties: Record<string, JsonSchema | boolean> = Object.create(null);
  for (const node of contributions) {
    if (Array.isArray(node)) {
      node.forEach((name) => required.add(name));
      continue;
    }
    for (const [name, property] of Object.entries(node.properties ?? {})) {
      properties[name] = mergeProperty(properties[name], property);
    }
    node.required?.forEach((name) => required.add(name));
  }
  const presentation = { ...schema, properties, required: [...required] } as JsonSchema &
    SchemaNode;
  for (const key of ['$ref', 'if', 'then', 'else', 'dependencies', 'allOf'] as const)
    delete presentation[key];
  originalSchemas.set(presentation, schema);
  return { schema: presentation, known, diagnostics };
}

export function createConditionalProjector() {
  let previous:
    | {
        plan: ConditionalPlan;
        contributions: Contribution[];
        result: ConditionalProjection;
      }
    | undefined;
  return (schema: JsonSchema, root: JsonSchema, ajv: Ajv, data: unknown): ConditionalProjection => {
    const plan = conditionalPlan(schema, root);
    const { contributions, diagnostics } = collectContributions(plan, root, ajv, data);
    const before = previous;
    if (
      before?.plan === plan &&
      contributions.length === before.contributions.length &&
      diagnostics.join() === before.result.diagnostics.join() &&
      contributions.every((node, index) => node === before.contributions[index])
    )
      return before.result;
    const result = project(schema, contributions, plan.known, diagnostics);
    previous = { plan, contributions, result };
    return result;
  };
}

export function conditionalFieldActive(ui: UISchemaElement, projection?: ConditionalProjection) {
  if (!projection || ui.type !== 'Control') return true;
  const scope = (ui as { scope?: string }).scope;
  if (!scope?.startsWith('#/properties/')) return true;
  const [name] = toDataPathSegments(scope);
  return !projection.known.has(name) || owns(projection.schema.properties ?? {}, name);
}

const ordinaryLayouts = new Set([
  'VerticalLayout',
  'HorizontalLayout',
  'Group',
  'Categorization',
  'Category',
  'SplitLayout',
  'HorizontalSplitLayout',
  'VerticalSplitLayout',
]);
export const isConditionalLayout = (ui: UISchemaElement) => ordinaryLayouts.has(ui.type);

type WithChildren = UISchemaElement & { elements?: UISchemaElement[] };
const filtered = new WeakMap<ConditionalProjection, WeakMap<UISchemaElement, UISchemaElement>>();
const authoredPositions = new WeakMap<UISchemaElement[], number[]>();
const authoredChildren = new WeakMap<UISchemaElement[], UISchemaElement[]>();

export function authoredLayoutChildren(elements: UISchemaElement[]) {
  return authoredChildren.get(elements) ?? elements;
}

export function conditionalChildIndex(elements: UISchemaElement[], index: number) {
  return authoredPositions.get(elements)?.[index] ?? index;
}

export function setGeneratedConditionalPositions(
  elements: UISchemaElement[],
  projection: ConditionalProjection,
) {
  const positions = new Map([...projection.known].map((name, index) => [name, index]));
  authoredPositions.set(
    elements,
    elements.map((element, index) => {
      const [name] = toDataPathSegments((element as { scope?: string }).scope ?? '');
      return positions.get(name) ?? positions.size + index;
    }),
  );
}

/** Preserve containers and rules and leave template address lists and Control details authored. */
export function projectConditionalLayout(
  layout: UISchemaElement,
  projection: ConditionalProjection | undefined,
): UISchemaElement {
  if (!projection || !isConditionalLayout(layout)) return layout;
  const { elements } = layout as WithChildren;
  if (!Array.isArray(elements)) return layout;
  let cache = filtered.get(projection);
  if (!cache) filtered.set(projection, (cache = new WeakMap()));
  const cached = cache.get(layout);
  if (cached) return cached;
  const positions: number[] = [];
  const children = elements.flatMap((element, index) => {
    if (!conditionalFieldActive(element, projection)) return [];
    positions.push(conditionalChildIndex(elements, index));
    return [projectConditionalLayout(element, projection)];
  });
  if (
    children.length === elements.length &&
    children.every((element, index) => element === elements[index])
  )
    return layout;
  const presentation = { ...layout, elements: children };
  authoredPositions.set(children, positions);
  authoredChildren.set(children, authoredLayoutChildren(elements));
  cache.set(layout, presentation);
  return presentation;
}
