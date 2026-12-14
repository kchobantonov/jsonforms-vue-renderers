import {
  createCombinatorRenderInfos,
  getI18nKeyPrefixBySchema,
  isControl,
  isLayout,
  toDataPathSegments,
  type UISchemaElement,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import {
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import { computed, shallowRef } from 'vue';
import {
  cardDiscriminatorIndex,
  getJsonDataType,
  schemaSupportsDataType,
} from '@chobantonov/jsonforms-vue-renderer-common';

export function useAnyOfBranches(props: RendererProps<ControlElement>) {
  const form = useJsonForms();
  const binding = useJsonFormsControl(props);
  const { control } = binding;
  const translate = useTranslator();
  const chosen = shallowRef<{ index: number; path: string; schema: JsonSchema }>();

  const enclosing = computed(() => {
    const { schema, path, enabled, readonly, renderers, cells } = control.value;
    const fields = Object.keys(schema.properties ?? {});
    if (!fields.length) return;
    return {
      schema: {
        type: 'object',
        properties: schema.properties,
        required: schema.required,
      } as JsonSchema,
      uischema: {
        type: 'VerticalLayout',
        elements: fields.map((name) => ({
          type: 'Control',
          scope: '#/properties/' + name.replace(/~/g, '~0').replace(/\//g, '~1'),
        })),
      } as UISchemaElement,
      path,
      enabled,
      readonly,
      renderers,
      cells,
    };
  });

  const branches = computed(() => {
    const { schema, rootSchema, uischema, path, enabled, readonly, renderers, cells } =
      control.value;
    return createCombinatorRenderInfos(
      schema.anyOf ?? [],
      rootSchema,
      'anyOf',
      uischema,
      path,
      form.uischemas ?? [],
    ).map((info, index) => ({
      label:
        translate.value(
          (getI18nKeyPrefixBySchema(schema.anyOf?.[index], undefined) ??
            getI18nKeyPrefixBySchema(info.schema, undefined) ??
            `${path || 'root'}.anyOf.${index}`) + '.label',
          info.label === `anyOf-${index}` ? `Option ${index + 1}` : info.label,
        ) ?? info.label,
      props: {
        schema: info.schema,
        uischema: withoutEnclosingFields(info.uischema, schema.properties),
        validationSchema: schema.anyOf?.[index],
        validateActiveBranch: uischema.options?.validateActiveBranch as boolean | undefined,
        path,
        enabled,
        readonly,
        renderers,
        cells,
      },
    }));
  });

  const selected = computed({
    get() {
      const { schema, path, data } = control.value;
      const tracked = chosen.value;
      if (
        tracked?.path === path &&
        isEqual(tracked.schema, schema) &&
        branches.value[tracked.index]
      )
        return String(tracked.index);
      const schemas = branches.value.map(({ props }) => props.schema);
      const discriminated = cardDiscriminatorIndex(schemas, data);
      if (discriminated >= 0) return String(discriminated);
      const type = getJsonDataType(data);
      const fitting = schemas.findIndex((branch) => {
        const types = Array.isArray(branch.type) ? branch.type : [branch.type];
        return (
          types.some((accepted) => !accepted || schemaSupportsDataType(accepted, type)) &&
          (branch.const === undefined || isEqual(branch.const, data)) &&
          (!branch.enum || branch.enum.some((value) => isEqual(value, data))) &&
          (type !== 'object' ||
            branch.required?.every((key) => Object.prototype.hasOwnProperty.call(data, key)) !==
              false)
        );
      });
      return String(Math.max(0, fitting));
    },
    set(index: string) {
      const { path, schema } = control.value;
      const branch = Number(index);
      if (Number.isInteger(branch) && branches.value[branch])
        chosen.value = { index: branch, path, schema };
    },
  });

  const active = computed(() => branches.value[Number(selected.value)]);
  return { ...binding, branches, selected, enclosing, active };
}

function withoutEnclosingFields(
  ui: UISchemaElement,
  properties: JsonSchema['properties'],
): UISchemaElement {
  if (!properties || !isLayout(ui)) return ui;
  return {
    ...ui,
    elements: ui.elements
      .filter(
        (child) =>
          !isControl(child) ||
          !Object.prototype.hasOwnProperty.call(properties, toDataPathSegments(child.scope)[0]),
      )
      .map((child) => withoutEnclosingFields(child, properties)),
  } as UISchemaElement;
}
