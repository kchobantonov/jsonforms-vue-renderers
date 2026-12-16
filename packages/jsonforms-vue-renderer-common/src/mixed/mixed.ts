import {
  Paths,
  Resolve,
  createAjv,
  createControlElement,
  defaultErrorTranslator,
  defaultTranslator,
  findUISchema,
  getCombinedErrorMessage,
  isControl,
  resolveSchema as resolveCoreSchema,
  type ControlElement,
  type JsonFormsRendererRegistryEntry,
  type JsonFormsUISchemaRegistryEntry,
  type JsonSchema,
  type JsonSchema7,
  type Scopable,
  type TesterContext,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import type { Ajv, ErrorObject } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import {
  computed,
  inject,
  nextTick,
  onScopeDispose,
  provide,
  ref,
  shallowRef,
  toRaw,
  watch,
  watchEffect,
  type ComputedRef,
  type InjectionKey,
} from 'vue';

import { hasNestedContent, needsDestructiveConfirmation } from '../interaction/confirmation';
import { usePendingEdits } from '../interaction/pendingEdits';
import { containsRemovalGuard } from '../collections/containsRemoval';
import {
  additionalPropertyEditorSchema,
  additionalPropertyNameError,
  createPropertyNameValidator,
  intersectValueSchemas,
  ownsProperty,
  propertyValueConstraints,
  requiresLiteralEditor,
} from '../objects/additionalPropertySchema';
import { isUnrestrictedSchema } from '../objects/inferredSchema';
import { hasSchemaKeyword, localSchemaAt } from '../objects/schemaConjunction';
import { isSchemaObject } from '../objects/schemaChildren';
import { ownKey, readSegments, replaceAtSegments } from '../objects/literalData';
import { preserveDetailGeneration } from '../composition/editorDetail';
import { useCollapsedOption } from '../layout/collapseOptions';
import { retainedValueOnClear } from './mixedTreeValue';
import { positionalArrayDefinition, type TupleValueSchema } from '../tuple/tupleSchema';
import { propertyNameErrors } from '../validation/containerValidation';

export type JsonDataType =
  | 'array'
  | 'boolean'
  | 'integer'
  | 'null'
  | 'number'
  | 'object'
  | 'string';

export interface SchemaRenderInfo {
  schema: JsonSchema;
  resolvedSchema: JsonSchema;
  uischema: UISchemaElement;
  label: string;
  path: string;
}

export interface MixedTreeNodeControl {
  id: string;
  schema: JsonSchema;
  uischema: UISchemaElement;
  path: string;
  label: string;
  required: boolean;
  enabled: boolean;
  readonly: boolean;
}

export interface MixedTreeNode {
  segments: string[];
  schemaFragments?: JsonSchema[];
  needsIsolatedEditor: boolean;
  isArrayItem: boolean;
  isDynamicProperty?: boolean;
  data: unknown;
  nodeId: string;
  title: string;
  jsonType: JsonDataType;
  label: string;
  canRename: boolean;
  canDelete: boolean;
  control: MixedTreeNodeControl;
  children?: MixedTreeNode[];
}

export interface MixedTreeRow {
  node: MixedTreeNode;
  depth: number;
}

export interface MixedTreeBreadcrumb {
  id: string;
  segments: string[];
  label: string;
  rootType?: 'object' | 'array';
}

export interface MixedTreeNavigationContext {
  active?: () => boolean;
  selectedDetailPath?: () => string | undefined;
  selectedDetailRegistryTarget?: () => { schema: JsonSchema; path: string } | undefined;
  selectPath: (path: string) => void;
}

export const MixedTreeNavigationContextSymbol: InjectionKey<MixedTreeNavigationContext> =
  Symbol.for('jsonforms-vue:MixedRendererNavigationContext');

const jsonDataTypes: JsonDataType[] = [
  'array',
  'boolean',
  'integer',
  'null',
  'number',
  'object',
  'string',
];

export const isMixedValueSchema = (schema: JsonSchema | undefined) =>
  isUnrestrictedSchema(schema) || Array.isArray(schema?.type);

export const isMixedControl = (
  uischema: UISchemaElement,
  schema: JsonSchema,
  context: TesterContext,
) => {
  if (!isControl(uischema)) {
    return isDefaultGeneratedUiSchema(uischema) && isMixedValueSchema(schema);
  }
  const scope = (uischema as UISchemaElement & Scopable).scope;
  // Core returns undefined when resolving an empty schema at the current value.
  const resolved = scope ? resolveCoreSchema(schema, scope, context.rootSchema) : schema;
  const valueSchema = resolved ?? (scope === '#' ? schema : undefined);
  return isMixedValueSchema(valueSchema);
};

export const createMixedRendererEntry = (
  renderer: JsonFormsRendererRegistryEntry['renderer'],
  rankWith: (rank: number, tester: typeof isMixedControl) => any,
): JsonFormsRendererRegistryEntry => ({
  renderer,
  tester: rankWith(20, isMixedControl),
});

export const resolveMixedSchema = (schema: JsonSchema, rootSchema: JsonSchema): JsonSchema => {
  if (typeof schema?.$ref === 'string') {
    return Resolve.schema(rootSchema, schema.$ref, rootSchema) ?? schema;
  }
  return schema;
};

/** Follow conjunctions at this value. Alternative branches need their own selection policy. */
function conjunctiveSchemas(schema: JsonSchema, root: JsonSchema, validator?: Ajv): JsonSchema[] {
  const seen = new Set<JsonSchema>();
  const fragments: JsonSchema[] = [];
  function visit(current: JsonSchema) {
    if (!current || typeof current !== 'object' || seen.has(current)) return;
    seen.add(current);
    const resolved = resolveMixedSchema(current, root);
    if (resolved !== current) visit(resolved);
    if (current.$ref && validator?.opts.ignoreKeywordsWithRef) return;
    fragments.push(current);
    current.allOf?.forEach(visit);
  }
  visit(schema);
  return fragments;
}

export const getJsonDataType = (value: unknown): JsonDataType | null => {
  if (typeof value === 'string') {
    return 'string';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'number';
  }
  if (typeof value === 'boolean') {
    return 'boolean';
  }
  if (Array.isArray(value)) {
    return 'array';
  }
  if (value === null) {
    return 'null';
  }
  if (typeof value === 'object') {
    return 'object';
  }

  return null;
};

export const isNumericEditorType = (type: unknown): type is 'integer' | 'number' =>
  type === 'integer' || type === 'number';

export const getSchemaTypesAsArray = (schema: JsonSchema): JsonDataType[] => {
  if (typeof schema.type === 'string') {
    return [schema.type as JsonDataType];
  }

  if (Array.isArray(schema.type)) {
    return schema.type as JsonDataType[];
  }

  if (Array.isArray(schema.enum)) {
    const enumTypes = new Set(schema.enum.map((value) => getJsonDataType(value)));
    if (!enumTypes.has(null)) {
      return Array.from(enumTypes).filter(Boolean) as JsonDataType[];
    }
  }

  return jsonDataTypes;
};

export const schemaSupportsDataType = (
  schemaType: JsonSchema['type'] | undefined,
  dataType: JsonDataType | null,
) => {
  if (!dataType || typeof schemaType !== 'string') {
    return false;
  }

  return schemaType === dataType || (schemaType === 'number' && dataType === 'integer');
};

function mixedControlLocation(
  parentSchema: JsonSchema,
  authoredSchema: JsonSchema,
  resolvedSchema: JsonSchema,
  rootSchema: JsonSchema,
  control: ControlElement,
  path: string,
) {
  const { scope } = control;
  if (!scope || scope === '#') return;
  const keys = scope
    .replace(/^#?\//, '')
    .split('/')
    .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
  const scopedSchema = readSegments(parentSchema, keys) as JsonSchema | undefined;
  if (scopedSchema === undefined) return;
  if (
    !isEqual(scopedSchema, authoredSchema) &&
    !isEqual(resolveMixedSchema(scopedSchema, rootSchema), resolvedSchema)
  )
    return;
  const scopedPathLength = Paths.fromScoped(control).split('.').length;
  return {
    keys,
    scope,
    path: path.split('.').slice(0, -scopedPathLength).join('.'),
  };
}

export const createMixedRenderInfos = (
  parentSchema: JsonSchema,
  schema: JsonSchema,
  rootSchema: JsonSchema,
  control: ControlElement,
  path: string,
  uischemas: JsonFormsUISchemaRegistryEntry[],
  registryTarget?: { schema: JsonSchema; path: string },
): SchemaRenderInfo[] => {
  const registryPath = registryTarget?.path ?? path;
  const schemaForRegistry = (type: JsonSchema['type'], dispatchSchema: JsonSchema) =>
    registryTarget ? { ...registryTarget.schema, type } : dispatchSchema;
  const resolvedInputSchema =
    (schema as unknown) === true
      ? ({ type: jsonDataTypes } as JsonSchema)
      : resolveMixedSchema(schema, rootSchema);
  const schemas =
    typeof resolvedInputSchema.type === 'string'
      ? [resolvedInputSchema]
      : getSchemaTypesAsArray(resolvedInputSchema).map((type) => ({
          ...resolvedInputSchema,
          type,
          default:
            resolvedInputSchema.default !== undefined &&
            schemaSupportsDataType(type, getJsonDataType(resolvedInputSchema.default))
              ? resolvedInputSchema.default
              : undefined,
        }));

  const location = mixedControlLocation(
    parentSchema,
    schema,
    resolvedInputSchema,
    rootSchema,
    control,
    path,
  );
  return schemas.map((resolvedSchema) => {
    const normalizedSchema = normalizeMixedSchema(resolvedSchema, rootSchema);
    const schemaForType = cleanSchema(cloneDeep(normalizedSchema));
    omitInapplicableConjuncts(schemaForType, rootSchema);
    narrowMixedAlternatives(schemaForType, resolvedSchema, rootSchema);
    return {
      ...branchDetail(schemaForType),
      resolvedSchema: schemaForType,
      label: `${normalizedSchema.type}`,
    };
  });

  function branchDetail(schemaForType: JsonSchema) {
    const dispatchSchema = location
      ? (replaceAtSegments(cloneDeep(parentSchema), location.keys, schemaForType) as JsonSchema)
      : schemaForType;
    const detailsForSchema = control.options?.[`${schemaForType.type}-detail`];
    const schemaControl = detailsForSchema
      ? {
          ...control,
          options: { ...control.options, detail: detailsForSchema },
        }
      : control;

    const fallback = preserveDetailGeneration(
      createControlElement(location?.scope ?? '#'),
      schemaControl.options?.detail,
    );
    const uischema = findUISchema(
      uischemas,
      schemaForRegistry(schemaForType.type, dispatchSchema),
      control.scope,
      registryPath,
      () => fallback,
      schemaControl,
      rootSchema,
    );

    const ui = mixedCompositionUiSchema(uischema, control, schemaForType);
    if (uischema === fallback && location) {
      return { schema: dispatchSchema, uischema: ui, path: location.path };
    }
    return { schema: schemaForType, uischema: ui, path };
  }
};

function narrowMixedAlternatives(schema: JsonSchema, authored: JsonSchema, root: JsonSchema) {
  if (typeof schema.type !== 'string') return;
  const type = schema.type as JsonDataType;
  for (const keyword of ['anyOf', 'oneOf'] as const) {
    const alternatives = authored[keyword];
    if (!alternatives?.length) continue;
    const applicable = alternatives.filter((branch) => {
      if ((branch as unknown) === false) return false;
      let resolved: JsonSchema;
      try {
        resolved = resolveMixedSchema(branch, root);
      } catch {
        return true;
      }
      if (!resolved?.type) return true;
      const types = Array.isArray(resolved.type) ? resolved.type : [resolved.type];
      return types.some(
        (candidate) =>
          schemaSupportsDataType(candidate, type) || (type === 'number' && candidate === 'integer'),
      );
    });
    // Preserve authored branch identity so feedback validators survive edits.
    schema[keyword] = applicable.length ? (applicable as typeof alternatives) : alternatives;
  }
}

function mixedCompositionUiSchema(
  ui: UISchemaElement,
  control: ControlElement,
  schema: JsonSchema,
) {
  if (!isControl(ui) || (!schema.anyOf?.length && !schema.oneOf?.length)) return ui;
  const { validateActiveBranch, variant, format } = control.options ?? {};
  const options = {
    validateActiveBranch,
    ...(variant === 'tab' ? { variant } : {}),
    ...(['tabs', 'cards'].includes(format) ? { format } : {}),
    ...ui.options,
  };
  return { ...ui, options };
}

export function mixedTreeDetail(node: MixedTreeNode | undefined, branch?: SchemaRenderInfo) {
  if (!node) return undefined;
  if (!branch || node.segments.length) return node.control;
  return { ...node.control, schema: branch.schema, uischema: branch.uischema, path: branch.path };
}

export const toMixedTreeNodeId = (path: string) => (path ? `$path:${path}` : '$root');

const treeNodeId = (rootPath: string, segments: string[]) =>
  segments.some(requiresLiteralEditor)
    ? `$segments:${JSON.stringify([rootPath, ...segments])}`
    : toMixedTreeNodeId([rootPath, ...segments].filter(Boolean).join('.'));

export function mixedTreeArrayTargets(value: unknown, segments: string[]): unknown[] {
  return mixedTreeArrayTargetEntries(value, segments).map(({ identity }) => identity);
}

export function mixedTreeArrayTargetEntries(value: unknown, segments: string[]) {
  const targets: { depth: number; identity: unknown }[] = [];
  for (const [index, key] of segments.entries()) {
    const child = ownKey(value, key);
    if (Array.isArray(value)) {
      // Only a unique object reference can identify the same occurrence after
      // an external array replacement.
      const unique =
        child !== null &&
        typeof child === 'object' &&
        value.indexOf(child) === value.lastIndexOf(child);
      targets.push({ depth: index + 1, identity: toRaw(unique ? child : value) });
    }
    value = child;
  }
  return targets;
}

export const buildMixedTreeFromData = (
  data: unknown,
  schema: JsonSchema,
  rootSchema: JsonSchema,
  path: string,
  label: string,
  enabled: boolean,
  readonly: boolean,
  showPrimitives: boolean,
  restrict = true,
  validator?: Ajv,
): MixedTreeNode[] => {
  const type = getJsonDataType(data);
  if (type !== 'object' && type !== 'array') return [];

  function nodeFor(
    value: unknown,
    authoredSchema: JsonSchema,
    segments: string[],
    title: string,
    inheritedReadonly: boolean,
    allowRename = false,
    allowDelete = false,
    retainedSlot?: 'array-item' | 'dynamic-property',
  ): MixedTreeNode {
    const currentSchema = resolveMixedSchema(authoredSchema, rootSchema);
    const fragments = conjunctiveSchemas(authoredSchema, rootSchema, validator);
    const jsonType = getJsonDataType(value) ?? getSchemaDefaultType(currentSchema);
    const locked = inheritedReadonly || childSchemaIsReadonly(segments, fragments);
    const editable = enabled && !locked;
    const presentSchema = treePresentationSchema(
      currentSchema,
      jsonType,
      rootSchema,
      segments.length === 0,
    );
    const needsIsolatedEditor = segments.some(requiresLiteralEditor);
    const currentPath = needsIsolatedEditor ? path : [path, ...segments].filter(Boolean).join('.');
    const node: MixedTreeNode = {
      nodeId: treeNodeId(path, segments),
      segments,
      schemaFragments: fragments,
      needsIsolatedEditor,
      isArrayItem: retainedSlot === 'array-item',
      isDynamicProperty: retainedSlot === 'dynamic-property',
      data: value,
      title,
      jsonType,
      label: title,
      canRename: editable && allowRename,
      canDelete: editable && allowDelete,
      control: createTreeNodeControl(
        presentSchema,
        currentPath,
        title,
        enabled,
        locked || hasLiteralProperty(fragments, value),
      ),
    };

    const children = collectChildren(value, authoredSchema, fragments, segments, locked);
    if (children.length) node.children = children;
    return node;
  }

  function collectChildren(
    value: unknown,
    authoredSchema: JsonSchema,
    fragments: JsonSchema[],
    segments: string[],
    locked: boolean,
  ) {
    if (value === null || typeof value !== 'object') return [];
    const canDeleteChild = childDeletionGuard(value, fragments, restrict, () =>
      containsRemovalGuard(validator, authoredSchema, rootSchema),
    );
    const visible = (child: unknown) =>
      showPrimitives || (child !== null && typeof child === 'object');
    const entries = Object.entries(value).filter(([, child]) => visible(child));
    if (Array.isArray(value)) {
      return entries.map(([key, child]) => {
        const title = `Item ${key}`;
        const childSchema =
          getArrayItemSchema(fragments, Number(key), rootSchema) ??
          createFallbackChildSchema(title);
        return nodeFor(
          child,
          childSchema,
          [...segments, key],
          title,
          locked,
          false,
          canDeleteChild(key, false),
          'array-item',
        );
      });
    }

    return entries.map(([key, child]) => {
      const title = key || '""';
      const childSchema =
        findPropertySchema(fragments, key, rootSchema, validator) ??
        createFallbackChildSchema(title);
      const required = fragments.some((schema) => schema.required?.includes(key));
      const dynamic = isDynamicProperty(fragments, key);
      return nodeFor(
        child,
        childSchema,
        [...segments, key],
        title,
        locked,
        dynamic && (!restrict || !required),
        canDeleteChild(key, required),
        dynamic ? 'dynamic-property' : undefined,
      );
    });
  }

  return [nodeFor(data, schema, [], label, readonly)];
};

function childSchemaIsReadonly(segments: string[], schemas: JsonSchema[]) {
  return segments.length > 0 && schemas.some((schema) => (schema as JsonSchema7).readOnly === true);
}

function copyWithoutKey(object: object, key: string) {
  const copy = { ...object } as Record<string, unknown>;
  delete copy[key];
  return copy;
}

function childDeletionGuard(
  value: object,
  schemas: JsonSchema[],
  restrict: boolean,
  getContainsGuard: () => ReturnType<typeof containsRemovalGuard>,
) {
  if (Array.isArray(value)) {
    const containsGuard = restrict ? getContainsGuard() : undefined;
    const canDeleteItem = arrayItemDeletionGuard(value, schemas, restrict, containsGuard);
    return (key: string) => canDeleteItem(Number(key));
  }
  const length = Object.keys(value).length;
  const minimum = Math.max(0, ...schemas.map((schema) => schema.minProperties ?? 0));
  return (_key: string, required: boolean) => !restrict || (!required && length > minimum);
}

function arrayItemDeletionGuard(
  values: unknown[],
  schemas: JsonSchema[],
  restrict: boolean,
  containsGuard: ReturnType<typeof containsRemovalGuard>,
) {
  const prefix = Math.max(0, ...schemas.map(tupleSize));
  const minimum = restrict ? Math.max(0, ...schemas.map((schema) => schema.minItems ?? 0)) : 0;
  return (index: number) =>
    index >= prefix && values.length > minimum && containsGuard?.(values, [index]) !== false;
}

function hasLiteralProperty(schemas: JsonSchema[], value: unknown) {
  return (
    schemas.some((schema) => Object.keys(schema.properties ?? {}).some(requiresLiteralEditor)) ||
    (value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).some(requiresLiteralEditor))
  );
}

function treePresentationSchema(
  schema: JsonSchema,
  type: JsonDataType,
  rootSchema: JsonSchema,
  isRoot: boolean,
) {
  if (!isRoot) {
    const composed = schema.allOf || schema.anyOf || schema.oneOf;
    if (composed || (schema.type !== undefined && schema.type !== type)) return schema;
  }
  if (type === 'object') return prepareObjectSchema(schema);
  if (type === 'array')
    return normalizeMixedSchema(cleanSchema({ ...schema, type: 'array' }), rootSchema);
  return schema;
}

function filteredMixedTree(
  nodes: MixedTreeNode[],
  search: string,
  showPrimitives: boolean,
  rootPath: string,
): MixedTreeNode[] {
  return nodes.flatMap((node) => {
    if (!showPrimitives && node.jsonType !== 'object' && node.jsonType !== 'array') return [];
    const children = filteredMixedTree(node.children ?? [], search, showPrimitives, rootPath);
    const matches =
      node.title.toLowerCase().includes(search) ||
      [rootPath, ...node.segments].filter(Boolean).join('.').toLowerCase().includes(search);
    return !node.segments.length || matches || children.length ? [{ ...node, children }] : [];
  });
}

export const flattenMixedTree = (nodes: MixedTreeNode[]): MixedTreeNode[] =>
  nodes.flatMap((node) => [node, ...flattenMixedTree(node.children ?? [])]);

export const findMixedTreeNodeById = (
  nodes: MixedTreeNode[],
  targetId: string,
): MixedTreeNode | undefined => {
  for (const node of nodes) {
    if (node.nodeId === targetId) {
      return node;
    }
    const child = findMixedTreeNodeById(node.children ?? [], targetId);
    if (child) {
      return child;
    }
  }
  return undefined;
};

export function useMixedFrame(
  control: ComputedRef<{
    uischema: UISchemaElement;
    config?: {
      jsonformsExtended?: {
        collapsed?: unknown;
        collapsible?: boolean;
        mixed?: { collapsed?: unknown; collapsible?: boolean };
      };
    };
  }>,
) {
  const defaults = computed(() => control.value.config?.jsonformsExtended);
  const options = computed(() => control.value.uischema.options);
  const collapsible = computed(
    () =>
      (options.value?.collapsible ??
        defaults.value?.mixed?.collapsible ??
        defaults.value?.collapsible) !== false,
  );
  const initial = useCollapsedOption(
    () => options.value?.collapsed,
    () => control.value.config,
    'mixed',
  );
  const startsExpanded = computed(() => initial.value !== true);
  const open = ref(startsExpanded.value);
  watch(startsExpanded, (value) => {
    open.value = value;
  });
  const expanded = computed({
    get: () => !collapsible.value || open.value,
    set: (value: boolean) => {
      if (collapsible.value) open.value = value;
    },
  });
  return {
    collapsible,
    expanded,
    openForTypeChange: () => {
      open.value = startsExpanded.value;
    },
  };
}

export const useMixedTree = (input: {
  control: ComputedRef<any>;
  computedLabel: ComputedRef<string>;
  resolvedSchema: ComputedRef<JsonSchema | undefined>;
  authoredReference?: ComputedRef<JsonSchema | undefined>;
  valueType: ComputedRef<JsonDataType | null>;
  handleChange: (path: string, value: unknown) => void;
  restrict: () => boolean;
  validator: () => Ajv | undefined;
  translate?: () => Translator;
}) => {
  const navigationContext = inject(MixedTreeNavigationContextSymbol, undefined);
  const form = useJsonForms(true);
  const pending = usePendingEdits();
  const inParentTree = computed(() => navigationContext?.active?.() ?? !!navigationContext);
  const isComplex = computed(
    () => input.valueType.value === 'object' || input.valueType.value === 'array',
  );
  const layout = computed(() => {
    const { config, uischema } = input.control.value;
    return (
      uischema?.options?.structuredLayout ?? config?.jsonformsExtended?.mixed?.structuredLayout
    );
  });
  const activeNodeId = ref(toMixedTreeNodeId(input.control.value.path));
  const openedNodeIds = ref<string[]>([]);
  const treeSearch = ref('');
  const rootSegments = computed(() => {
    const path: string = input.control.value.path;
    return path ? path.split('.') : [];
  });
  const showPrimitivesInTree = ref(false);
  const primitiveToggleLabel = computed(() => {
    const translate = input.translate?.();
    if (showPrimitivesInTree.value) {
      return (
        translate?.('mixed.hidePrimitives', 'Hide primitive values') ?? 'Hide primitive values'
      );
    }
    return translate?.('mixed.showPrimitives', 'Show primitive values') ?? 'Show primitive values';
  });
  const renamingNodeId = ref<string | null>(null);
  const renameValue = ref('');
  const renameComposing = ref(false);
  let renameRoot: unknown;
  let fallbackValidator: Ajv | undefined;

  const showTreeView = computed(
    () => !inParentTree.value && isComplex.value && layout.value !== 'nested',
  );

  const isSelectedTreeDetail = computed(
    () => navigationContext?.selectedDetailPath?.() === input.control.value.path,
  );
  const isNestedComplexType = computed(
    () => inParentTree.value && isComplex.value && !isSelectedTreeDetail.value,
  );

  const allNodes = computed(() =>
    showTreeView.value
      ? buildMixedTreeFromData(
          input.control.value.data,
          input.authoredReference?.value ??
            input.resolvedSchema.value ??
            input.control.value.schema,
          input.control.value.rootSchema,
          input.control.value.path,
          input.computedLabel.value,
          input.control.value.enabled,
          input.control.value.readonly,
          true,
          input.restrict(),
          input.validator(),
        )
      : [],
  );
  const nodesById = computed(
    () => new Map(flattenMixedTree(allNodes.value).map((node) => [node.nodeId, node])),
  );
  const search = computed(() => treeSearch.value.trim().toLowerCase());
  const treeNodes = computed(() =>
    filteredMixedTree(
      allNodes.value,
      search.value,
      showPrimitivesInTree.value,
      input.control.value.path,
    ),
  );
  const selectedNode = computed(() => nodesById.value.get(activeNodeId.value));

  const breadcrumbs = computed<MixedTreeBreadcrumb[]>(() => {
    const selected = selectedNode.value;
    const [root] = allNodes.value;
    if (!selected || !root || (root.jsonType !== 'object' && root.jsonType !== 'array')) return [];

    return [
      { id: root.nodeId, segments: [], label: '', rootType: root.jsonType },
      ...selected.segments.map((key, index) => {
        const segments = selected.segments.slice(0, index + 1);
        const id = treeNodeId(input.control.value.path, segments);
        return { id, segments, label: nodesById.value.get(id)?.label ?? key };
      }),
    ];
  });

  const treeRows = computed<MixedTreeRow[]>(() => {
    const rows: MixedTreeRow[] = [];
    function visit(nodes: MixedTreeNode[], depth: number) {
      for (const node of nodes) {
        rows.push({ node, depth });
        if (node.children && (search.value || openedNodeIds.value.includes(node.nodeId))) {
          visit(node.children, depth + 1);
        }
      }
    }
    visit(treeNodes.value, 0);
    return rows;
  });

  let selecting = false;
  let deleting = false;
  let disposed = false;
  onScopeDispose(() => (disposed = true));

  async function selectSegments(segments: string[]) {
    const { path } = input.control.value;
    const previous = activeNodeId.value;
    const destination = treeNodeId(path, segments);
    if (selecting || !nodesById.value.has(destination)) return;
    if (destination === previous || !pending.pending.value) {
      applyTreeSelection(segments);
      return;
    }

    const readTarget = () => toRaw(readSegments(input.control.value.data, segments));
    let expected: unknown;
    selecting = true;
    try {
      const resolved = await pending.resolve(() => (expected = readTarget()));
      // A Web Component host can replace its data prop from the emitted change event.
      await nextTick();
      if (resolved && selectionIsCurrent() && Object.is(readTarget(), expected)) {
        applyTreeSelection(segments);
      }
    } finally {
      selecting = false;
    }

    function selectionIsCurrent() {
      const control = input.control.value;
      return (
        !disposed &&
        control.visible !== false &&
        control.path === path &&
        activeNodeId.value === previous &&
        nodesById.value.has(destination)
      );
    }
  }

  function applyTreeSelection(segments: string[]) {
    const rootPath = input.control.value.path;
    activeNodeId.value = treeNodeId(rootPath, segments);
    const ancestors = segments.map((_, index) => treeNodeId(rootPath, segments.slice(0, index)));
    openedNodeIds.value = [...new Set([...openedNodeIds.value, ...ancestors])];
  }

  function selectPath(path: string) {
    const rootPath = input.control.value.path;
    if (rootPath && path !== rootPath && !path.startsWith(`${rootPath}.`)) return;
    const segments = path.split('.').slice(rootPath ? rootPath.split('.').length : 0);
    selectSegments(path === rootPath ? [] : segments);
  }

  provide(MixedTreeNavigationContextSymbol, {
    active: () => showTreeView.value || inParentTree.value,
    selectPath: (path) => {
      if (showTreeView.value) selectPath(path);
      else navigationContext?.selectPath(path);
    },
  });

  watch(
    nodesById,
    (nodes, previous) => {
      const rootPath = input.control.value.path;
      if (renamingNodeId.value && !nodes.get(renamingNodeId.value)?.canRename) cancelRename();
      if (!nodes.has(activeNodeId.value)) {
        const segments = previous?.get(activeNodeId.value)?.segments.slice() ?? [];
        while (segments.length && !nodes.has(treeNodeId(rootPath, segments))) {
          segments.pop();
        }
        applyTreeSelection(segments);
      }
      const rootNodeId = toMixedTreeNodeId(rootPath);
      openedNodeIds.value = [...new Set([rootNodeId, ...openedNodeIds.value])].filter((id) =>
        nodes.has(id),
      );
    },
    { immediate: true },
  );

  const pendingDelete = shallowRef<{
    nodeId: string;
    root: unknown;
    path: string;
    hasNestedContent: boolean;
  }>();
  const needsDeleteConfirmation = computed(() => pendingDelete.value !== undefined);
  watchEffect(() => {
    const request = pendingDelete.value;
    if (request && !targetFor(request.nodeId)?.node.canDelete) cancelDelete();
  });
  const deleteConfirmationMessage = computed(() => {
    const translate = input.translate?.();
    const prompt = 'Delete the selected value?';
    const message = translate?.('confirm.delete.message', prompt) ?? prompt;
    if (!pendingDelete.value?.hasNestedContent) return message;
    const warning = 'This will remove all nested content.';
    return `${message} ${translate?.('mixed.deleteNested', warning) ?? warning}`;
  });
  watch(
    [
      () => input.control.value.data,
      () => input.control.value.path,
      () => input.control.value.visible,
    ],
    () => {
      cancelDelete();
      cancelRename();
    },
  );

  const toggleNodeOpen = (node: MixedTreeNode) => {
    if ((node.children?.length ?? 0) === 0) {
      return;
    }

    openedNodeIds.value = openedNodeIds.value.includes(node.nodeId)
      ? openedNodeIds.value.filter((id) => id !== node.nodeId)
      : [...openedNodeIds.value, node.nodeId];
  };

  const toggleShowPrimitives = () => {
    showPrimitivesInTree.value = !showPrimitivesInTree.value;
  };

  function startRename(node: MixedTreeNode) {
    const current = nodesById.value.get(node.nodeId);
    if (!current?.canRename) return;
    renameComposing.value = false;
    renamingNodeId.value = current.nodeId;
    renameRoot = input.control.value.data;
    renameValue.value = current.segments[current.segments.length - 1] ?? '';
  }

  function cancelRename() {
    renamingNodeId.value = null;
    renameComposing.value = false;
    renameRoot = undefined;
    renameValue.value = '';
  }

  const renameNode = computed(() =>
    renamingNodeId.value === null ? undefined : nodesById.value.get(renamingNodeId.value),
  );
  const renameTarget = computed(() => {
    const node = renameNode.value;
    return node && targetFor(node.nodeId);
  });
  const renameValidators = computed(() => {
    const root = input.control.value.rootSchema;
    const validator = input.validator() ?? (fallbackValidator ??= createAjv());
    return renameTarget.value?.schemas.map((schema) =>
      createPropertyNameValidator(schema, root, validator, (errors) =>
        formatTreeNameErrors(errors, (schema as JsonSchema7).propertyNames),
      ),
    );
  });
  const renameError = computed(() => {
    const target = renameTarget.value;
    return !target || renameComposing.value ? undefined : validateRename(target, renameValue.value);
  });
  const renameChanged = computed(() => {
    const segments = renameNode.value?.segments;
    return !!segments && renameValue.value !== segments[segments.length - 1];
  });
  pending.register({
    cancel: cancelRename,
    isPending: () => renameChanged.value,
    isBlocked: () => renameComposing.value || !!renameError.value,
    flush() {
      const node = renameNode.value;
      if (node && (renameChanged.value || renameError.value)) commitRename(node);
    },
  });

  function renameInputEvents(node: MixedTreeNode) {
    const isCurrent = () => renamingNodeId.value === node.nodeId;
    const setComposing = (value: boolean) => {
      if (isCurrent()) renameComposing.value = value;
    };
    return {
      compositionstart: () => setComposing(true),
      compositionend: () => setComposing(false),
      keydown(event: KeyboardEvent) {
        event.stopPropagation();
        if (!isCurrent() || renameComposing.value || event.isComposing) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          commitRename(node);
        } else if (event.key === 'Escape') {
          event.preventDefault();
          cancelRename();
        }
      },
      blur: () => commitRename(node),
    };
  }

  function targetFor(nodeId: string) {
    const control = input.control.value;
    if (control.visible === false) return;
    const node = nodesById.value.get(nodeId);
    const key = node?.segments[node.segments.length - 1];
    if (!node || key === undefined) return;
    const parentSegments = node.segments.slice(0, -1);
    const root = control.data;
    const parent = readSegments(root, parentSegments);
    if (!parent || typeof parent !== 'object' || !ownsProperty(parent, key)) return;
    const parentNode = nodesById.value.get(treeNodeId(control.path, parentSegments));
    const schemas = parentNode?.schemaFragments ?? [];
    return { node, key, parentSegments, parent, root, schemas };
  }

  function writeParent(target: NonNullable<ReturnType<typeof targetFor>>, value: unknown) {
    input.handleChange(
      input.control.value.path,
      replaceAtSegments(target.root, target.parentSegments, value),
    );
  }

  function validateRename(target: NonNullable<ReturnType<typeof targetFor>>, name: string) {
    const { parent, schemas } = target;
    const { config, uischema } = input.control.value;
    const allowEmpty =
      (uischema.options?.allowEmptyPropertyNames ?? config?.allowEmptyPropertyNames) === true;
    for (const [index, schema] of schemas.entries()) {
      const failure = additionalPropertyNameError(
        name,
        schema,
        parent,
        allowEmpty,
        renameValidators.value?.[index] ?? (() => undefined),
        input.translate?.(),
        undefined,
        target.key,
        input.validator(),
      );
      if (failure) return failure;
    }
  }

  function commitRename(node: MixedTreeNode) {
    if (renamingNodeId.value !== node.nodeId || renameComposing.value) return;
    const target = targetFor(node.nodeId);
    const name = renameValue.value;
    if (!target?.node.canRename || target.root !== renameRoot) {
      cancelRename();
      return;
    }

    if (renameError.value) return;
    if (target.key === name) return cancelRename();
    const { key, parent, parentSegments } = target;
    const updatedData = Object.fromEntries(
      Object.entries(parent).map(([entry, value]) => [entry === key ? name : entry, value]),
    );
    writeParent(target, updatedData);
    applyTreeSelection([...parentSegments, name]);
    cancelRename();
  }

  function propertyNameMessage(node: MixedTreeNode) {
    if (node.isArrayItem || !node.segments.length) return;
    const parent = [...rootSegments.value, ...node.segments.slice(0, -1)];
    const errors = propertyNameErrors(form?.core, parent).get(
      node.segments[node.segments.length - 1],
    );
    if (errors) return formatTreeNameErrors(errors);
  }

  function formatTreeNameErrors(errors: ErrorObject[], schema?: JsonSchema) {
    return getCombinedErrorMessage(
      errors,
      form?.i18n?.translateError ?? defaultErrorTranslator,
      input.translate?.() ?? defaultTranslator,
      schema,
    );
  }

  function isolatedEditTarget(nodeId: string, previous: unknown) {
    const target = targetFor(nodeId);
    if (
      !target?.node.needsIsolatedEditor ||
      !target.node.control.enabled ||
      target.node.control.readonly
    )
      return;
    if (Object.is(toRaw(ownKey(target.parent, target.key)), toRaw(previous))) return target;
  }

  function updateIsolatedNode(nodeId: string, previous: unknown, value: unknown): boolean {
    const target = isolatedEditTarget(nodeId, previous);
    if (!target) return false;
    const { parent, key } = target;
    const retainSlot = target.node.isDynamicProperty || target.node.isArrayItem;
    const next =
      value === undefined && retainSlot
        ? retainedValueOnClear(previous, target.node.control.schema.type)
        : value;
    if (Object.is(next, previous)) return false;
    if (next === undefined) {
      if (!target.node.canDelete || Array.isArray(parent)) return false;
      writeParent(target, copyWithoutKey(parent, key));
      return true;
    }
    writeParent(target, replaceAtSegments(parent, [key], next));
    return true;
  }

  function deleteNode(node: MixedTreeNode) {
    if (deleting) return;
    const target = targetFor(node.nodeId);
    if (!target?.node.canDelete) return;
    const control = input.control.value;
    const array = Array.isArray(target.parent);
    const catalog = array
      ? target.schemas.some((schema) => tupleSize(schema) > 0)
        ? 'additionalItems'
        : 'array'
      : isDynamicProperty(target.schemas, target.key)
        ? 'additionalProperties'
        : 'mixed';
    const value = ownKey(target.parent, target.key);
    if (
      needsDestructiveConfirmation(
        value,
        'delete',
        catalog,
        control.uischema.options,
        control.config,
      )
    ) {
      pendingDelete.value = {
        nodeId: node.nodeId,
        root: target.root,
        path: control.path,
        hasNestedContent: hasNestedContent(value),
      };
      return;
    }
    void removeAfterEdits(target);
  }

  async function removeAfterEdits(target: NonNullable<ReturnType<typeof targetFor>>) {
    if (deleting) return;
    if (!pending.pending.value) {
      removeNode(target);
      return;
    }

    const { path } = input.control.value;
    const { key, parent, node, root } = target;
    const value = ownKey(parent, key);
    const rows = mixedTreeArrayTargets(root, node.segments);
    const isSameTarget = (current: NonNullable<ReturnType<typeof targetFor>>) => {
      if (!Object.is(ownKey(current.parent, key), value)) return false;
      const currentRows = mixedTreeArrayTargets(current.root, node.segments);
      return (
        rows.length === currentRows.length && rows.every((row, i) => Object.is(row, currentRows[i]))
      );
    };
    let settledRoot: unknown;
    deleting = true;
    try {
      const settled = await pending.resolve(() => (settledRoot = input.control.value.data));
      // Allow the host to apply any replacement triggered by a flushed edit.
      await nextTick();
      if (disposed || !settled || input.control.value.path !== path) return;
      const current = targetFor(node.nodeId);
      if (current?.node.canDelete && current.root === settledRoot && isSameTarget(current)) {
        removeNode(current);
      }
    } finally {
      deleting = false;
    }
  }

  function removeNode(target: NonNullable<ReturnType<typeof targetFor>>) {
    const { key, parent, parentSegments } = target;
    const nextSelection = selectionAfterDelete(
      selectedNode.value?.segments,
      parentSegments,
      key,
      Array.isArray(parent),
    );
    if (Array.isArray(parent)) {
      const items = [...parent];
      items.splice(Number(key), 1);
      writeParent(target, items);
    } else {
      writeParent(target, copyWithoutKey(parent, key));
    }
    if (nextSelection) applyTreeSelection(nextSelection);
  }

  function cancelDelete() {
    pendingDelete.value = undefined;
  }

  function confirmDelete() {
    const request = pendingDelete.value;
    cancelDelete();
    if (!request || request.path !== input.control.value.path) return;
    const target = targetFor(request.nodeId);
    if (target?.node.canDelete && target.root === request.root) void removeAfterEdits(target);
  }

  const selectCurrentPath = () => {
    navigationContext?.selectPath(input.control.value.path);
  };

  return {
    activeNodeId,
    breadcrumbs,
    cancelDelete,
    cancelRename,
    commitRename,
    confirmDelete,
    deleteConfirmationMessage,
    deleteNode,
    needsDeleteConfirmation,
    isNestedComplexType,
    isSelectedTreeDetail,
    navigationContext,
    openedNodeIds,
    propertyNameMessage,
    renameError,
    renameInputEvents,
    renameValue,
    renamingNodeId,
    selectedNode,
    selectSegments,
    selectCurrentPath,
    showPrimitivesInTree,
    primitiveToggleLabel,
    showTreeView,
    startRename,
    toggleNodeOpen,
    toggleShowPrimitives,
    treeNodes,
    treeRows,
    treeSearch,
    updateIsolatedNode,
  };
};

