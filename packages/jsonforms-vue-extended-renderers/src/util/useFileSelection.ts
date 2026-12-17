import { encode, type JsonSchema, type UISchemaElement } from '@jsonforms/core';
import {
  arrayItemConstraints,
  authoredReferenceSchema,
  containsRemovalGuard,
  isReadonlyInputDisabled,
  useOwnedAdditionalErrors,
  usePendingEdits,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { resolveFileItemSchema } from '../core/fileSchema';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, inject, onMounted, ref, shallowRef, watch, type Ref } from 'vue';
import { AuthoredCellSchema } from './authoredCellSchema';

type LimitKey =
  | 'formatMinimum'
  | 'formatMaximum'
  | 'formatExclusiveMinimum'
  | 'formatExclusiveMaximum';
type FileSchema = JsonSchema & Partial<Record<LimitKey, unknown>> & { contentMediaType?: string };
type FileOptions = Partial<Record<LimitKey, unknown>> & {
  focus?: boolean;
  accept?: unknown;
  restrict?: boolean;
  clearable?: boolean;
};
type FileTarget = {
  path: string;
  data: unknown;
  schema: FileSchema;
  rootSchema?: JsonSchema;
  uischema?: UISchemaElement;
  label?: string;
  errors?: string;
  readonly: boolean;
  enabled: boolean;
  visible: boolean;
  config?: { separateReadonlyFromDisabled?: boolean };
};
type FileOperationFeedback = {
  key: string;
  fallback: string;
  params?: Record<string, unknown>;
  severity: 'warning' | 'error';
};

function finiteByteLimit(value: unknown): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return;
  const bytes = Number(value);
  return Number.isFinite(bytes) && bytes >= 0 ? bytes : undefined;
}

function resolveFileAccept(accept: unknown, contentMediaType: unknown) {
  if (typeof accept === 'string') return accept;
  if (typeof contentMediaType !== 'string') return;
  const mediaType = contentMediaType.split(';', 1)[0].trim();
  return /^[a-z0-9!#$&^_.+-]+\/(?:[a-z0-9!#$&^_.+-]+|\*)$/i.test(mediaType) ? mediaType : undefined;
}

function fileSizeIssue(size: number, schema: FileSchema, options: FileOptions) {
  const limit = (key: LimitKey) => finiteByteLimit(options[key]) ?? finiteByteLimit(schema[key]);
  const max = limit('formatMaximum');
  const exclusiveMax = limit('formatExclusiveMaximum');
  const min = limit('formatMinimum');
  const exclusiveMin = limit('formatExclusiveMinimum');
  if (max !== undefined && size > max) {
    return {
      key: 'formatMaximum',
      limit: max,
      message: `Choose a file no larger than ${max} bytes.`,
    };
  }
  if (exclusiveMax !== undefined && size >= exclusiveMax) {
    return {
      key: 'formatExclusiveMaximum',
      limit: exclusiveMax,
      message: `Choose a file smaller than ${exclusiveMax} bytes.`,
    };
  }
  if (min !== undefined && size < min) {
    return { key: 'formatMinimum', limit: min, message: `Choose a file at least ${min} bytes.` };
  }
  if (exclusiveMin !== undefined && size <= exclusiveMin) {
    return {
      key: 'formatExclusiveMinimum',
      limit: exclusiveMin,
      message: `Choose a file larger than ${exclusiveMin} bytes.`,
    };
  }
}

function encodedFile(dataUrl: string, name: string, format?: string): string {
  if (format === 'uri') return dataUrl;
  if (format === 'binary') {
    return dataUrl.replace(';base64,', `;filename=${encodeURIComponent(name)};base64,`);
  }
  return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

function nameFromEncodedFile(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('data:')) return;
  const headerEnd = value.indexOf(',');
  if (headerEnd < 0) return;
  const encoded = /(?:^|;)filename=([^;]*)/i.exec(value.slice(5, headerEnd))?.[1];
  if (!encoded) return;
  try {
    return decodeURIComponent(encoded);
  } catch {
    return undefined;
  }
}

export function getEncodedFileNames(value: unknown): string {
  const files = Array.isArray(value) ? value : [value];
  return files.map(nameFromEncodedFile).filter(Boolean).join(' ');
}

type Attachment = { value: unknown; size?: number; name?: string };
function appendAttachments(
  existing: Attachment[],
  incoming: Attachment[],
  uniqueItems: boolean | undefined,
) {
  const next = [...existing];
  for (const entry of incoming) {
    if (!uniqueItems || !next.some(({ value }) => value === entry.value)) next.push(entry);
  }
  return next;
}

type FileValue = string | unknown[] | undefined;
type Batch = {
  files: File[];
  source: unknown;
  path: string;
  format?: string;
  multiple: boolean;
  converted: Attachment[];
  reader?: FileReader;
};

function sameValue(left: unknown, right: unknown): boolean {
  return (
    Object.is(left, right) ||
    (Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => Object.is(value, right[index])))
  );
}

