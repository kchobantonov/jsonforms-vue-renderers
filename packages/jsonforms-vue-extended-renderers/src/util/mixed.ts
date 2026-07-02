import {
  Resolve,
  compose,
  createControlElement,
  findUISchema,
  isControl,
  resolveSchema as resolveCoreSchema,
  type ControlElement,
  type JsonFormsRendererRegistryEntry,
  type JsonFormsUISchemaRegistryEntry,
  type JsonSchema,
  type JsonSchema7,
  type Scopable,
  type TesterContext,
  type UISchemaElement,
} from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import get from 'lodash/get';
import isEmpty from 'lodash/isEmpty';
import isEqual from 'lodash/isEqual';
import set from 'lodash/set';
import {
  computed,
  inject,
  provide,
  ref,
  watch,
  type ComputedRef,
  type InjectionKey,
} from 'vue';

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

export interface MixedTreeNavigationContext {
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

export const isMixedSchema = (
  uischema: UISchemaElement & Scopable,
  schema: JsonSchema,
  context: TesterContext,
) => {
  if (schema && typeof schema === 'boolean') {
    return true;
  }

  if (!schema || typeof schema !== 'object') {
    return false;
  }

  if (Array.isArray(schema.type)) {
    return true;
  }

  if (schema.type === 'object') {
    const schemaPath = uischema.scope;
    if (schemaPath && !isEmpty(schemaPath)) {
      const currentDataSchema = resolveCoreSchema(
        schema,
        schemaPath,
        context?.rootSchema,
      );
      return Array.isArray(currentDataSchema?.type);
    }
  }

  return false;
};

export const isMixedControl = (
  uischema: UISchemaElement,
  schema: JsonSchema,
  context: TesterContext,
) =>
  isMixedSchema(uischema as UISchemaElement & Scopable, schema, context) &&
  (isControl(uischema) || isDefaultGeneratedUiSchema(uischema));

export const createMixedRendererEntry = (
  renderer: JsonFormsRendererRegistryEntry['renderer'],
  rankWith: (rank: number, tester: typeof isMixedControl) => any,
): JsonFormsRendererRegistryEntry => ({
  renderer,
  tester: rankWith(20, isMixedControl),
});

export const resolveMixedSchema = (
  schema: JsonSchema,
  rootSchema: JsonSchema,
): JsonSchema => {
  if (typeof schema?.$ref === 'string') {
    return Resolve.schema(rootSchema, schema.$ref, rootSchema) ?? schema;
  }
  return schema;
};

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

  return (
    schemaType === dataType ||
    (schemaType === 'number' && dataType === 'integer')
  );
};

export const createMixedRenderInfos = (
  parentSchema: JsonSchema,
  schema: JsonSchema,
  rootSchema: JsonSchema,
  control: ControlElement,
  path: string,
  uischemas: JsonFormsUISchemaRegistryEntry[],
): SchemaRenderInfo[] => {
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
            type === getJsonDataType(resolvedInputSchema.default)
              ? resolvedInputSchema.default
              : undefined,
        }));

  return schemas.map((resolvedSchema) => {
    const normalizedSchema = normalizeMixedSchema(
      resolvedSchema,
      rootSchema,
    );
    const schemaForType = cleanSchema(cloneDeep(normalizedSchema));
    let dispatchSchema = schemaForType;

    const detailsForSchema = control.options
      ? control.options[`${schemaForType.type}-detail`]
      : undefined;
    const schemaControl = detailsForSchema
      ? {
          ...control,
          options: { ...control.options, detail: detailsForSchema },
        }
      : control;

    if (
      control.scope &&
      (schemaForType.type === 'object' || schemaForType.type === 'array')
    ) {
      const segments = control.scope.split('/');
      const startFromRoot = segments[0] === '#' || segments[0] === '';
      const startIndex = startFromRoot ? 1 : 0;

      if (segments.length > startIndex) {
        const schemaPath = segments.slice(startIndex).join('.');
        if (schemaPath && isEqual(get(parentSchema, schemaPath), schema)) {
          dispatchSchema = cloneDeep(parentSchema);
          set(dispatchSchema, schemaPath, schemaForType);
        }
      }
    }

    const uischema = findUISchema(
      uischemas,
      dispatchSchema,
      control.scope,
      path,
      () => createControlElement(control.scope ?? '#'),
      schemaControl,
      rootSchema,
    );

    return {
      schema: dispatchSchema,
      resolvedSchema: normalizedSchema,
      uischema,
      label: `${normalizedSchema.type}`,
    };
  });
};