function selectionAfterDelete(
  selection: string[] | undefined,
  parent: string[],
  key: string,
  array: boolean,
) {
  if (!selection || !parent.every((segment, index) => selection[index] === segment)) return;
  const childIndex = parent.length;
  const child = selection[childIndex];
  if (child === key) return parent;
  if (array && child !== undefined && Number(child) > Number(key)) {
    const next = selection.slice();
    next[childIndex] = String(Number(child) - 1);
    return next;
  }
}

const isDefaultGeneratedUiSchema = (uischema: UISchemaElement) => {
  const elements = (uischema as any)?.elements;
  return (
    (uischema.type === 'VerticalLayout' || uischema.type === 'Group') &&
    Array.isArray(elements) &&
    elements.length === 1 &&
    elements[0].scope === '#' &&
    elements[0].type === 'Control'
  );
};

const normalizeMixedSchema = (schema: JsonSchema, rootSchema: JsonSchema): JsonSchema => {
  const nextSchema = cloneDeep(schema);

  if (nextSchema.type === 'array') {
    const items = nextSchema.items;
    if (!Array.isArray(items)) {
      const resolvedItems = resolveMixedSchema(items as JsonSchema, rootSchema);
      nextSchema.items =
        resolvedItems === undefined ||
        (resolvedItems as unknown) === true ||
        isEqual(resolvedItems, {})
          ? { type: jsonDataTypes }
          : resolvedItems;
    }
  }

  return nextSchema;
};

