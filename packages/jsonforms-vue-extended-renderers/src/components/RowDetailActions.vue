<template>
  <button
    v-if="index !== undefined && state.options.value"
    ref="trigger"
    type="button"
    class="jsonforms-detail-button"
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
  </button>
  <button
    v-else-if="index === undefined && state.isPanel.value"
    type="button"
    class="jsonforms-detail-button"
    :aria-expanded="state.visible.value"
    @click="state.toggle()"
  >
    {{ toggleLabel }}
  </button>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { RowDetailState } from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{ state: RowDetailState; index?: number }>();
const trigger = ref<HTMLButtonElement>();
watch([trigger, () => props.state], ([element, state], _, cleanup) => {
  if (element) cleanup(state.registerTrigger(element, () => props.index));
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
