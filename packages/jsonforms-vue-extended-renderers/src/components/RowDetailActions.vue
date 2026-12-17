<template>
  <component
    v-if="index !== undefined && state.options.value"
    :is="rowComponent"
    v-bind="rowButtonProps"
    ref="trigger"
    :class="{ 'jsonforms-detail-button': !buttons }"
    :aria-label="rowLabel"
    @keydown.enter.stop
    @keydown.space.stop
    @click.stop="state.select(index, true, $event.currentTarget as HTMLElement)"
  >
    <template v-if="!rowIcon">
      {{ state.text('collection.editDetails', 'Edit details') }}
    </template>
    <span
      v-if="errors && !rowIcon"
      class="jsonforms-detail-errors"
      :aria-label="errorLabel"
      :title="errorLabel"
      >{{ errors }}</span
    >
  </component>
  <component
    v-else-if="index === undefined && state.isPanel.value"
    :is="toggleComponent"
    v-bind="toggleButtonProps"
    :class="{ 'jsonforms-detail-button': !buttons }"
    :aria-label="toggleLabel"
    :aria-expanded="state.visible.value"
    @click="state.toggle()"
  >
    <template v-if="!toggleIcon">{{ toggleLabel }}</template>
  </component>
</template>

<script setup lang="ts">
import { computed, ref, watch, type ComponentPublicInstance } from 'vue';
import type { RowDetailState } from '@chobantonov/jsonforms-vue-renderer-common';

import type { RowDetailButtons } from './rowDetailButtons';

const props = defineProps<{ state: RowDetailState; index?: number; buttons?: RowDetailButtons }>();
const button = computed(() => props.buttons?.component ?? 'button');
const rowIcon = computed(() => props.buttons?.rowAction);
const toggleIcon = computed(() => props.buttons?.panelToggle);
const rowComponent = computed(() => rowIcon.value ?? button.value);
const toggleComponent = computed(() => toggleIcon.value ?? button.value);
const buttonProps = computed(() => props.buttons?.trigger ?? { type: 'button' });
const toggleButtonProps = computed(() =>
  toggleIcon.value ? { kind: 'panel' } : buttonProps.value,
);
const trigger = ref<HTMLButtonElement | ComponentPublicInstance>();
watch([trigger, () => props.state], ([target, state], _, cleanup) => {
  if (!target) return;
  const element = triggerElement(target);
  if (element) cleanup(state.registerTrigger(element, () => props.index));
});
function triggerElement(target: HTMLButtonElement | ComponentPublicInstance) {
  const root = '$el' in target ? target.$el : target;
  if (root instanceof HTMLElement) return root.querySelector('button') ?? root;
}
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
const rowButtonProps = computed(() =>
  rowIcon.value
    ? { kind: 'row', errorCount: errors.value, errorLabel: errorLabel.value }
    : { ...buttonProps.value, title: rowLabel.value },
);
</script>