const findPropertySchema = (
  parents: JsonSchema[],
  propertyName: string,
  rootSchema: JsonSchema,
  validator?: Ajv,
): JsonSchema => {
  const schema = intersectValueSchemas(
    parents.flatMap((parent) => propertyValueConstraints(parent, propertyName, validator)),
    rootSchema,
  );
  return isDynamicProperty(parents, propertyName)
    ? additionalPropertyEditorSchema(schema, propertyName)
    : schema;
};

function tupleSize(schema: JsonSchema) {
  return positionalArrayDefinition(schema)?.prefix.length ?? 0;
}

function arrayItemConstraint(schema: JsonSchema, index: number): TupleValueSchema | undefined {
  const tuple = positionalArrayDefinition(schema);
  return tuple
    ? (tuple.prefix[index] ?? tuple.tail)
    : (schema.items as TupleValueSchema | undefined);
}

const getArrayItemSchema = (
  parents: JsonSchema[],
  index: number,
  rootSchema: JsonSchema,
): JsonSchema | undefined => {
  const constraints = parents
    .map((parent) => arrayItemConstraint(parent, index))
    .filter((constraint) => constraint !== undefined);
  if (!constraints.length) return undefined;
  const schema = intersectValueSchemas(constraints, rootSchema);
  return additionalPropertyEditorSchema(schema, schema.title ?? '');
};

