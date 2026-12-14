<template>
  <div
    v-if="layout.visible && panes.length"
    ref="splitter"
    class="jsonforms-shared-splitter"
    :data-split-layout="direction"
    :style="splitterStyle"
  >
    <template v-for="(pane, index) in panes" :key="`${layout.path}-${pane.index}`">
      <div
        :id="paneId(pane.index)"
        class="jsonforms-shared-split-panel"
        :style="panelStyle(pane)"
        :data-part="pane.part"
        :data-split-pane="pane.index"
      >
        <div class="jsonforms-shared-split-content">
          <DispatchRenderer
            :schema="layout.schema"
            :uischema="pane.element"
            :path="layout.path"
            :enabled="layout.enabled"
            :readonly="layout.readonly"
            :renderers="layout.renderers"
            :cells="layout.cells"
          />
        </div>
      </div>
      <div
        v-if="index < panes.length - 1"
        class="jsonforms-shared-split-divider"
        role="separator"
        v-bind="dividerProps(index, pane.index)"
        @pointerdown="startResize"
        @pointermove="dragResize"
        @lostpointercapture="stopResize"
        @pointerup="stopResize"
        @pointercancel="stopResize"
        @keydown="resizeWithKeyboard"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import type { JsonFormsSubStates, Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { computed, inject, reactive, ref, useId, watch, type HTMLAttributes } from 'vue';
import { splitCssSize, useLayoutSlots } from '../util/layoutState';
import {
  resolveLayoutItem,
  resolveLayoutSizing,
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { measureSplitterPair, resizeSplitterPair } from '../util/splitterSizing';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props);
const form = inject<JsonFormsSubStates>('jsonforms');
const options = computed(() => layout.value.uischema.options);
const config = computed(() => layout.value.config);
const horizontal = computed(() => layout.value.uischema.type === 'HorizontalLayout');
const direction = computed(() => (horizontal.value ? 'row' : 'column'));
const axis = computed(() => (horizontal.value ? 'width' : 'height'));
const splitter = ref<HTMLElement>();
const id = useId();
const paneId = (index: number) => `${id}-pane-${index}`;
const slots = useLayoutSlots(layout);
const resizable = computed(() => {
  const authored = options.value?.resizable;
  return typeof authored === 'boolean' ? authored : config.value?.resizable !== false;
});
const sizing = computed(() =>
  resolveLayoutSizing(options.value, config.value, direction.value, true),
);
const panes = computed(() =>
  slots.value.map((slot) => ({
    ...slot,
    ...resolveLayoutItem(slot.element, slot.index, sizing.value),
  })),
);
const splitterStyle = computed(() => ({
  ...sizing.value.style,
  gap: `calc(${sizing.value.style.gap} / 2)`,
  height:
    splitCssSize(options.value?.height) ??
    splitCssSize(config.value?.height) ??
    (horizontal.value ? undefined : '20rem'),
  minHeight: splitCssSize(options.value?.minHeight) ?? splitCssSize(config.value?.minHeight),
}));

const sizes = reactive(new Map<number, number>());
const panelStyle = ({ index, style }: (typeof panes.value)[number]) => {
  const runtimeSize = sizes.get(index);
  return runtimeSize === undefined ? style : { ...style, flex: `0 1 ${runtimeSize}px` };
};
const ranges = ref<{ value: number; min: number; max: number }[]>([]);
let drag:
  | {
      pointer: number;
      start: number;
      sign: number;
      pair: ReturnType<typeof measureSplitterPair>;
    }
  | undefined;
const splitterPanes = computed(() => slots.value.map(({ index }) => index).join(','));
const authoredSizing = computed(() =>
  JSON.stringify(layout.value.uischema.elements.map((element) => element.options?.layout)),
);

watch([direction, authoredSizing, () => layout.value.path], () => sizes.clear());
watch([splitterPanes, direction, resizable], () => {
  drag = undefined;
});

watch(
  [splitter, splitterPanes, axis, resizable],
  ([element, , dimension, interactive], _previous, onCleanup) => {
    if (!element || !interactive) return;
    const panels = element.querySelectorAll<HTMLElement>(':scope > [data-split-pane]');
    const dividers = element.querySelectorAll<HTMLElement>(':scope > [role="separator"]');
    const measure = () => {
      ranges.value = Array.from(dividers, (divider) => {
        const { first, lower, upper, total } = measureSplitterPair(divider, dimension);
        const percent = (size: number) => (total > 0 ? Math.round((100 * size) / total) : 0);
        return { value: percent(first.size), min: percent(lower), max: percent(upper) };
      });
    };
    const observer = new ResizeObserver(measure);
    panels.forEach((pane) => observer.observe(pane));
    measure();
    onCleanup(() => observer.disconnect());
  },
  { flush: 'post' },
);

function dividerProps(index: number, paneIndex: number): HTMLAttributes {
  const orientation = horizontal.value ? 'vertical' : 'horizontal';
  if (!resizable.value) return { 'aria-orientation': orientation };
  const number = index + 1;
  const fallback = `Resize pane ${number}`;
  const label =
    form?.i18n?.translate?.('layout.resizePane', fallback, { index: number }) ?? fallback;
  return {
    'aria-orientation': orientation,
    tabindex: 0,
    'aria-label': label.replace('{index}', String(number)),
    'aria-controls': paneId(paneIndex),
    'aria-valuenow': ranges.value[index]?.value,
    'aria-valuemin': ranges.value[index]?.min,
    'aria-valuemax': ranges.value[index]?.max,
  };
}

function diagnostics() {
  if (!layout.value.visible) return [];
  const authored = options.value?.resizable ?? config.value?.resizable;
  const invalid = authored !== undefined && typeof authored !== 'boolean';
  const warnings = [
    ...sizing.value.diagnostics,
    ...panes.value.flatMap((pane) => pane.diagnostics),
  ];
  if (invalid)
    warnings.push(
      presentationWarning('splitLayout.invalidResizable', 'resizable must be a boolean.'),
    );
  return warnings;
}
watchUIDiagnostics(diagnostics, (diagnostic) => diagnostic.message);

const pointerPosition = (event: PointerEvent) => (horizontal.value ? event.clientX : event.clientY);
const signFor = (divider: HTMLElement) =>
  horizontal.value && getComputedStyle(divider).direction === 'rtl' ? -1 : 1;
const applySize = (pair: ReturnType<typeof measureSplitterPair>, requested: number) => {
  const [first, second] = resizeSplitterPair(pair, requested);
  sizes.set(pair.first.index, first);
  sizes.set(pair.second.index, second);
};
function startResize(event: PointerEvent) {
  if (!resizable.value || event.button !== 0 || drag) return;
  const divider = event.currentTarget as HTMLElement;
  const pair = measureSplitterPair(divider, axis.value);
  event.preventDefault();
  divider.focus();
  divider.setPointerCapture(event.pointerId);
  drag = { pointer: event.pointerId, start: pointerPosition(event), sign: signFor(divider), pair };
}
function dragResize(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointer) return;
  applySize(drag.pair, drag.pair.first.size + (pointerPosition(event) - drag.start) * drag.sign);
}
function stopResize(event: PointerEvent) {
  if (event.pointerId === drag?.pointer) drag = undefined;
}
function resizeWithKeyboard(event: KeyboardEvent) {
  if (!resizable.value) return;
  const divider = event.currentTarget as HTMLElement;
  const next = horizontal.value ? 'ArrowRight' : 'ArrowDown';
  const previous = horizontal.value ? 'ArrowLeft' : 'ArrowUp';
  if (![next, previous, 'Home', 'End'].includes(event.key)) return;
  const pair = measureSplitterPair(divider, axis.value);
  const step = (event.key === next ? 1 : -1) * signFor(divider) * pair.total * 0.02;
  const requested =
    event.key === 'Home' ? pair.lower : event.key === 'End' ? pair.upper : pair.first.size + step;
  event.preventDefault();
  applySize(pair, requested);
}
</script>