export const toMixedTreeNodeId = (path: string) =>
  path ? `$path:${path}` : '$root';

export const buildMixedTreeFromData = (
  data: any,
  schema: JsonSchema,
  rootSchema: JsonSchema,
  path: string,
  label: string,
  enabled: boolean,
  readonly: boolean,
  showPrimitives: boolean,
): MixedTreeNode[] => {
  const dataType = getJsonDataType(data);
  if (dataType !== 'object' && dataType !== 'array') {
    return [];
  }

  const nodes: MixedTreeNode[] = [];

  const traverse = (
    value: any,
    currentPath: string,
    currentLabel: string,
    currentSchema: JsonSchema,
    children: MixedTreeNode[],
    canRename = false,
    canDelete = false,
  ) => {
    const type = getJsonDataType(value);

    if (type === 'object') {
      const objectSchema = prepareObjectSchema(currentSchema);
      const node: MixedTreeNode = {
        nodeId: toMixedTreeNodeId(currentPath),
        title: getDisplayTitle(currentLabel, type),
        jsonType: type,
        label: currentLabel,
        canRename,
        canDelete,
        control: createTreeNodeControl(
          objectSchema,
          currentPath,
          currentLabel,
          enabled,
          readonly,
        ),
        children: [],
      };
      children.push(node);

      Object.keys(value).forEach((key) => {
        const childValue = value[key];
        const childPath = compose(currentPath, key);
        const rawChildType = getJsonDataType(childValue);
        const initialChildSchema =
          findPropertySchema(currentSchema, key, rootSchema) ??
          createFallbackChildSchema(key);
        const childType =
          rawChildType ?? getSchemaDefaultType(initialChildSchema);
        const childSchema = prepareChildSchema(
          childType,
          currentSchema,
          key,
          null,
          rootSchema,
        );

        if (childType === 'object' || childType === 'array') {
          traverse(
            childValue ?? (childType === 'array' ? [] : {}),
            childPath,
            key,
            childSchema,
            node.children!,
            isDynamicProperty(currentSchema, key),
            true,
          );
        } else if (showPrimitives) {
          node.children!.push({
            nodeId: toMixedTreeNodeId(childPath),
            title: key,
            jsonType: childType,
            label: key,
            canRename: isDynamicProperty(currentSchema, key),
            canDelete: true,
            control: createTreeNodeControl(
              childSchema,
              childPath,
              key,
              enabled,
              readonly,
            ),
            children: [],
          });
        }
      });
    } else if (type === 'array') {
      const arraySchema = prepareArraySchema(currentSchema, rootSchema);
      const node: MixedTreeNode = {
        nodeId: toMixedTreeNodeId(currentPath),
        title: getDisplayTitle(currentLabel, type),
        jsonType: type,
        label: currentLabel,
        canRename,
        canDelete,
        control: createTreeNodeControl(
          arraySchema,
          currentPath,
          currentLabel,
          enabled,
          readonly,
        ),
        children: [],
      };
      children.push(node);

      value.forEach((childValue: any, index: number) => {
        const childType = getJsonDataType(childValue);
        const childPath = compose(currentPath, `${index}`);
        const childSchema = prepareChildSchema(
          childType ?? 'object',
          currentSchema,
          '',
          index,
          rootSchema,
        );
        const resolvedChildType =
          childType ?? getSchemaDefaultType(childSchema);
        const childLabel = `Item ${index}`;

        if (resolvedChildType === 'object' || resolvedChildType === 'array') {
          traverse(
            childValue ?? (resolvedChildType === 'array' ? [] : {}),
            childPath,
            childLabel,
            childSchema,
            node.children!,
            false,
            true,
          );
        } else if (showPrimitives) {
          node.children!.push({
            nodeId: toMixedTreeNodeId(childPath),
            title: childLabel,
            jsonType: resolvedChildType,
            label: childLabel,
            canRename: false,
            canDelete: true,
            control: createTreeNodeControl(
              childSchema,
              childPath,
              childLabel,
              enabled,
              readonly,
            ),
            children: [],
          });
        }
      });
    }
  };

  traverse(data, path, label, resolveMixedSchema(schema, rootSchema), nodes);
  return nodes.map(withoutEmptyChildren);
};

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