const prepareObjectSchema = (schema: JsonSchema): JsonSchema => {
  const objectSchema = cleanSchema(cloneDeep({ ...schema, type: 'object' }));
  objectSchema.additionalProperties =
    objectSchema.additionalProperties !== false
      ? (objectSchema.additionalProperties ?? true)
      : false;
  return objectSchema;
};

const createFallbackChildSchema = (title: string): JsonSchema => ({
  type: jsonDataTypes,
  title,
});

const getSchemaDefaultType = (schema: JsonSchema): JsonDataType => {
  const schemaTypes = getSchemaTypesAsArray(schema);
  return schemaTypes.find((type) => type !== 'null') ?? schemaTypes[0] ?? 'object';
};

const createTreeNodeControl = (
  schema: JsonSchema,
  path: string,
  label: string,
  enabled: boolean,
  readonly: boolean,
): MixedTreeNodeControl => ({
  id: path,
  schema,
  uischema: createControlElement('#'),
  path,
  label,
  required: false,
  enabled,
  readonly,
});

const isDynamicProperty = (parents: JsonSchema[], key: string): boolean =>
  !parents.some((schema) => ownsProperty(schema.properties ?? {}, key));

const numericKeywords = [
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
];
const typedKeywords: Record<string, string[]> = {
  array: [
    'items',
    'minItems',
    'maxItems',
    'uniqueItems',
    'contains',
    'minContains',
    'maxContains',
    'prefixItems',
    'additionalItems',
    'unevaluatedItems',
  ],
  object: [
    'properties',
    'required',
    'additionalProperties',
    'minProperties',
    'maxProperties',
    'patternProperties',
    'dependencies',
    'propertyNames',
    'dependentRequired',
    'dependentSchemas',
    'unevaluatedProperties',
  ],
  string: [
    'minLength',
    'maxLength',
    'pattern',
    'format',
    'contentEncoding',
    'contentMediaType',
    'contentSchema',
    'formatMinimum',
    'formatMaximum',
    'formatExclusiveMinimum',
    'formatExclusiveMaximum',
  ],
  number: numericKeywords,
  integer: numericKeywords,
  boolean: [],
  null: [],
};

