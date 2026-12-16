import debounce from 'lodash/debounce';
import { computed, shallowRef, watch, type Ref } from 'vue';
import { usePendingEdits } from './pendingEdits';

type Target = {
  path: string;
  data?: unknown;
  enabled: boolean;
  readonly: boolean;
  visible?: boolean;
};
type Write = { path: string; value: unknown };
type Change = (path: string, value: unknown, displayedValue?: unknown) => void;

export function useDeferredChange(
  target: Readonly<Ref<Target>>,
  dispatch: Change | undefined,
  delay?: number,
) {
  const queued = shallowRef<Write & { source: unknown; displayedValue: unknown }>();
  const pendingValue = computed(() => queued.value?.displayedValue);
  if (!dispatch || delay === undefined)
    return { change: dispatch, flush: () => undefined, cancel: () => undefined, pendingValue };

  let lastWrite: Write | undefined;
  const editable = (target: Target) =>
    target.enabled && !target.readonly && target.visible !== false;
  const isCurrent = (write: NonNullable<typeof queued.value>, current: Target) =>
    editable(current) &&
    write.path === current.path &&
    (Object.is(write.source, current.data) ||
      (lastWrite?.path === current.path && Object.is(lastWrite.value, current.data)));

  const send = () => {
    const write = queued.value;
    queued.value = undefined;
    if (!write || !isCurrent(write, target.value) || Object.is(write.value, target.value.data))
      return;
    lastWrite = write;
    dispatch(write.path, write.value);
  };
  const timer = debounce(send, delay);
  const cancel = () => {
    timer.cancel();
    queued.value = undefined;
  };
  const flush = () => {
    timer.flush();
  };

  watch(
    target,
    (current, previous) => {
      if (
        current.path !== previous.path ||
        (!Object.is(current.data, previous.data) && !Object.is(current.data, lastWrite?.value))
      ) {
        lastWrite = undefined;
      }
      if (queued.value && !isCurrent(queued.value, current)) cancel();
    },
    { flush: 'sync' },
  );
  usePendingEdits().register({ flush, cancel, isPending: () => queued.value !== undefined });

  return {
    flush,
    cancel,
    pendingValue,
    change(path: string, value: unknown, displayedValue: unknown = value) {
      const current = target.value;
      if (!editable(current) || current.path !== path) return;
      queued.value = { path, source: current.data, value, displayedValue };
      if (value == null || value === '') {
        timer.cancel();
        send();
      } else {
        timer();
      }
    },
  };
}
