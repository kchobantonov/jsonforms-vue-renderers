import { usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
import { useJsonForms, useTranslator, type RendererProps } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { computed, nextTick, onScopeDispose, ref, type Ref } from 'vue';
import { useJsonFormsButton, type ButtonElement, type FormContext } from '../core/types';

type ButtonState = ReturnType<typeof useJsonFormsButton>['button']['value'];

const reservedButtonOptions = new Set([
  'as',
  'aschild',
  'tag',
  'role',
  'href',
  'to',
  'target',
  'rel',
  'download',
  'replace',
  'type',
  'htmltype',
  'formaction',
  'formtarget',
  'formmethod',
  'formenctype',
  'formnovalidate',
]);

export function nativeActionButtonOptions(options: unknown): Record<string, unknown> {
  if (!options || typeof options !== 'object' || Array.isArray(options)) return {};
  return Object.fromEntries(
    Object.entries(options).filter(
      ([name]) => !reservedButtonOptions.has(name.replace(/-/g, '').toLowerCase()),
    ),
  );
}

function sameCommand(current: ButtonState, requested: ButtonState) {
  return (
    current.enabled &&
    current.visible &&
    current.path === requested.path &&
    current.action === requested.action &&
    current.script === requested.script &&
    isEqual(current.uischema, requested.uischema) &&
    isEqual({ ...current.params }, requested.params)
  );
}

export function useButtonAction(props: RendererProps<ButtonElement>, context?: Ref<FormContext>) {
  const binding = useJsonFormsButton(props);
  const { button, runScript } = binding;
  const form = useJsonForms();
  const pending = usePendingEdits(form);
  const translate = useTranslator(true);
  const iconActionLabel = computed(() => {
    const { icon, label, action, uischema } = button.value;
    if (!icon || label?.trim()) return;
    return action || uischema.name || translate?.value('button.action', 'Action') || 'Action';
  });
  const loading = ref(false);
  let disposed = false;
  onScopeDispose(() => (disposed = true));

  async function settleDrafts() {
    let flushedData: unknown;
    if (!(await pending.resolve(() => (flushedData = cloneDeep(form.core?.data))))) return false;
    // Let a Web Component host's synchronous change handler apply any replacement props.
    await nextTick();
    return !pending.pending.value && isEqual(form.core?.data, flushedData);
  }

  function captureActivation(event: MouseEvent) {
    const target = event.currentTarget as Element | null;
    const actionContext = context?.value;
    const current = button.value;
    if (!current.enabled || !current.visible || !target || !actionContext) return;
    return {
      target,
      actionContext,
      requested: {
        ...current,
        uischema: cloneDeep(current.uischema),
        params: cloneDeep(current.params ?? {}),
      },
    };
  }

  async function click(event: MouseEvent) {
    if (disposed || loading.value) return;
    const activation = captureActivation(event);
    if (!activation) return;
    // Vue refs update synchronously, including before the native disabled state renders.
    loading.value = true;
    try {
      await activate(activation);
    } finally {
      loading.value = false;
    }
  }

  async function activate({
    target,
    actionContext,
    requested,
  }: NonNullable<ReturnType<typeof captureActivation>>) {
    if (!(await settleDrafts()) || disposed || context?.value !== actionContext) return;
    const current = button.value;
    if (!sameCommand(current, requested)) return;
    const { action, script, uischema } = current;
    const { params } = requested;
    if (action !== undefined) {
      await actionContext.fireActionEvent?.(action, params, target, uischema);
    } else if (script) {
      await runScript({
        action: '',
        context: actionContext,
        params,
        $el: target,
        element: uischema,
      });
    }
  }

  return { ...binding, iconActionLabel, loading, click };
}