export const useMixedTree = (input: {
  control: ComputedRef<any>;
  computedLabel: ComputedRef<string>;
  resolvedSchema: ComputedRef<JsonSchema | undefined>;
  valueType: ComputedRef<JsonDataType | null>;
  handleChange: (path: string, value: any) => void;
}) => {
  const navigationContext = inject(
    MixedTreeNavigationContextSymbol,
    undefined,
  );
  const isRoot = !navigationContext;
  const activeNodeId = ref(toMixedTreeNodeId(input.control.value.path));
  const openedNodeIds = ref<string[]>([]);
  const treeSearch = ref('');
  const showPrimitivesInTree = ref(false);
  const renamingNodeId = ref<string | null>(null);
  const renameValue = ref('');
  const renameError = ref<string | null>(null);

  const showTreeView = computed(
    () =>
      isRoot &&
      (input.valueType.value === 'object' ||
        input.valueType.value === 'array'),
  );

  const isNestedComplexType = computed(
    () =>
      !isRoot &&
      (input.valueType.value === 'object' ||
        input.valueType.value === 'array'),
  );

  const treeNodes = computed(() =>
    showTreeView.value
      ? buildMixedTreeFromData(
          input.control.value.data,
          input.resolvedSchema.value ?? input.control.value.schema,
          input.control.value.rootSchema,
          input.control.value.path,
          input.computedLabel.value,
          input.control.value.enabled,
          input.control.value.readonly,
          showPrimitivesInTree.value,
        )
      : [],
  );

  const selectedNode = computed(() =>
    findMixedTreeNodeById(treeNodes.value, activeNodeId.value),
  );

  const treeRows = computed<MixedTreeRow[]>(() => {
    const search = treeSearch.value.trim().toLowerCase();
    const rows: MixedTreeRow[] = [];

    const visit = (nodes: MixedTreeNode[], depth: number) => {
      nodes.forEach((node) => {
        const matches =
          !search ||
          node.title.toLowerCase().includes(search) ||
          node.control.path.toLowerCase().includes(search) ||
          node.jsonType.includes(search as JsonDataType);
        if (matches) {
          rows.push({ node, depth });
        }

        const hasChildren = (node.children?.length ?? 0) > 0;
        if (
          hasChildren &&
          (search || openedNodeIds.value.includes(node.nodeId))
        ) {
          visit(node.children ?? [], depth + 1);
        }
      });
    };

    visit(treeNodes.value, 0);
    return rows;
  });

  const getPathAncestorNodeIds = (path: string): string[] => {
    const rootPath = input.control.value.path;
    const relativePath = getRelativePath(path);
    const segments = relativePath ? relativePath.split('.') : [];
    const result = [toMixedTreeNodeId(rootPath)];
    let currentPath = rootPath;

    segments.slice(0, -1).forEach((segment) => {
      currentPath = compose(currentPath, segment);
      result.push(toMixedTreeNodeId(currentPath));
    });

    return result;
  };

  const selectPath = (path: string) => {
    const nodeId = toMixedTreeNodeId(path);
    activeNodeId.value = nodeId;
    openedNodeIds.value = Array.from(
      new Set([...openedNodeIds.value, ...getPathAncestorNodeIds(path)]),
    );
  };

  if (isRoot) {
    provide(MixedTreeNavigationContextSymbol, { selectPath });
  }

  watch(
    treeNodes,
    (nodes) => {
      const allNodeIds = flattenMixedTree(nodes).map((node) => node.nodeId);
      const allNodeIdSet = new Set(allNodeIds);
      const rootNodeId = toMixedTreeNodeId(input.control.value.path);

      if (!allNodeIds.includes(activeNodeId.value)) {
        activeNodeId.value = rootNodeId;
      }

      openedNodeIds.value = Array.from(
        new Set([rootNodeId, ...openedNodeIds.value]),
      ).filter((id) => allNodeIdSet.has(id));
    },
    { immediate: true },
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

  const startRename = (node: MixedTreeNode) => {
    if (!node.canRename) {
      return;
    }
    renamingNodeId.value = node.nodeId;
    renameValue.value = node.label;
    renameError.value = null;
  };

  const cancelRename = () => {
    renamingNodeId.value = null;
    renameValue.value = '';
    renameError.value = null;
  };

  const commitRename = (node: MixedTreeNode) => {
    if (renamingNodeId.value !== node.nodeId) {
      return;
    }

    const trimmed = renameValue.value.trim();
    if (!trimmed || trimmed === node.label) {
      cancelRename();
      return;
    }

    const parentPath = getParentPath(node.control.path);
    const parentRelativePath = getRelativePath(parentPath);
    const parentData =
      parentRelativePath === null
        ? input.control.value.data
        : get(input.control.value.data, parentRelativePath);

    if (
      typeof parentData !== 'object' ||
      parentData === null ||
      Array.isArray(parentData)
    ) {
      cancelRename();
      return;
    }

    if (trimmed in parentData) {
      renameError.value = `Property "${trimmed}" already exists`;
      return;
    }

    let parentSchema = getParentSchema(parentPath);
    if (parentSchema) {
      parentSchema = resolveMixedSchema(
        parentSchema,
        input.control.value.rootSchema,
      );
    }

    if (parentSchema?.patternProperties) {
      const hadMatchingPattern = Object.keys(parentSchema.patternProperties).some(
        (pattern) => new RegExp(pattern).test(node.label),
      );
      const hasMatchingPattern = Object.keys(parentSchema.patternProperties).some(
        (pattern) => new RegExp(pattern).test(trimmed),
      );
      if (hadMatchingPattern && !hasMatchingPattern) {
        renameError.value = `Property name must match pattern: ${Object.keys(
          parentSchema.patternProperties,
        ).join(', ')}`;
        return;
      }
    }

    const propertyNames = (parentSchema as any)?.propertyNames as
      | JsonSchema
      | undefined;
    if (propertyNames?.pattern && !new RegExp(propertyNames.pattern).test(trimmed)) {
      renameError.value = `Property name must match pattern: ${propertyNames.pattern}`;
      return;
    }

    const updatedData = Object.fromEntries(
      Object.entries(parentData).map(([key, value]) => [
        key === node.label ? trimmed : key,
        value,
      ]),
    );

    input.handleChange(parentPath, updatedData);
    selectPath(compose(parentPath, trimmed));
    cancelRename();
  };

  const deleteNode = (node: MixedTreeNode) => {
    if (!node.canDelete) {
      return;
    }

    const parentPath = getParentPath(node.control.path);
    const parentRelativePath = getRelativePath(parentPath);
    const parentData =
      parentRelativePath === null
        ? input.control.value.data
        : get(input.control.value.data, parentRelativePath);
    const key = node.control.path.slice(
      parentPath.length ? parentPath.length + 1 : 0,
    );

    if (Array.isArray(parentData)) {
      const index = Number(key);
      if (!Number.isInteger(index)) {
        return;
      }
      const updatedData = [...parentData];
      updatedData.splice(index, 1);
      input.handleChange(parentPath, updatedData);
    } else if (typeof parentData === 'object' && parentData !== null) {
      const updatedData = { ...parentData };
      delete updatedData[key];
      input.handleChange(parentPath, updatedData);
    }

    if (
      activeNodeId.value === node.nodeId ||
      activeNodeId.value.startsWith(`${node.nodeId}.`)
    ) {
      selectPath(parentPath);
    }
  };

  const selectCurrentPath = () => {
    navigationContext?.selectPath(input.control.value.path);
  };

  const getRelativePath = (nodePath: string): string | null => {
    const rootPath = input.control.value.path;
    if (nodePath === rootPath) {
      return null;
    }
    return rootPath && nodePath.startsWith(`${rootPath}.`)
      ? nodePath.slice(rootPath.length + 1)
      : nodePath;
  };

  const getParentPath = (nodePath: string): string => {
    const lastDot = nodePath.lastIndexOf('.');
    return lastDot > 0
      ? nodePath.substring(0, lastDot)
      : input.control.value.path;
  };

  const getParentSchema = (parentPath: string): JsonSchema | undefined => {
    const parentRelativePath = getRelativePath(parentPath);
    if (parentRelativePath === null) {
      return input.resolvedSchema.value ?? input.control.value.schema;
    }

    const segments = parentRelativePath.split('.');
    let currentSchema: JsonSchema =
      input.resolvedSchema.value ?? input.control.value.schema;

    for (const segment of segments) {
      currentSchema = resolveMixedSchema(
        currentSchema,
        input.control.value.rootSchema,
      );
      if (currentSchema.type === 'array') {
        currentSchema = (currentSchema.items as JsonSchema) ?? {};
      } else {
        currentSchema =
          currentSchema.properties?.[segment] ??
          findPropertySchema(
            currentSchema,
            segment,
            input.control.value.rootSchema,
          ) ??
          {};
      }
    }

    return currentSchema;
  };

  return {
    activeNodeId,
    cancelRename,
    commitRename,
    deleteNode,
    isNestedComplexType,
    navigationContext,
    openedNodeIds,
    renameError,
    renameValue,
    renamingNodeId,
    selectedNode,
    selectCurrentPath,
    showPrimitivesInTree,
    showTreeView,
    startRename,
    toggleNodeOpen,
    toggleShowPrimitives,
    treeNodes,
    treeRows,
    treeSearch,
  };
};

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

const normalizeMixedSchema = (
  schema: JsonSchema,
  rootSchema: JsonSchema,
): JsonSchema => {
  const nextSchema = cloneDeep(schema);

  if (nextSchema.type === 'array') {
    nextSchema.items = nextSchema.items ?? {};
    nextSchema.items = resolveMixedSchema(
      nextSchema.items as JsonSchema,
      rootSchema,
    );

    if ((nextSchema.items as any) === true) {
      nextSchema.items = {
        type: jsonDataTypes,
      };
    } else if (
      typeof (nextSchema.items as JsonSchema7).type !== 'string' &&
      !Array.isArray((nextSchema.items as JsonSchema7).type)
    ) {
      (nextSchema.items as JsonSchema7).type = jsonDataTypes;
    }
  }

  return nextSchema;
};

const findPropertySchema = (
  parentSchema: JsonSchema,
  propertyName: string,
  rootSchema: JsonSchema,
): JsonSchema | undefined => {
  if (parentSchema.properties?.[propertyName]) {
    return resolveMixedSchema(parentSchema.properties[propertyName], rootSchema);
  }

  if (parentSchema.patternProperties) {
    const matchedPattern = Object.keys(parentSchema.patternProperties).find(
      (pattern) => new RegExp(pattern).test(propertyName),
    );
    if (matchedPattern) {
      return resolveMixedSchema(
        parentSchema.patternProperties[matchedPattern],
        rootSchema,
      );
    }
  }

  if (typeof parentSchema.additionalProperties === 'object') {
    return resolveMixedSchema(parentSchema.additionalProperties, rootSchema);
  }

  if (parentSchema.additionalProperties === true) {
    return { additionalProperties: true };
  }

  return undefined;
};

const getArrayItemSchema = (
  parentSchema: JsonSchema,
  index: number,
  rootSchema: JsonSchema,
): JsonSchema | undefined => {
  if (!parentSchema.items) {
    return undefined;
  }

  let itemSchema: JsonSchema | undefined;
  if (Array.isArray(parentSchema.items)) {
    if (index < parentSchema.items.length) {
      itemSchema = parentSchema.items[index];
    } else if (parentSchema.additionalItems) {
      itemSchema =
        typeof parentSchema.additionalItems === 'object'
          ? parentSchema.additionalItems
          : undefined;
    }
  } else {
    itemSchema = parentSchema.items as JsonSchema;
  }

  return itemSchema ? resolveMixedSchema(itemSchema, rootSchema) : undefined;
};

const prepareObjectSchema = (schema: JsonSchema): JsonSchema => {
  const objectSchema = cleanSchema(cloneDeep({ ...schema, type: 'object' }));
  objectSchema.additionalProperties =
    objectSchema.additionalProperties !== false
      ? (objectSchema.additionalProperties ?? true)
      : false;
  return objectSchema;
};

const prepareArraySchema = (
  schema: JsonSchema,
  rootSchema: JsonSchema,
): JsonSchema => {
  const arraySchema = cleanSchema(cloneDeep({ ...schema, type: 'array' }));
  arraySchema.items = arraySchema.items ?? {};
  arraySchema.items = resolveMixedSchema(
    arraySchema.items as JsonSchema,
    rootSchema,
  );

  if ((arraySchema.items as any) === true) {
    arraySchema.items = {
      type: jsonDataTypes,
    };
  } else if (
    typeof (arraySchema.items as JsonSchema7).type !== 'string' &&
    !Array.isArray((arraySchema.items as JsonSchema7).type)
  ) {
    (arraySchema.items as JsonSchema7).type = jsonDataTypes;
  }

  return arraySchema;
};

const prepareChildSchema = (
  childType: JsonDataType,
  currentSchema: JsonSchema,
  key: string,
  index: number | null,
  rootSchema: JsonSchema,
): JsonSchema => {
  let childSchema: JsonSchema | undefined;

  if (index !== null) {
    childSchema = getArrayItemSchema(currentSchema, index, rootSchema);
    childSchema = childSchema
      ? { ...childSchema, title: `Item ${index}` }
      : {
          type: jsonDataTypes,
          title: `Item ${index}`,
        };
  } else {
    childSchema = findPropertySchema(currentSchema, key, rootSchema);
    childSchema = childSchema
      ? { ...childSchema, title: key }
      : {
          type: jsonDataTypes,
          title: key,
        };
  }

  if (
    childType !== 'object' &&
    childType !== 'array' &&
    (!childSchema.type || (childSchema.type as any) === true)
  ) {
    childSchema.type = jsonDataTypes;
  }

  if (childType === 'object') {
    return prepareObjectSchema(childSchema);
  }

  if (childType === 'array') {
    return prepareArraySchema(childSchema, rootSchema);
  }

  return childSchema;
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

const withoutEmptyChildren = (node: MixedTreeNode): MixedTreeNode => {
  const children = node.children?.map(withoutEmptyChildren) ?? [];
  if (children.length === 0) {
    const rest = { ...node };
    delete rest.children;
    return rest;
  }
  return {
    ...node,
    children,
  };
};

const getDisplayTitle = (label: string, type: JsonDataType): string => {
  if (label) {
    return label;
  }
  return type === 'array' ? '[]' : '{}';
};

const isDynamicProperty = (parentSchema: JsonSchema, key: string): boolean =>
  !parentSchema.properties?.[key];

const cleanSchema = (schema: JsonSchema) => {
  const validKeywords: Record<string, string[]> = {
    array: ['items', 'minItems', 'maxItems', 'uniqueItems', 'contains'],
    object: [
      'properties',
      'required',
      'additionalProperties',
      'minProperties',
      'maxProperties',
      'patternProperties',
      'dependencies',
      'propertyNames',
    ],
    string: ['minLength', 'maxLength', 'pattern', 'format'],
    number: [
      'minimum',
      'maximum',
      'exclusiveMinimum',
      'exclusiveMaximum',
      'multipleOf',
    ],
    integer: [
      'minimum',
      'maximum',
      'exclusiveMinimum',
      'exclusiveMaximum',
      'multipleOf',
    ],
    boolean: [],
    null: [],
  };

  const schemaType = schema.type as string;
  for (const validType in validKeywords) {
    if (validType !== schemaType) {
      validKeywords[validType].forEach((key) => {
        delete (schema as any)[key];
      });
    }
  }

  return schema;
};
