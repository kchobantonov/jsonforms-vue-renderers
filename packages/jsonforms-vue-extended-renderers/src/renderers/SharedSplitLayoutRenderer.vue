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
import type { Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, useTranslator } from '@jsonforms/vue';
import {
  authoredLayoutChildren,
  resolveLayoutItem,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, reactive, ref, useId, watch, type HTMLAttributes } from 'vue';
import { useSplitLayout } from '../util/useSplitLayout';
import { measureSplitterPair, resizeSplitterPair } from '../util/splitterSizing';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props);
const translate = useTranslator();
const { direction, horizontal, panes, resizable, sizing, splitterStyle, watchDiagnostics } =
  useSplitLayout(layout);
const axis = computed(() => (horizontal.value ? 'width' : 'height'));
const splitter = ref<HTMLElement>();
const id = useId();
const paneId = (index: number) => `${id}-pane-${index}`;

const sizes = reactive(new Map<number, { pixels: number; neighbor: number }>());
const panelStyle = ({ index, style }: (typeof panes.value)[number]) => {
  const runtimeSize = sizes.get(index);
  return runtimeSize === undefined ? style : { ...style, flex: `0 1 ${runtimeSize.pixels}px` };
};
const ranges = ref<{ value: number; min: number; max: number }[]>([]);
let drag:
  | {
      divider: HTMLElement;
      pointer: number;
      start: number;
      sign: number;
      pair: ReturnType<typeof measureSplitterPair>;
    }
  | undefined;
const splitterPanes = computed(() => panes.value.map(({ index }) => index).join(','));
// Only a change to pane identity or authored geometry invalidates a resize.
const authoredPaneSizing = computed(() => {
  const elements = authoredLayoutChildren(layout.value.uischema.elements);
  return JSON.stringify(
    elements.map((element, index) => [
      element.type,
      'scope' in element ? element.scope : undefined,
      element.options?.part,
      resolveLayoutItem(element, index, sizing.value).style,
    ]),
  );
});
const sizeInputs = computed(() =>
  JSON.stringify([
    direction.value,
    layout.value.path,
    sizing.value.gap,
    sizing.value.minimum,
    splitterStyle.value.height,
    splitterStyle.value.minHeight,
  ]),
);

watch([authoredPaneSizing, sizeInputs], () => {
  cancelDrag();
  sizes.clear();
});
watch(splitterPanes, () => {
  cancelDrag();
  const positions = new Map(panes.value.map(({ index }, position) => [index, position]));
  for (const [index, { neighbor }] of sizes) {
    const position = positions.get(index);
    const adjacent = positions.get(neighbor);
    // Resize overrides belong to the separator that joined the two panes.
    if (position === undefined || adjacent === undefined || Math.abs(position - adjacent) !== 1) {
      sizes.delete(index);
    }
  }
});
watch([splitter, resizable], cancelDrag);

watch(
  [splitter, splitterPanes, axis, resizable, authoredPaneSizing, sizeInputs],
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
  const label = translate.value('layout.resizePane', fallback, { index: number }) ?? fallback;
  const { value, min, max } = ranges.value[index] ?? {};
  return {
    'aria-orientation': orientation,
    tabindex: 0,
    'aria-label': label.replace('{index}', String(number)),
    'aria-controls': paneId(paneIndex),
    'aria-valuenow': value,
    'aria-valuemin': min,
    'aria-valuemax': max,
  };
}

watchDiagnostics();

const pointerPosition = (event: PointerEvent) => (horizontal.value ? event.clientX : event.clientY);
const signFor = (divider: HTMLElement) =>
  horizontal.value && getComputedStyle(divider).direction === 'rtl' ? -1 : 1;
const applySize = (pair: ReturnType<typeof measureSplitterPair>, requested: number) => {
  const [first, second] = resizeSplitterPair(pair, requested);
  sizes.set(pair.first.index, { pixels: first, neighbor: pair.second.index });
  sizes.set(pair.second.index, { pixels: second, neighbor: pair.first.index });
};
function startResize(event: PointerEvent) {
  if (!resizable.value || event.button !== 0 || drag) return;
  const divider = event.currentTarget as HTMLElement;
  const pair = measureSplitterPair(divider, axis.value);
  event.preventDefault();
  divider.focus();
  divider.setPointerCapture(event.pointerId);
  drag = {
    divider,
    pointer: event.pointerId,
    start: pointerPosition(event),
    sign: signFor(divider),
    pair,
  };
}
function dragResize(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointer) return;
  applySize(drag.pair, drag.pair.first.size + (pointerPosition(event) - drag.start) * drag.sign);
}
function stopResize(event: PointerEvent) {
  if (event.pointerId === drag?.pointer) cancelDrag();
}
function cancelDrag() {
  const active = drag;
  drag = undefined;
  if (active?.divider.hasPointerCapture(active.pointer))
    active.divider.releasePointerCapture(active.pointer);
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