function snapshotValue(value: unknown) {
  return Array.isArray(value) ? value.slice() : value;
}

export function useFileSelection(
  control: Readonly<Ref<FileTarget>>,
  options: Readonly<Ref<FileOptions>>,
  onChange: (value: FileValue) => void,
  clearValue?: string,
  focusPicker?: () => void,
  dispatchSchema?: () => JsonSchema,
) {
  const translate = useTranslator();
  const form = useJsonForms(true);
  const authoredCell = inject(AuthoredCellSchema, undefined);
  const active = shallowRef<Batch>();
  const reading = computed(() => active.value !== undefined);
  const progress = ref<number>();
  const operationFeedback = ref<FileOperationFeedback>();
  const selectedFile = shallowRef<File>();
  const metadata = shallowRef<Attachment[]>([]);
  const multiple = computed(() => control.value.schema.type === 'array');
  const rootSchema = computed(
    () => control.value.rootSchema ?? form?.core?.schema ?? control.value.schema,
  );
  const fileSchema = computed<FileSchema>(() => {
    const { schema } = control.value;
    return resolveFileItemSchema(schema, rootSchema.value) ?? schema;
  });
  const values = computed<unknown[]>(() => {
    const value = control.value.data;
    if (multiple.value) return Array.isArray(value) ? value : [];
    return typeof value === 'string' ? [value].filter(Boolean) : [];
  });
  const attachments = computed(() =>
    values.value.map((value, index) =>
      Object.is(metadata.value[index]?.value, value) ? metadata.value[index] : { value },
    ),
  );
  const names = computed(() =>
    attachments.value.map(
      ({ name, value }, index) =>
        name ??
        nameFromEncodedFile(value) ??
        (multiple.value
          ? translate.value('file.numberedAttachment', `Attachment ${index + 1}`, {
              number: index + 1,
            })
          : translate.value('file.attachment', 'Attachment')),
    ),
  );
  const displayName = computed(() => selectedFile.value?.name ?? names.value[0]);
  const selectLabel = computed(() =>
    multiple.value
      ? translate.value('file.chooseFiles', 'Choose files')
      : translate.value('file.chooseFile', 'Choose file'),
  );
  const clearLabel = computed(() =>
    multiple.value
      ? translate.value('file.clearAll', 'Clear all attachments')
      : translate.value('file.clear', 'Clear value'),
  );
  const readingLabel = computed(() => translate.value('file.reading', 'Attaching file…'));
  const abortLabel = computed(() => translate.value('file.cancel', 'Cancel attachment'));
  const editable = computed(() => {
    const { enabled, readonly, visible } = control.value;
    return enabled && !readonly && visible;
  });
  const inspectReadonly = computed(
    () => control.value.readonly && !isReadonlyInputDisabled(control.value),
  );
  const attachmentList = computed(() => ({
    names: multiple.value || inspectReadonly.value ? names.value : [],
    inspection: inspectReadonly.value,
    label: inspectReadonly.value ? control.value.label || control.value.schema.title : undefined,
  }));
  const accept = computed(() =>
    resolveFileAccept(options.value.accept, fileSchema.value.contentMediaType),
  );
  const restricted = computed(() => options.value.restrict !== false);
  const constraintSchema = computed(() => {
    const { schema, uischema, path } = control.value;
    const cell = authoredCell?.();
    if (cell?.path === path) return cell.schema;
    const authored = dispatchSchema?.();
    return (authored && uischema && authoredReferenceSchema(authored, uischema)) || schema;
  });
  const constraints = computed(() =>
    arrayItemConstraints(
      constraintSchema.value,
      rootSchema.value,
      form?.core?.ajv,
      control.value.schema,
    ),
  );
  const containsGuard = computed(() =>
    multiple.value && restricted.value
      ? containsRemovalGuard(form?.core?.ajv, constraintSchema.value, rootSchema.value)
      : undefined,
  );

  function canReduce(count: number) {
    return (
      editable.value &&
      options.value.clearable !== false &&
      (!multiple.value || !restricted.value || count >= constraints.value.minItems)
    );
  }

  function canRemoveAt(index: number) {
    return (
      !!attachments.value[index] &&
      canReduce(attachments.value.length - 1) &&
      containsGuard.value?.(values.value, [index]) !== false
    );
  }

  const canRemove = computed(() => attachments.value.some((_, index) => canRemoveAt(index)));
  const canClear = computed(
    () =>
      canReduce(0) &&
      containsGuard.value?.(
        values.value,
        attachments.value.map((_, index) => index),
      ) !== false,
  );
  const showClear = computed(() => canClear.value && names.value.length > 0 && !reading.value);
  let lastWrite: { value: unknown } | undefined;

  const ownedErrors = computed(() => {
    const path = control.value.path;
    const instancePath = path ? '/' + path.split('.').map(encode).join('/') : '';
    return attachments.value.flatMap(({ size }, index) => {
      const issue =
        size === undefined ? undefined : fileSizeIssue(size, fileSchema.value, options.value);
      return issue
        ? [
            {
              instancePath,
              schemaPath: '',
              keyword: issue.key,
              params: { limit: issue.limit, size, ...(multiple.value ? { index } : {}) },
              message: multiple.value
                ? translate.value(
                    'file.attachmentError',
                    `${names.value[index]}: ${issueText(issue)}`,
                    { name: names.value[index], reason: issueText(issue) },
                  )
                : issueText(issue),
            },
          ]
        : [];
    });
  });
  const connected = useOwnedAdditionalErrors(ownedErrors);
  const feedback = computed(() => {
    const operation = operationFeedback.value;
    if (operation) {
      return {
        message: translate.value(operation.key, operation.fallback, operation.params),
        severity: operation.severity,
      };
    }
    if (!connected.value && ownedErrors.value.length) {
      return {
        message: ownedErrors.value.map(({ message }) => message).join(' '),
        severity: 'error' as const,
      };
    }
  });

  function stop() {
    const reader = active.value?.reader;
    active.value = undefined;
    progress.value = undefined;
    if (reader) {
      reader.onload = reader.onerror = reader.onabort = reader.onprogress = null;
      reader.abort();
    }
  }

  function cancel() {
    stop();
    selectedFile.value = undefined;
    operationFeedback.value = undefined;
  }

  function write(next: Attachment[], value: FileValue) {
    metadata.value = next;
    lastWrite = { value: snapshotValue(value) };
    onChange(value);
  }

  function clear() {
    if (!editable.value) return;
    cancel();
    if (canClear.value) write([], multiple.value ? [] : clearValue);
  }

  function remove(index: number) {
    if (!canRemoveAt(index)) return;
    cancel();
    const next = attachments.value.filter((_, position) => position !== index);
    write(
      next,
      next.map(({ value }) => value),
    );
  }

  function clearAndFocus() {
    if (!canClear.value) return;
    focusPicker?.();
    clear();
  }

  function abortAndFocus() {
    if (!reading.value || !editable.value) return;
    focusPicker?.();
    clear();
  }

  function removeAndFocus(index: number) {
    if (!canRemoveAt(index)) return;
    focusPicker?.();
    remove(index);
  }

  watch(
    [
      () => control.value.path,
      () => snapshotValue(control.value.data),
      () => fileSchema.value.format,
      multiple,
      editable,
    ],
    ([path, data, format, isMultiple, canEdit], [oldPath, oldData, oldFormat, wasMultiple]) => {
      const replaced =
        !sameValue(data, oldData) && (!lastWrite || !sameValue(data, lastWrite.value));
      if (path !== oldPath || format !== oldFormat || isMultiple !== wasMultiple || replaced) {
        metadata.value = [];
        lastWrite = undefined;
        cancel();
      } else if (!canEdit && reading.value) {
        cancel();
      }
    },
    { flush: 'sync' },
  );
  usePendingEdits().register({ isPending: () => reading.value, cancel });

  function issueText(issue: NonNullable<ReturnType<typeof fileSizeIssue>>) {
    return translate.value(`error.${issue.key}`, issue.message, { limit: issue.limit });
  }

  function warnAboutSize(files: File[]) {
    if (!restricted.value) return false;
    for (const file of files) {
      const issue = fileSizeIssue(file.size, fileSchema.value, options.value);
      if (!issue) continue;
      operationFeedback.value = {
        key: `error.${issue.key}`,
        fallback: issue.message,
        params: { limit: issue.limit },
        severity: 'warning',
      };
      return true;
    }
    return false;
  }

  function warnAboutCount(count: number) {
    const maximum = constraints.value.maxItems;
    if (!multiple.value || !restricted.value || count <= maximum) return false;
    operationFeedback.value = {
      key: 'file.maxItems',
      fallback: `Choose no more than ${maximum} attachments.`,
      params: { limit: maximum },
      severity: 'warning',
    };
    return true;
  }

  function warnAboutIncomingCount(count: number) {
    return (
      multiple.value &&
      !constraints.value.uniqueItems &&
      warnAboutCount(attachments.value.length + count)
    );
  }

  function matchesTarget(batch: Batch) {
    const { data, path } = control.value;
    return (
      editable.value &&
      path === batch.path &&
      multiple.value === batch.multiple &&
      fileSchema.value.format === batch.format &&
      sameValue(data, batch.source)
    );
  }

  function finish(batch: Batch) {
    if (!matchesTarget(batch)) {
      cancel();
      return;
    }
    active.value = undefined;
    progress.value = undefined;
    if (warnAboutSize(batch.files)) {
      selectedFile.value = undefined;
      return;
    }

    if (!multiple.value) {
      const attachment = batch.converted[0];
      write([attachment], attachment.value as string);
      return;
    }

    const next = appendAttachments(
      attachments.value,
      batch.converted,
      constraints.value.uniqueItems,
    );
    if (!warnAboutCount(next.length) && next.length > attachments.value.length) {
      write(
        next,
        next.map(({ value }) => value),
      );
    }
  }

  function read(batch: Batch, index: number) {
    if (active.value !== batch) return;
    const file = batch.files[index];
    if (!file) {
      finish(batch);
      return;
    }
    const reader = new FileReader();
    batch.reader = reader;

    function fail() {
      if (active.value !== batch || batch.reader !== reader) return;
      cancel();
      operationFeedback.value = {
        key: 'file.readError',
        fallback: 'Failed to process file.',
        severity: 'error',
      };
    }

    reader.onload = () => {
      if (active.value !== batch || batch.reader !== reader) return;
      if (typeof reader.result !== 'string') {
        fail();
        return;
      }
      batch.converted.push({
        value: encodedFile(reader.result, file.name, batch.format),
        name: file.name,
        size: file.size,
      });
      read(batch, index + 1);
    };
    reader.onerror = fail;
    reader.onabort = fail;
    reader.onprogress = (event) => {
      if (
        active.value === batch &&
        batch.reader === reader &&
        event.lengthComputable &&
        event.total > 0
      ) {
        progress.value = ((index + event.loaded / event.total) / batch.files.length) * 100;
      }
    };
    try {
      reader.readAsDataURL(file);
    } catch {
      fail();
    }
  }

  function pick(selection: File | File[]) {
    if (!editable.value) return;
    const candidates = Array.isArray(selection) ? selection : [selection];
    const files = multiple.value ? candidates : candidates.slice(0, 1);
    if (!files.length) {
      clear();
      return;
    }
    cancel();
    if (warnAboutSize(files) || warnAboutIncomingCount(files.length)) return;
    if (!multiple.value) selectedFile.value = files[0];
    const batch: Batch = {
      files,
      source: snapshotValue(control.value.data),
      path: control.value.path,
      format: fileSchema.value.format,
      multiple: multiple.value,
      converted: [],
    };
    active.value = batch;
    read(batch, 0);
  }

  function selectFiles(files: File | File[] | null, input?: HTMLInputElement | null) {
    if (input) input.value = '';
    pick(files ?? []);
  }

  function selectFromInput(event: Event) {
    if (!(event.target instanceof HTMLInputElement)) return;
    const input = event.target;
    selectFiles(Array.from(input.files ?? []), input);
  }

  return {
    pick,
    selectFiles,
    selectFromInput,
    clear,
    clearAndFocus,
    abortAndFocus,
    remove,
    removeAndFocus,
    canClear,
    showClear,
    canRemove,
    canRemoveAt,
    multiple,
    names,
    attachmentList,
    selectedFile,
    displayName,
    selectLabel,
    clearLabel,
    reading,
    readingLabel,
    abortLabel,
    progress,
    feedback,
    editable,
    inspectReadonly,
    accept,
  };
}

