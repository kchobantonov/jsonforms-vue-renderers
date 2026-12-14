<template>
  <component
    v-if="index !== undefined && state.options.value"
    :is="buttons?.component ?? 'button'"
    v-bind="buttons?.trigger ?? { type: 'button' }"
    ref="trigger"
    :class="{ 'jsonforms-detail-button': !buttons }"
    :aria-label="rowLabel"
    :title="rowLabel"
    @keydown.enter.stop
    @keydown.space.stop
    @click.stop="state.select(index, true, $event.currentTarget as HTMLElement)"
  >
    {{ state.text('collection.editDetails', 'Edit details') }}
    <span
      v-if="errors"
      class="jsonforms-detail-errors"
      :aria-label="errorLabel"
      :title="errorLabel"
      >{{ errors }}</span
    >
  </component>
  <component
    v-else-if="index === undefined && state.isPanel.value"
    :is="buttons?.component ?? 'button'"
    v-bind="buttons?.trigger ?? { type: 'button' }"
    :class="{ 'jsonforms-detail-button': !buttons }"
    :aria-expanded="state.visible.value"
    @click="state.toggle()"
  >
    {{ toggleLabel }}
  </component>
</template>

<script setup lang="ts">
import { computed, ref, watch, type ComponentPublicInstance } from 'vue';
import type { RowDetailState } from '@chobantonov/jsonforms-vue-renderer-common';

import type { RowDetailButtons } from './rowDetailButtons';

const props = defineProps<{ state: RowDetailState; index?: number; buttons?: RowDetailButtons }>();
const trigger = ref<HTMLButtonElement | ComponentPublicInstance>();
watch([trigger, () => props.state], ([target, state], _, cleanup) => {
  if (!target) return;
  const element = '$el' in target ? target.$el : target;
  if (element instanceof HTMLElement) cleanup(state.registerTrigger(element, () => props.index));
});
const toggleLabel = computed(() =>
  props.state.visible.value
    ? props.state.text('collection.hideDetails', 'Hide details')
    : props.state.text('collection.showDetails', 'Show details'),
);
const errors = computed(
  () => props.state.issues.value.find(({ name }) => name === String(props.index))?.count ?? 0,
);
const errorLabel = computed(() =>
  props.state.text('collection.rowErrorCount', errors.value === 1 ? '1 error' : '{count} errors', {
    count: errors.value,
  }),
);
const rowLabel = computed(() =>
  props.state.text('collection.editRowDetails', 'Edit details for row {index}', {
    index: (props.index ?? 0) + 1,
  }),
);
</script>