const allTypedKeywords = new Set(Object.values(typedKeywords).flat());

const cleanSchema = (schema: JsonSchema) => {
  const applicableKeywords = new Set(typedKeywords[String(schema.type)]);
  for (const key of allTypedKeywords) {
    if (!applicableKeywords.has(key)) delete (schema as Record<string, unknown>)[key];
  }

  return schema;
};

function omitInapplicableConjuncts(schema: JsonSchema, root: JsonSchema) {
  if (!schema.allOf?.length) return;
  const currentTypeKeywords = new Set(typedKeywords[String(schema.type)]);
  // Embedded resources can change which document a local pointer resolves against.
  const mayFollowPointer = !hasSchemaKeyword(
    root,
    (candidate) =>
      candidate !== root && (ownsProperty(candidate, '$id') || ownsProperty(candidate, 'id')),
  );
  // Keep uncertain clauses in the rendering view, including cycles and false schemas.
  let remaining = 256;
  const branches = schema.allOf.filter((branch) => !isNeutral(branch, new Set()));
  if (branches.length) schema.allOf = branches as typeof schema.allOf;
  else delete schema.allOf;

  function isNeutral(candidate: unknown, ancestors: ReadonlySet<object>): boolean {
    if (candidate === true) return true;
    if (--remaining < 0 || !isSchemaObject(candidate) || ancestors.has(candidate)) return false;
    const next = new Set(ancestors).add(candidate);
    return Object.entries(candidate).every(([key, value]) => {
      if (key === 'allOf')
        return Array.isArray(value) && value.every((part) => isNeutral(part, next));
      if (key === '$ref') {
        return (
          mayFollowPointer &&
          typeof value === 'string' &&
          isNeutral(localSchemaAt(value, root), next)
        );
      }
      return allTypedKeywords.has(key) && !currentTypeKeywords.has(key);
    });
  }
}
