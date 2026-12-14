<template>
  <VSplitpanes
    ref="splitter"
    class="jsonforms-vuetify-split-pane-pair"
    :style="stacked ? { display: 'block' } : undefined"
    :horizontal="stacked"
    :dbl-click-splitter="false"
    @resize="rememberSize"
    @keydown="resizeWithKeyboard"
  >
    <VPane :size="split ? size : 100" :min-size="minSize" :max-size="split ? maxSize : 100">
      <slot />
    </VPane>
    <VPane v-if="split" :size="100 - size" :min-size="100 - maxSize" :max-size="100 - minSize">
      <slot name="details" />
    </VPane>
  </VSplitpanes>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watchEffect,
  type ComponentPublicInstance,
} from 'vue';
import VPane from './VPane.vue';
import VSplitpanes from './VSplitpanes.vue';

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    label: string;
    initialSize: number;
    minSize: number;
    maxSize: number;
    stacked: boolean;
    split?: boolean;
  }>(),
  { split: true },
);
const size = ref(props.initialSize);
const canResize = computed(() => props.split && !props.stacked);
const splitter = ref<ComponentPublicInstance>();
const divider = ref<HTMLElement>();
let observer: MutationObserver | undefined;

onMounted(() => {
  const root: HTMLElement = splitter.value?.$el;
  const findDivider = () => {
    divider.value = root.querySelector<HTMLElement>(':scope > .splitpanes__splitter') ?? undefined;
  };
  findDivider();
  observer = new MutationObserver(findDivider);
  observer.observe(root, { childList: true });
});
onBeforeUnmount(() => observer?.disconnect());

watchEffect(() => {
  const handle = divider.value;
  if (!handle) return;
  handle.tabIndex = canResize.value ? 0 : -1;
  handle.hidden = !canResize.value;
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-label', props.label);
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-valuemin', String(props.minSize));
  handle.setAttribute('aria-valuemax', String(props.maxSize));
  handle.setAttribute('aria-valuenow', String(Math.round(size.value)));
});

function rememberSize(panes: { size: number }[]) {
  if (canResize.value && panes.length === 2) size.value = panes[0].size;
}

function resizeWithKeyboard(event: KeyboardEvent) {
  const handle = divider.value;
  if (!handle || event.target !== handle || !canResize.value) return;
  const step = getComputedStyle(handle).direction === 'rtl' ? -3 : 3;
  const sizes: Record<string, number> = {
    ArrowLeft: size.value - step,
    ArrowRight: size.value + step,
    Home: props.minSize,
    End: props.maxSize,
  };
  if (!Object.prototype.hasOwnProperty.call(sizes, event.key)) return;
  event.preventDefault();
  size.value = Math.max(props.minSize, Math.min(props.maxSize, sizes[event.key]));
}
</script>

<style scoped>
.jsonforms-vuetify-split-pane-pair {
  height: auto;
  min-inline-size: 0;
}
.jsonforms-vuetify-split-pane-pair :deep(> .splitpanes__pane) {
  min-inline-size: 0;
}
.jsonforms-vuetify-split-pane-pair :deep(> .splitpanes__splitter) {
  min-inline-size: 0.625rem;
  z-index: 1;
}
</style>
