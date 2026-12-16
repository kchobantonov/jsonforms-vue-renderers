import {
  isClockSelectionAllowed,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { Button } from 'ant-design-vue';
import type { VueNode } from 'ant-design-vue/es/_util/type';
import type { Dayjs } from 'dayjs';
import {
  cloneVNode,
  computed,
  defineComponent,
  h,
  isVNode,
  ref,
  watch,
  type Component,
  type Ref,
} from 'vue';

export type TemporalOptions = { showActions?: boolean; okLabel?: string; cancelLabel?: string };
const NoConfirmation = () => null;

// Ant Design Vue 4 exposes the confirmation button through its native picker panel.
function withPickerButton(panel: VueNode, button: Component) {
  if (!isVNode(panel) || !Array.isArray(panel.children)) return panel;
  const children = panel.children.map((child) => {
    if (!isVNode(child) || !child.props?.components?.button) return child;
    return cloneVNode(child, { components: { ...child.props.components, button } });
  });
  return { ...panel, children };
}

export function useClockPickerDialog(
  options: Readonly<Ref<TemporalOptions>>,
  editable: Readonly<Ref<boolean>>,
  blocked?: Readonly<Ref<boolean>>,
  onClose?: () => void,
) {
  const visible = ref(false);
  const open = computed(
    () => editable.value && (options.value.showActions === true ? visible.value : undefined),
  );
  const translate = useTranslator(true);
  const cancelLabel = computed(() => options.value.cancelLabel ?? 'Cancel');
  const okLabel = computed(() => {
    const label = options.value.okLabel;
    return label ? (translate?.value(label, label) ?? label) : undefined;
  });
  function openChange(value: boolean) {
    visible.value = editable.value && value;
    if (!visible.value) onClose?.();
  }
  watch(editable, (enabled) => {
    if (!enabled) openChange(false);
  });

  const Actions = defineComponent({
    inheritAttrs: false,
    props: { disabled: Boolean },
    setup(props, { attrs, slots }) {
      return () =>
        h('span', { style: { display: 'inline-flex', gap: '0.5rem' } }, [
          h(
            Button,
            { size: 'small', onClick: () => openChange(false) },
            () => translate?.value(cancelLabel.value, cancelLabel.value) ?? cancelLabel.value,
          ),
          h(
            Button,
            {
              size: 'small',
              type: 'primary',
              ...attrs,
              disabled: props.disabled || blocked?.value,
            },
            okLabel.value ? () => okLabel.value : slots.default,
          ),
        ]);
    },
  });

  function renderActions(panel: VueNode) {
    return withPickerButton(panel, options.value.showActions === true ? Actions : NoConfirmation);
  }

  return { open, openChange, renderActions };
}

export function useTimePickerSelection(
  options: Readonly<Ref<TemporalOptions>>,
  bounds: Readonly<Ref<ClockPickerBounds>>,
  editable: Readonly<Ref<boolean>>,
  onChange: (date: Dayjs) => void,
) {
  const dialog = useClockPickerDialog(options, editable);
  function allows(date: Dayjs) {
    return isClockSelectionAllowed(bounds.value, date.format('HH:mm:ss'));
  }

  function select(date: Dayjs) {
    if (editable.value && options.value.showActions !== true && allows(date)) onChange(date);
  }

  function renderPanel(panel: VueNode, renderNativePanel?: (panel: VueNode) => VueNode) {
    const native = dialog.renderActions(panel);
    return renderNativePanel?.(native) ?? native;
  }

  return { allows, select, renderPanel, open: dialog.open, openChange: dialog.openChange };
}
