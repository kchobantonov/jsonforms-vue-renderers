<template>
  <SharedSplitLayoutRenderer v-if="!nativeWeights" v-bind="props" />
  <SplitterGroup
    v-else-if="layout.visible && panes.length"
    :key="nativeLayoutKey"
    :direction="horizontal ? 'horizontal' : 'vertical'"
    :data-split-layout="direction"
    data-slot="resizable-panel-group"
    :style="splitterStyle"
  >
    <template v-for="(pane, index) in panes" :key="pane.index">
      <SplitterPanel
        ref="native-panels"
        :id="`${id}-pane-${pane.index}`"
        :order="pane.index"
        :default-size="nativeWeights.get(pane.element)"
        :min-size="0"
        :data-part="pane.part"
        :data-split-pane="pane.index"
        data-slot="resizable-panel"
        :style="panelStyle(pane)"
      >
        <div class="jsonforms-shadcn-layout-pane-content">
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
      </SplitterPanel>
      <template v-if="index < panes.length - 1">
        <SplitterResizeHandle
          v-if="resizable"
          class="jsonforms-shadcn-layout-handle"
          data-slot="resizable-handle"
          :aria-label="resizeLabel(index + 1)"
          :aria-orientation="orientation"
          @keydown.home.capture="resizeToBound($event, pane.index, panes[index + 1].index, false)"
          @keydown.end.capture="resizeToBound($event, pane.index, panes[index + 1].index, true)"
        />
        <Separator
          v-else
          class="jsonforms-shadcn-layout-handle"
          :orientation="orientation"
          :aria-orientation="orientation"
        />
      </template>
    </template>
  </SplitterGroup>
</template>

<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, useTranslator } from '@jsonforms/vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  SharedSplitLayoutRenderer,
  useSplitLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Separator, SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui';
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props);
const {
  direction,
  horizontal,
  panes,
  resizable,
  splitterStyle,
  nativeWeights,
  nativeLayoutKey,
  watchDiagnostics,
} = useSplitLayout(layout);
const id = useId();
const translate = useTranslator();
const nativePanels = useTemplateRef<InstanceType<typeof SplitterPanel>[]>('native-panels');
const visiblePaneIds = computed(() => panes.value.map(({ index }) => index).join(','));
const orientation = computed(() => (horizontal.value ? 'vertical' : 'horizontal'));
const resizeLabel = (index: number) => {
  const fallback = `Resize pane ${index}`;
  return (translate.value('layout.resizePane', fallback, { index }) ?? fallback).replace(
    '{index}',
    String(index),
  );
};

watch(visiblePaneIds, async () => {
  // Reka registers new panels before applying their defaults. Mounted panels
  // keep their earlier defaults, so apply the new visible weights after registration.
  await nextTick();
  const weights = nativeWeights.value;
  if (!weights) return;
  for (const { index, element } of panes.value.slice(0, -1)) {
    nativePanels.value
      ?.find((panel) => panel.$props.order === index)
      ?.resize(weights.get(element)!);
  }
});

function resizeToBound(
  event: KeyboardEvent,
  firstIndex: number,
  nextIndex: number,
  expand: boolean,
) {
  const [first, next] = [firstIndex, nextIndex].map((index) =>
    nativePanels.value?.find((panel) => panel.$props.order === index),
  );
  if (!first || !next) return;
  // Home and End address this pair's size limits in either text direction.
  event.preventDefault();
  event.stopImmediatePropagation();
  first.resize(expand ? first.getSize() + next.getSize() : 0);
}

const panelStyle = (pane: (typeof panes.value)[number]) => {
  const { flex: _basis, ...style } = pane.style;
  return { ...style, minHeight: style.minHeight ?? 0, overflow: 'auto' } as const;
};

watchDiagnostics(() => !!nativeWeights.value);
</script>

<style scoped>
.jsonforms-shadcn-layout-pane-content {
  padding: 1rem;
}

.jsonforms-shadcn-layout-handle {
  position: relative;
  flex: 0 0 0.5rem;
  align-self: stretch;
}

.jsonforms-shadcn-layout-handle::after {
  position: absolute;
  inset: 20% calc(50% - 1px);
  border-radius: 999px;
  background: var(--jsonforms-shadcn-border, currentColor);
  content: '';
}

.jsonforms-shadcn-layout-handle[aria-orientation='horizontal']::after {
  inset: calc(50% - 1px) 20%;
}

.jsonforms-shadcn-layout-handle[tabindex] {
  cursor: col-resize;
}

.jsonforms-shadcn-layout-handle[aria-orientation='horizontal'][tabindex] {
  cursor: row-resize;
}

.jsonforms-shadcn-layout-handle:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
</style>
