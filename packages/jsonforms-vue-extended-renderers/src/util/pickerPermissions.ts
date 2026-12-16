import {
  isControlEditable,
  isReadonlyInputDisabled,
  useTextInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, nextTick, ref, useTemplateRef, watch, type Ref } from 'vue';

type PickerPermissions = Omit<Parameters<typeof isReadonlyInputDisabled>[0], 'readonly'> & {
  readonly?: boolean;
  visible?: boolean;
};

export function useScheduleText(
  control: Readonly<Ref<{ path: string; data?: unknown }>>,
  editable: Readonly<Ref<boolean>>,
  display: () => string | undefined,
  flush: () => void,
  change: (value: string) => void,
) {
  return useTextInput(
    computed(() => ({
      ...control.value,
      display: display(),
      schema: {},
      enabled: editable.value,
      readonly: !editable.value,
    })),
    ref({}),
    flush,
    change,
  );
}

export function useSchedulePickerInput<
  T extends { id: string; enabled: boolean; readonly?: boolean },
>(control: Readonly<Ref<T>>, frameworkProps: () => Record<string, unknown>) {
  const expression = useTemplateRef<{ $el: HTMLElement }>('expression');
  const native = computed(frameworkProps);
  const target = computed(() => ({
    ...control.value,
    enabled: control.value.enabled && native.value.disabled !== true,
    readonly: control.value.readonly || native.value.readonly === true,
  }));
  function inputProps(disabled: boolean, invalid: boolean) {
    return {
      ...native.value,
      id: `${target.value.id}-input`,
      readonly: target.value.readonly,
      disabled,
      'aria-invalid': invalid,
    };
  }
  return { expression, target, inputProps };
}

export function usePickerPermissions(
  control: Readonly<Ref<PickerPermissions>>,
  open: Readonly<Ref<boolean>>,
  reset: () => void,
  expression?: Readonly<Ref<{ $el: HTMLElement } | null>>,
) {
  const permissions = computed(() => ({
    enabled: control.value.enabled,
    readonly: control.value.readonly === true,
    config: control.value.config,
  }));
  const inputDisabled = computed(() => isReadonlyInputDisabled(permissions.value));
  const editable = computed(
    () => isControlEditable(permissions.value) && control.value.visible !== false,
  );

  function focusExpression() {
    const element = expression?.value?.$el;
    if (element?.matches('input')) element.focus();
    else element?.querySelector('input')?.focus();
  }

  watch(
    editable,
    () => {
      const restoreFocus = open.value && permissions.value.readonly && !inputDisabled.value;
      reset();
      if (restoreFocus) void nextTick(focusExpression);
    },
    { flush: 'sync' },
  );
  return { editable, inputDisabled };
}
