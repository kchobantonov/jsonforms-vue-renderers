import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import isEqual from 'lodash/isEqual';
import { computed, ref, watch, type ComputedRef } from 'vue';
import { useOwnedAdditionalErrors } from '../validation/additionalErrors';
import { isolateValueSchema } from '../objects/isolatedSchema';
import { isMixedValueSchema } from './mixed';
import { resolveMixedLayout } from './mixedPresentation';
import { usePendingEdits } from '../interaction/pendingEdits';

interface MixedJsonControl {
  data: unknown;
  path: string;
  schema: JsonSchema;
  rootSchema: JsonSchema;
  uischema: UISchemaElement;
  config?: Parameters<typeof resolveMixedLayout>[1];
  visible: boolean;
  enabled: boolean;
  readonly?: boolean;
}

const serialize = (value: unknown) => JSON.stringify(value, null, 2) ?? '';
const pointer = (path: string) =>
  path
    ? '/' +
      path
        .split('.')
        .map((segment) => segment.replace(/~/g, '~0').replace(/\//g, '~1'))
        .join('/')
    : '';

export function useMixedJsonDraft(
  control: ComputedRef<MixedJsonControl>,
  handleChange: (path: string, value: unknown) => void,
  convertJson?: () => boolean,
) {
  const t = useTranslator();
  const mixed = computed(() => {
    const { uischema, config, schema } = control.value;
    return resolveMixedLayout(uischema, config) === 'code' && isMixedValueSchema(schema);
  });
  const active = computed(() => mixed.value || convertJson?.() === true);
  const editable = computed(() => {
    const { enabled, readonly, visible } = control.value;
    return active.value && enabled && !readonly && visible;
  });

  const text = ref(serialize(control.value.data));
  const invalid = ref(false);
  let acknowledgement: { path: string; value: unknown } | undefined;
  function reset() {
    acknowledgement = undefined;
    invalid.value = false;
    text.value = serialize(control.value.data);
  }

  watch(
    [() => control.value.path, () => control.value.data, editable, mixed],
    ([path, value, enabled], [previousPath]) => {
      if (
        enabled &&
        path === previousPath &&
        acknowledgement?.path === path &&
        isEqual(value, acknowledgement.value)
      ) {
        acknowledgement = undefined;
        return;
      }
      reset();
    },
    { flush: 'sync' },
  );

  function update(value: string) {
    if (!editable.value) return;
    let parsed: unknown;
    text.value = value;
    try {
      parsed = JSON.parse(value);
    } catch {
      invalid.value = true;
      return;
    }
    invalid.value = false;
    const { path, data } = control.value;
    if (isEqual(parsed, data)) return;
    acknowledgement = { path, value: parsed };
    handleChange(path, parsed);
  }

  const message = computed(() =>
    editable.value && invalid.value ? t.value('editor.invalidJson', 'Enter valid JSON.') : '',
  );
  const errors = computed<ErrorObject[]>(() =>
    message.value
      ? [
          {
            instancePath: pointer(control.value.path),
            schemaPath: '#',
            keyword: 'invalidJson',
            params: {},
            message: message.value,
          },
        ]
      : [],
  );
  useOwnedAdditionalErrors(errors);
  usePendingEdits().register({ cancel: reset, isBlocked: () => !!message.value });

  const section = computed(() => control.value.schema);
  const doc = computed(() => control.value.rootSchema);
  const schema = computed(() =>
    mixed.value ? isolateValueSchema(section.value, doc.value) : undefined,
  );
  return { active, mixed, text, message, schema, update };
}
