import { formatCalendarPeriodDate } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { Button } from 'ant-design-vue';
import type { VueNode } from 'ant-design-vue/es/_util/type';
import type { Dayjs } from 'dayjs';
import { computed, h, nextTick, shallowRef, watch, type Ref } from 'vue';
import type { TemporalOptions } from './temporalPanel';

type DateValue = Dayjs | string | null;

export function normalizeDatePickerSelection(
  value: DateValue,
  picker: 'date' | 'month' | 'year',
  bounds: { min?: string; max?: string },
) {
  if (!value || typeof value === 'string' || picker === 'date') return value;
  return formatCalendarPeriodDate(value, picker, bounds);
}

export function useDatePickerSelection(
  options: Readonly<Ref<TemporalOptions>>,
  value: Readonly<Ref<Dayjs | null | undefined>>,
  editable: Readonly<Ref<boolean>>,
  onChange: (date: DateValue) => void,
  allows: (date: Dayjs | string) => boolean,
) {
  const visible = shallowRef(false);
  const draft = shallowRef<Dayjs | string>();
  const staged = computed(() => options.value.showActions === true);
  const open = computed(() => editable.value && (staged.value ? visible.value : undefined));
  const preview = computed(() => draft.value ?? value.value);
  const translate = useTranslator(true);
  let selectedThisTick = false;

  watch([value, staged], () => {
    draft.value = undefined;
  });

  function cancel() {
    draft.value = undefined;
    visible.value = false;
  }
  watch(editable, (enabled) => {
    if (!enabled) cancel();
  });

  function confirm() {
    const next = draft.value;
    if (!editable.value || !next || !allows(next)) return;
    cancel();
    onChange(next);
  }

  function change(next: DateValue) {
    if (!editable.value) return;
    if (!next || !staged.value) {
      cancel();
      onChange(next);
      return;
    }
    if (!allows(next)) return;
    draft.value = next;
    // The native calendar requests closure directly after a selection.
    selectedThisTick = true;
    void nextTick(() => {
      selectedThisTick = false;
    });
  }

  function openChange(next: boolean) {
    if (!staged.value || !editable.value) return;
    if (next) visible.value = true;
    else if (!selectedThisTick) cancel();
  }

  function label(value: string | undefined, fallback: string) {
    const key = value ?? fallback;
    return translate?.value(key, key) ?? key;
  }

  function renderPanel(panel: VueNode, renderNativePanel?: (panel: VueNode) => VueNode) {
    const native = renderNativePanel?.(panel) ?? panel;
    if (!staged.value) return native;
    return h('div', [
      native,
      h(
        'div',
        { style: { display: 'flex', justifyContent: 'end', gap: '0.5rem', padding: '0.5rem' } },
        [
          h(Button, { size: 'small', onClick: cancel }, () =>
            label(options.value.cancelLabel, 'Cancel'),
          ),
          h(
            Button,
            {
              size: 'small',
              type: 'primary',
              disabled: !draft.value || !allows(draft.value),
              onClick: confirm,
            },
            () => label(options.value.okLabel, 'OK'),
          ),
        ],
      ),
    ]);
  }

  return { open, preview, openChange, change, renderPanel };
}
