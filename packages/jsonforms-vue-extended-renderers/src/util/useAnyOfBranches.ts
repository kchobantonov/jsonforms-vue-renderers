import {
  createCombinatorRenderInfos,
  getI18nKeyPrefixBySchema,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import {
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { computed, shallowRef, watch } from 'vue';
import {
  branchValidator,
  cardDiscriminatorIndex,
  controlDispatchProps,
  getJsonDataType,
  schemaSupportsDataType,
  useOneOfEnclosing,
} from '@chobantonov/jsonforms-vue-renderer-common';

export function useAnyOfBranches(props: RendererProps<ControlElement>) {
  const form = useJsonForms();
  const binding = useJsonFormsControl(props);
  const { control } = binding;
  const translate = useTranslator();
  const chosen = shallowRef<{ index: number; path: string; schema: JsonSchema }>();
  const shared = useOneOfEnclosing(() => control.value.schema);
  watch(
    () => control.value.data,
    (value, previous) => {
      if (value === undefined && previous !== undefined) chosen.value = undefined;
    },
  );

  const enclosing = computed(() => {
    const layout = shared.layout.value;
    if (layout) return controlDispatchProps(control, shared.schema.value, layout);
  });

  const branches = computed(() => {
    const { schema, rootSchema, uischema, path } = control.value;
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
        ...controlDispatchProps(control, info.schema, shared.withoutEnclosingFields(info.uischema)),
        validationSchema: schema.anyOf?.[index],
        validateActiveBranch: uischema.options?.validateActiveBranch as boolean | undefined,
      },
    }));
  });

  const initialTab = computed(() => {
    const { schema, rootSchema, data } = control.value;
    if (data === undefined) return '';
    const schemas = branches.value.map(({ props }) => props.schema);
    const discriminated = cardDiscriminatorIndex(schemas, data);
    if (discriminated >= 0) return String(discriminated);
    const ajv = form.core?.ajv;
    const valid = ajv
      ? schema.anyOf?.findIndex((branch) =>
          branchValidator(ajv, branch, rootSchema)?.(cloneDeep(data)),
        )
      : undefined;
    if ((valid ?? -1) >= 0) return String(valid);
    const fitting = schemas.findIndex((branch) => canEditInBranch(branch, data));
    return String(Math.max(0, fitting));
  });

  const selected = computed({
    get() {
      const { schema, path } = control.value;
      const tracked = chosen.value;
      if (
        tracked?.path === path &&
        isEqual(tracked.schema, schema) &&
        branches.value[tracked.index]
      )
        return String(tracked.index);
      return initialTab.value;
    },
    set(index: string) {
      if (!index) return;
      const { path, schema } = control.value;
      const branch = Number(index);
      if (Number.isInteger(branch) && branches.value[branch])
        chosen.value = { index: branch, path, schema };
    },
  });

  const active = computed(
    () => branches.value[selected.value === '' ? -1 : Number(selected.value)],
  );
  const error = computed(() =>
    control.value.data === undefined ? control.value.errors : undefined,
  );
  const errorId = computed(() => (error.value ? `${control.value.id}-any-of-error` : undefined));
  return { ...binding, branches, selected, enclosing, active, error, errorId };
}

function canEditInBranch(branch: JsonSchema, data: unknown) {
  const type = getJsonDataType(data);
  const types = Array.isArray(branch.type) ? branch.type : [branch.type];
  return (
    types.some((accepted) => !accepted || schemaSupportsDataType(accepted, type)) &&
    (branch.const === undefined || isEqual(branch.const, data)) &&
    (!branch.enum || branch.enum.some((value) => isEqual(value, data))) &&
    (type !== 'object' ||
      branch.required?.every((key) => Object.prototype.hasOwnProperty.call(data, key)) !== false)
  );
}
