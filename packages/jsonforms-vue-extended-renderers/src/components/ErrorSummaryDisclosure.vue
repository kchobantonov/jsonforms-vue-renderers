<template>
  <component
    :is="button"
    v-if="count"
    v-bind="buttonProps"
    :aria-expanded="summaryOpen"
    :aria-controls="summaryId"
    @click="toggleSummary"
    >{{ summaryAction }}</component
  >
  <div
    v-if="summaryOpen && count"
    :id="summaryId"
    role="region"
    :aria-label="title"
    class="jsonforms-error-summary"
    data-error-summary
  >
    <strong>{{ title }}</strong>
    <ul :id="summaryId + '-items'">
      <li v-for="({ path, message }, index) in displayedEntries" :key="index">
        <strong v-if="path">{{ path }}</strong><template v-if="path && message">: </template
        >{{ message }}
      </li>
    </ul>
    <component
      :is="button"
      v-if="count > previewSize"
      v-bind="buttonProps"
      :aria-controls="summaryId + '-items'"
      :aria-expanded="showAll"
      @click="showAll = !showAll"
      >{{ expandAction }}</component
    >
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, ref, useId, watch, type Component } from 'vue';

const props = defineProps<{
  count: number;
  title: string;
  resolveEntries: (limit: number) => { path: string; message: string }[];
  button: Component;
  buttonProps?: Record<string, unknown>;
}>();
const t = useTranslator();
const summaryId = useId();
const summaryOpen = ref(false);
const showAll = ref(false);
const previewSize = 3;
const displayedEntries = computed(() =>
  props.resolveEntries(showAll.value ? props.count : previewSize),
);
function toggleSummary() {
  summaryOpen.value = !summaryOpen.value;
  showAll.value = false;
}
watch(
  () => props.count,
  (count) => {
    if (!count) summaryOpen.value = false;
    if (count <= previewSize) showAll.value = false;
  },
);
const summaryAction = computed(() =>
  summaryOpen.value
    ? t.value('validation.hideDetails', 'Hide error details')
    : t.value('validation.showDetails', 'Show error details'),
);
const expandAction = computed(() => {
  const count = props.count - previewSize;
  return showAll.value
    ? t.value('validation.showLess', 'Show fewer errors')
    : t.value('validation.showMore', `Show ${count} more errors`, { count });
});
</script>
<style src="./errorSummary.css"></style>