<style scoped>
.jsonforms-shared-splitter {
  position: relative;
  min-height: 0;
}

.jsonforms-shared-split-panel {
  box-sizing: border-box;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  border-radius: 8px;
}

.jsonforms-shared-split-content {
  box-sizing: border-box;
  min-height: 100%;
  padding: 1rem;
  border: 1px solid var(--jsonforms-shared-border, #cbd5e1);
  border-radius: inherit;
}

.jsonforms-shared-split-content :deep(> .jsonforms-spacer) {
  height: 0;
}

.jsonforms-shared-split-divider {
  flex: 0 0 0.5rem;
  position: relative;
  align-self: stretch;
}

.jsonforms-shared-split-divider::after {
  content: '';
  position: absolute;
  inset: 20% calc(50% - 1px);
  width: 2px;
  border-radius: 999px;
  background: var(--jsonforms-shared-border, #cbd5e1);
}

.jsonforms-shared-split-divider[tabindex] {
  cursor: col-resize;
  touch-action: none;
}

.jsonforms-shared-split-divider:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

.jsonforms-shared-splitter[data-split-layout='column'] > .jsonforms-shared-split-divider[tabindex] {
  cursor: row-resize;
}

.jsonforms-shared-splitter[data-split-layout='column'] > .jsonforms-shared-split-divider::after {
  inset: calc(50% - 1px) 20%;
  width: auto;
  height: 2px;
}
</style>
