import {
  composePaths,
  createAjv,
  createControlElement,
  createDefaultValue,
  type ControlElement,
  type JsonSchema,
  type JsonSchema7,
} from '@jsonforms/core';
import { useJsonForms, useTranslator, type useJsonFormsControl } from '@jsonforms/vue';
import {
  computed,
  provide,
  proxyRefs,
  ref,
  shallowRef,
  toRaw,
  watch,
  type ComponentPublicInstance,
  type ComputedRef,
  type InjectionKey,
} from 'vue';
import {
  needsDestructiveConfirmation,
  type ConfirmationConfig,
  type CollectionRemoveDialogState,
  usePendingEdits,
  additionalPropertyEditorSchema,
  additionalPropertyNameError,
  additionalPropertySchema,
  createPropertyNameValidator,
  dynamicPropertyKeys,
  objectProperties,
  ownsProperty,
  propertyValueReadonly,
  requiresLiteralEditor,
  useCollectionPages,
  type CollectionPagination,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { useCurrentConditionalProjection } from './useConditionalFields';
import { usePropertyNameFeedback, useRejectedPropertyMessages } from './objectValidation';
type AdditionalPropertiesConfig = ConfirmationConfig & {
  restrict?: boolean;
  allowEmptyPropertyNames?: boolean;
  allowAdditionalPropertiesIfMissing?: boolean;
  jsonformsExtended?: { additionalProperties?: { pagination?: CollectionPagination } };
};

interface ObjectControl {
  data: unknown;
  path: string;
  schema: JsonSchema;
  rootSchema: JsonSchema;
  uischema: ControlElement;
  config?: AdditionalPropertiesConfig;
  visible: boolean;
  readonly?: boolean;
  enabled: boolean;
}

export interface AdditionalPropertySectionProps {
  input: Pick<ReturnType<typeof useJsonFormsControl>, 'control' | 'handleChange'>;
  embedded?: boolean;
}

export function useAdditionalPropertySection(
  props: AdditionalPropertySectionProps,
  dynamicPropertyContext: InjectionKey<boolean>,
) {
  const t = useTranslator();
  provide(dynamicPropertyContext, true);
  const control = computed(() => props.input.control.value);
  const editor = proxyRefs(
    useAdditionalProperties(control, (path, data) => props.input.handleChange(path, data)),
  );
  const sectionTitle = computed(() => {
    const additional = (control.value.schema as JsonSchema7).additionalProperties;
    const title = typeof additional === 'object' && additional?.title;
    if (typeof title === 'string' && title) return title;
    if (props.embedded && !editor.rejectedProperties.length)
      return t.value('additionalProperties.title', 'Additional properties');
  });
  return { control, editor, sectionTitle, t };
}

function literalValueOnChange(previous: unknown, value: unknown) {
  return value === undefined && typeof previous === 'string' ? '' : value;
}

export function useAdditionalProperties(
  control: ComputedRef<ObjectControl>,
  handleChange: (path: string, value: unknown) => void,
) {
  const t = useTranslator();
  const form = useJsonForms(true);
  const rejectedProperties = useRejectedPropertyMessages(control);
  const { nameMessage, formatNameErrors } = usePropertyNameFeedback(control);
  let fallbackAjv: ReturnType<typeof createAjv> | undefined;
  const pendingEdits = usePendingEdits();
  const data = computed(() => objectProperties(control.value.data));
  const schema = computed(() => control.value.schema as JsonSchema7);
  const rootSchema = computed(() => control.value.rootSchema);
  const validator = computed(() => form?.core?.ajv);
  const options = computed(() => control.value.uischema.options);
  const config = computed(() => control.value.config);
  const enabled = computed(
    () => control.value.visible && control.value.enabled && !control.value.readonly,
  );
  const restrict = computed(() => (options.value?.restrict ?? config.value?.restrict) !== false);
  const conditional = useCurrentConditionalProjection(() => control.value.path);
  const reserved = computed(() => conditional.value?.known);
  const keys = computed(() => dynamicPropertyKeys(schema.value, data.value, reserved.value));
  const count = computed(() => Object.keys(data.value).length);
  const newPropertyName = ref('');
  const renameValue = ref('');
  const renameRequest = shallowRef<ReturnType<typeof request>>();
  const deleteRequest = shallowRef<ReturnType<typeof request>>();
  const renameOpen = computed(() => !!renameRequest.value);
  const rows = new Map<string, HTMLElement>();
  let renameFocus: { name: string; path: string } | undefined;
  const deleteOpen = computed(() => !!deleteRequest.value);
  let deleteFocus: { trigger: HTMLElement; section: HTMLElement | null; path: string } | undefined;

  const pagination = computed(
    () =>
      options.value?.additionalProperties?.pagination ??
      config.value?.jsonformsExtended?.additionalProperties?.pagination ??
      true,
  );
  const { visibleKeys, revealIndex, ...pages } = useCollectionPages(
    keys,
    pagination,
    computed(() => control.value.path),
    pendingEdits.resolve,
    focusRow,
  );
  const total = computed(() => keys.value.length);
  const pagerProps = computed(() => ({
    total: total.value,
    page: pages.page.value,
    pageCount: pages.pageCount.value,
    pageSize: pages.pageSize.value,
    pageSizes: pages.pageSizes.value,
    issues: pages.issues.value,
  }));

  function setRow(name: string, element: Element | ComponentPublicInstance | null) {
    if (element instanceof HTMLElement) rows.set(name, element);
    else rows.delete(name);
  }

  function focusRow(name: string) {
    rows.get(name)?.focus();
  }

  function restoreRenameFocus(event?: Event) {
    const target = renameFocus;
    renameFocus = undefined;
    if (!target || target.path !== control.value.path || renameOpen.value) return;
    event?.preventDefault();
    focusRow(target.name);
  }

  const validateName = computed(() =>
    createPropertyNameValidator(
      schema.value,
      rootSchema.value,
      validator.value ?? (fallbackAjv ??= createAjv()),
      formatNameErrors,
    ),
  );

  function nameError(name: string, previous?: string) {
    return additionalPropertyNameError(
      name,
      schema.value,
      data.value,
      (options.value?.allowEmptyPropertyNames ?? config.value?.allowEmptyPropertyNames) === true,
      validateName.value,
      t.value,
      reserved.value,
      previous,
      validator.value,
    );
  }

  const addNameError = computed(() => nameError(newPropertyName.value));
  const newPropertyError = computed(() => (newPropertyName.value === '' ? '' : addNameError.value));
  const addPropertyDisabled = computed(
    () =>
      !enabled.value ||
      !!addNameError.value ||
      (restrict.value && count.value >= (schema.value.maxProperties ?? Number.POSITIVE_INFINITY)),
  );
  const renameError = computed(() =>
    renameOpen.value ? nameError(renameValue.value, renameRequest.value?.name) : '',
  );
  const renameDisabled = computed(() => {
    const target = renameRequest.value;
    return !target || !canRename(target.name) || !!renameError.value;
  });

  function canEdit(name: string) {
    return (
      enabled.value && keys.value.includes(name) && !propertyValueReadonly(valueSchemaFor(name))
    );
  }

  function canRename(name: string) {
    return canEdit(name) && !(restrict.value && schema.value.required?.includes(name));
  }

  function canDelete(name: string) {
    return canRename(name) && (!restrict.value || count.value > (schema.value.minProperties ?? 0));
  }

  function write(next: Record<string, unknown>) {
    handleChange(control.value.path, next);
  }

  function reveal(name: string, next: Record<string, unknown>) {
    const index = dynamicPropertyKeys(schema.value, next, reserved.value).indexOf(name);
    revealIndex(index);
  }

  function addProperty() {
    if (addPropertyDisabled.value) return;
    const name = newPropertyName.value;
    const valueSchema = valueSchemaFor(name);
    const next = { ...data.value, [name]: createDefaultValue(valueSchema, rootSchema.value) };
    write(next);
    reveal(name, next);
    newPropertyName.value = '';
  }

  function request(name: string) {
    return { name, data: control.value.data, path: control.value.path, value: data.value[name] };
  }

  function isCurrent(target: ReturnType<typeof request>) {
    return (
      target.path === control.value.path &&
      target.data === control.value.data &&
      ownsProperty(data.value, target.name) &&
      Object.is(target.value, data.value[target.name])
    );
  }

  function openRename(name: string) {
    if (!canRename(name)) return;
    renameFocus = undefined;
    renameValue.value = name;
    renameRequest.value = request(name);
  }

  function closeRename(name: string) {
    renameFocus = { name, path: control.value.path };
    renameRequest.value = undefined;
  }

  function cancelRename() {
    const target = renameRequest.value;
    if (target) closeRename(target.name);
  }

  function confirmRename() {
    const target = renameRequest.value;
    if (!target || !isCurrent(target) || renameDisabled.value) return;
    const { name } = target;
    const nextName = renameValue.value;
    closeRename(nextName);
    if (name === nextName) return;
    const next = Object.fromEntries(
      Object.entries(data.value).map(([key, value]) => [key === name ? nextName : key, value]),
    );
    write(next);
    reveal(nextName, next);
  }

  function requestDelete(name: string, event?: MouseEvent) {
    if (deleteOpen.value || !canDelete(name)) return;
    const target = request(name);
    if (
      needsDestructiveConfirmation(
        target.value,
        'delete',
        'additionalProperties',
        options.value,
        config.value,
      )
    ) {
      const trigger = event?.currentTarget;
      if (trigger instanceof HTMLElement) {
        deleteFocus = { trigger, section: trigger.closest('section'), path: target.path };
      }
      deleteRequest.value = target;
      return;
    }
    remove(name);
  }

  function remove(name: string) {
    const next = { ...data.value };
    delete next[name];
    write(next);
  }

  function cancelDelete() {
    deleteRequest.value = undefined;
  }

  function confirmDelete() {
    const target = deleteRequest.value;
    cancelDelete();
    if (target && isCurrent(target) && canDelete(target.name)) remove(target.name);
  }

  function restoreDeleteFocus(event?: Event) {
    const target = deleteFocus;
    deleteFocus = undefined;
    if (!target || target.path !== control.value.path || deleteOpen.value) return;
    event?.preventDefault();
    const { trigger, section } = target;
    const destination = trigger.isConnected && !trigger.matches(':disabled') ? trigger : section;
    destination?.focus({ preventScroll: true });
  }

  const deleteDialog = {
    isConfirming: deleteOpen,
    confirmation: computed(() => ({
      title: t.value('confirm.delete.title', 'Delete property?'),
      message: t.value('confirm.delete.message', 'Delete the selected property?'),
      cancel: t.value('confirm.decline', 'Cancel'),
      accept: t.value('confirm.accept', 'Confirm'),
    })),
    confirmRemoval: confirmDelete,
    cancelRemoval: cancelDelete,
    restoreFocus: restoreDeleteFocus,
  } satisfies CollectionRemoveDialogState;

  function updateLiteralValue(name: string, previous: unknown, value: unknown): boolean {
    if (!canEdit(name) || !Object.is(toRaw(data.value[name]), toRaw(previous))) return false;
    const next = literalValueOnChange(previous, value);
    if (next === undefined) return false;
    write({ ...data.value, [name]: next });
    return true;
  }

  watch([() => control.value.data, () => control.value.path, enabled], () => {
    renameRequest.value = undefined;
    cancelDelete();
  });

  // A value-only write does not change the schema or VNode identity of a row.
  const schemaCache = new Map<string, JsonSchema>();
  watch([schema, rootSchema, validator], () => schemaCache.clear(), { flush: 'sync' });
  function valueSchemaFor(name: string) {
    const cached = schemaCache.get(name);
    if (cached) return cached;
    const valueSchema = additionalPropertyEditorSchema(
      additionalPropertySchema(schema.value, rootSchema.value, name, validator.value),
      name,
    );
    schemaCache.set(name, valueSchema);
    return valueSchema;
  }

  const items = computed(() =>
    visibleKeys.value.map((name) => {
      const valueSchema = valueSchemaFor(name);
      const uischema = createControlElement('#');
      uischema.label = name || false;
      return {
        name,
        nameError: nameMessage(name),
        schema: valueSchema,
        uischema,
        literal: requiresLiteralEditor(name),
        path: composePaths(control.value.path, name),
        segments: [...(control.value.path ? control.value.path.split('.') : []), name],
        value: data.value[name],
        readonly: !canEdit(name),
      };
    }),
  );

  return {
    items,
    rejectedProperties,
    enabled,
    total,
    pagerProps,
    ...pages,
    setRow,
    restoreRenameFocus,
    newPropertyName,
    newPropertyError,
    addPropertyDisabled,
    addProperty,
    renameValue,
    renameOpen,
    renameError,
    renameDisabled,
    canRename,
    openRename,
    cancelRename,
    confirmRename,
    deleteOpen,
    canDelete,
    requestDelete,
    cancelDelete,
    confirmDelete,
    deleteDialog,
    updateLiteralValue,
  };
}
