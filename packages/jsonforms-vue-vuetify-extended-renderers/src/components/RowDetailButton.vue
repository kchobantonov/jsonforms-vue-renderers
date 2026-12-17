<template>
  <span class="d-inline-flex">
    <VTooltip :text="ariaLabel" location="bottom" :open-on-focus="true">
      <template #activator="{ props: activator }">
        <VBtn
          v-bind="mergeProps(activator, $attrs)"
          :aria-label="ariaLabel"
          :aria-expanded="kind === 'panel' ? ariaExpanded : undefined"
          type="button"
          icon
          size="small"
          variant="text"
        >
          <VBadge
            :model-value="!!errorCount"
            :content="errorCount"
            :label="errorLabel"
            color="error"
          >
            <VIcon :icon="icon" aria-hidden="true" />
          </VBadge>
        </VBtn>
      </template>
    </VTooltip>
  </span>
</template>

<script setup lang="ts">
import { computed, mergeProps } from 'vue';
import { VBadge, VBtn, VIcon, VTooltip } from 'vuetify/components';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  kind: 'row' | 'panel';
  ariaLabel: string;
  ariaExpanded?: boolean;
  errorCount?: number;
  errorLabel?: string;
}>();
const icon = computed(() => {
  if (props.kind === 'row') return 'mdi-pencil';
  return props.ariaExpanded ? 'mdi-eye-off' : 'mdi-eye';
});
</script>