export function useRendererFileSelection(
  control: Readonly<Ref<FileTarget>>,
  options: Readonly<Ref<FileOptions>>,
  handleChange: (path: string, value: FileValue) => void,
  picker: {
    clearValue: string | undefined;
    focus: () => void;
    schema: () => JsonSchema;
    disabled?: () => boolean;
    inCell?: () => boolean;
    presentation?: () =>
      | { required?: boolean; description?: string; persistentHint?: boolean }
      | undefined;
  },
) {
  const target = computed(() => ({
    ...control.value,
    enabled: control.value.enabled && !picker.disabled?.(),
  }));
  const selection = useFileSelection(
    target,
    options,
    (value) => handleChange(control.value.path, value),
    picker.clearValue,
    picker.focus,
    picker.schema,
  );
  const tableCellLabel = useTableCellLabel();
  const translate = useTranslator();
  const fieldLabel = computed(() => (picker.inCell?.() ? tableCellLabel() : undefined));
  const selectAccessibleLabel = computed(() => {
    const label = fieldLabel.value ?? control.value.label;
    if (!label) return undefined;
    const action = selection.selectLabel.value;
    return translate.value('file.chooseFor', `${action} for ${label}`, { action, label });
  });
  const chooserInvalid = computed(() => !!control.value.errors || undefined);
  const chooserFeedback = computed(() => {
    const field = picker.presentation?.();
    return control.value.errors || (field?.persistentHint ? field.description : undefined);
  });
  const chooserDescription = computed(
    () =>
      [
        picker.presentation?.()?.required && translate.value('control.required', 'Required field'),
        chooserFeedback.value,
      ]
        .filter(Boolean)
        .join(' ') || undefined,
  );
  const attachmentList = computed(() => ({
    ...selection.attachmentList.value,
    label: fieldLabel.value ?? selection.attachmentList.value.label,
  }));
  onMounted(() => {
    if (options.value.focus === true && selection.editable.value) picker.focus();
  });
  return {
    ...selection,
    fieldLabel,
    selectAccessibleLabel,
    chooserInvalid,
    chooserFeedback,
    chooserDescription,
    attachmentList,
  };
}
