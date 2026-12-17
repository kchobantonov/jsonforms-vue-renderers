<template>
  <VMenu
    :model-value="open"
    :capture-focus="captureFocus"
    :close-on-content-click="false"
    :max-height="maxHeight"
    :viewport-margin="viewportMargin"
    location="bottom start"
    @update:model-value="emit('update:open', $event)"
  >
    <template #activator="{ props }">
      <VBtn
        ref="trigger"
        v-bind="props"
        type="button"
        size="x-small"
        variant="text"
        icon="mdi-clock-outline"
        :disabled="disabled"
        :aria-label="label"
      />
    </template>
    <VCard class="schedule-picker-surface">
      <slot />
    </VCard>
  </VMenu>
</template>

<script setup lang="ts">
import { shallowRef, useTemplateRef, watch } from 'vue';
import { VBtn, VCard, VMenu } from 'vuetify/components';

const props = withDefaults(
  defineProps<{ open: boolean; disabled: boolean; label: string; captureFocus?: boolean }>(),
  { captureFocus: true },
);
const emit = defineEmits<{ 'update:open': [open: boolean] }>();
const trigger = useTemplateRef<{ $el: HTMLElement }>('trigger');
const viewportMargin = 12;
const maxHeight = shallowRef<number>();

watch(
  () => props.open,
  (open, _, onCleanup) => {
    const anchor = trigger.value?.$el;
    const view = anchor?.ownerDocument.defaultView;
    if (!open || !anchor || !view) return;
    const viewport = view.visualViewport;
    const update = () => {
      const { top, bottom } = anchor.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? view.innerHeight);
      const space = Math.max(top - viewportTop, viewportBottom - bottom);
      // Give VMenu a height that fits beside the anchor before it chooses a side.
      maxHeight.value = Math.max(0, Math.floor(space - viewportMargin));
    };
    update();
    const events = new AbortController();
    const { signal } = events;
    view.addEventListener('resize', update, { signal });
    view.addEventListener('scroll', update, { capture: true, signal });
    viewport?.addEventListener('resize', update, { signal });
    viewport?.addEventListener('scroll', update, { signal });
    onCleanup(() => events.abort());
  },
);
</script>

<style scoped>
.schedule-picker-surface {
  --jsonforms-cron-surface: rgb(var(--v-theme-surface));
  --jsonforms-cron-color: rgb(var(--v-theme-on-surface));
  --jsonforms-cron-error: rgb(var(--v-theme-error));
  --jsonforms-duration-surface: rgb(var(--v-theme-surface));
  --jsonforms-duration-color: rgb(var(--v-theme-on-surface));
  --jsonforms-duration-error: rgb(var(--v-theme-error));
}
</style>
