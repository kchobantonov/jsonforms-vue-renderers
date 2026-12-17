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
import { computed, onScopeDispose, shallowRef, watch, watchEffect } from 'vue';
import {
  authoredReferenceSchema,
  branchValidator,
  cardDiscriminatorIndex,
  controlDispatchProps,
  getJsonDataType,
  resolveBranchReference,
  schemaSupportsDataType,
  useAuthoredReadonly,
  useOneOfEnclosing,
  usePendingEdits,
  useReferencedEnclosingSchema,
} from '@chobantonov/jsonforms-vue-renderer-common';

type BranchTarget = { index: number; path: string; schema: JsonSchema; branchSchema: JsonSchema };

export function useAnyOfBranches(props: RendererProps<ControlElement>) {
  const form = useJsonForms();
  const binding = useJsonFormsControl(props);
  const authored = () => authoredReferenceSchema(props.schema, props.uischema);
  const control = useAuthoredReadonly(binding.control, authored);
  const enclosingSchema = useReferencedEnclosingSchema(() => control.value, authored);
  const translate = useTranslator();
  const pending = usePendingEdits(form);
  const chosen = shallowRef<BranchTarget>();
  const shared = useOneOfEnclosing(() => enclosingSchema.value);
  let switching = false;
  let disposed = false;
  onScopeDispose(() => (disposed = true));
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
    const authoredBranches = schema.anyOf ?? [];
    const labelPath = path || 'root';
    const validateActiveBranch = uischema.options?.validateActiveBranch as boolean | undefined;
    return createCombinatorRenderInfos(
      authoredBranches.map((branch) => resolveBranchReference(branch, rootSchema, form.core?.ajv)),
      rootSchema,
      'anyOf',
      uischema,
      path,
      form.uischemas ?? [],
    ).map((info, index) => ({
      label:
        translate.value(
          (getI18nKeyPrefixBySchema(authoredBranches[index], undefined) ??
            getI18nKeyPrefixBySchema(info.schema, undefined) ??
            `${labelPath}.anyOf.${index}`) + '.label',
          info.label === `anyOf-${index}` ? `Option ${index + 1}` : info.label,
        ) ?? info.label,
      props: {
        ...controlDispatchProps(control, info.schema, shared.withoutEnclosingFields(info.uischema)),
        validationSchema: authoredBranches[index],
        validateActiveBranch,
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

  function branchTarget(key: string | number): BranchTarget | undefined {
    if (key === '') return;
    const index = Number(key);
    const branch = branches.value[index];
    if (!branch) return;
    const { path, schema } = control.value;
    return { index, path, schema, branchSchema: branch.props.schema };
  }

  const currentChoice = computed(() => {
    const target = chosen.value;
    return target && isCurrentBranch(target) ? target : undefined;
  });
  watchEffect(() => {
    if (chosen.value && !currentChoice.value) chosen.value = undefined;
  });

  function isCurrentBranch(target: BranchTarget) {
    return isEqual(target, branchTarget(target.index));
  }

  const selected = computed({
    get() {
      const target = currentChoice.value;
      return target ? String(target.index) : initialTab.value;
    },
    set: (index: string) => void select(index),
  });

  async function select(key: string) {
    if (!canSwitchTab()) return;
    const target = branchTarget(key);
    if (!target) return;
    if (!pending.pending.value) {
      chosen.value = target;
      return;
    }

    await switchAfterPending(target);
  }

  function canSwitchTab() {
    return !switching && !disposed && control.value.visible;
  }

  async function switchAfterPending(target: BranchTarget) {
    const { rootSchema } = control.value;
    let flushed: unknown;
    let settled: boolean;
    switching = true;
    try {
      settled = await pending.resolve(() => {
        flushed = cloneDeep(control.value.data);
      });
    } finally {
      switching = false;
    }
    if (settled && canSwitchTab() && sameFlushedTarget(target, rootSchema, flushed)) {
      chosen.value = target;
    }
  }

  function sameFlushedTarget(target: BranchTarget, rootSchema: JsonSchema, data: unknown) {
    const current = control.value;
    return (
      isCurrentBranch(target) &&
      isEqual(current.rootSchema, rootSchema) &&
      isEqual(current.data, data)
    );
  }

  const active = computed(
    () => branches.value[selected.value === '' ? -1 : Number(selected.value)],
  );
  const error = computed(() =>
    control.value.data === undefined ? control.value.errors : undefined,
  );
  const errorId = computed(() => (error.value ? `${control.value.id}-any-of-error` : undefined));
  return { ...binding, control, branches, selected, enclosing, active, error, errorId };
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
