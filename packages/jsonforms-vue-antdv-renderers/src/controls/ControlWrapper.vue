<template>
  <FormItem
    v-if="visible !== false"
    :class="[styles?.control.root, 'jsonforms-antdv-control-item']"
    :colon="false"
    :html-for="id ? id + '-input' : undefined"
    :label-col="{ span: 24 }"
    :validate-status="errors ? 'error' : undefined"
    :wrapper-col="{ span: 24 }"
    :help="identifiedHelp ? undefined : help"
  >
    <template v-if="!appliedOptions?.hideLabel && displayLabel" #label>
      <Typography.Text
        v-if="showRequiredMarker"
        type="danger"
        aria-hidden="true"
        data-required-marker
      >
        {{ '* ' }}
      </Typography.Text>
      {{ displayLabel }}
    </template>
    <slot />
    <template v-if="identifiedHelp" #help>
      <span :id="identifiedHelp">{{ help }}</span>
    </template>
  </FormItem>
</template>

<script setup lang="ts">
import { Form, Typography } from 'ant-design-vue';
import { computed } from 'vue';
import type { Styles } from '../styles';

const props = defineProps<{
  id?: string;
  description?: string;
  errors?: string;
  errorId?: string;
  feedbackId?: string;
  label?: string;
  computedLabel?: string;
  visible?: boolean;
  required?: boolean;
  persistentHint?: boolean;
  styles?: Styles;
  appliedOptions?: Record<string, any>;
}>();

const FormItem = Form.Item;
const help = computed(
  () => props.errors || (props.persistentHint && props.description) || undefined,
);
const identifiedHelp = computed(() =>
  help.value ? (props.feedbackId ?? (props.errors ? props.errorId : undefined)) : undefined,
);
const displayLabel = computed(() => props.label ?? props.computedLabel?.replace(/ \*$/, '') ?? '');
const showRequiredMarker = computed(
  () => !!props.required && !props.appliedOptions?.hideRequiredAsterisk,
);
</script>

<style scoped>
.jsonforms-antdv-control-item {
  margin-bottom: 0.75rem;
}

:global(.jsonforms-portable-layout-item > .jsonforms-antdv-control-item) {
  margin-block-end: 0;
}

.jsonforms-antdv-control-item :deep(.ant-form-item-row) {
  display: block;
}

.jsonforms-antdv-control-item :deep(.ant-form-item-label) {
  overflow: visible;
  padding: 0 0 0.25rem;
  text-align: start;
  white-space: normal;
}

.jsonforms-antdv-control-item :deep(.ant-form-item-label > label) {
  height: auto;
}

.jsonforms-antdv-control-item :deep(.ant-form-item-control) {
  max-width: 100%;
}
</style>
