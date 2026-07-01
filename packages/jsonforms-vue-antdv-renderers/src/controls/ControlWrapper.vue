<template>
  <FormItem
    v-if="visible !== false"
    :class="styles?.control.root"
    :html-for="id ? id + '-input' : undefined"
    :label="appliedOptions?.hideLabel === true ? undefined : computedLabel"
    :required="required"
    :validate-status="errors ? 'error' : undefined"
    :help="help"
  >
    <slot />
  </FormItem>
</template>

<script setup lang="ts">
import { Form } from 'ant-design-vue';
import { computed } from 'vue';
import type { Styles } from '../styles';

const props = defineProps<{
  id?: string;
  description?: string;
  errors?: string;
  label?: string;
  computedLabel?: string;
  visible?: boolean;
  required?: boolean;
  persistentHint?: boolean;
  styles?: Styles;
  appliedOptions?: Record<string, any>;
}>();

const FormItem = Form.Item;
const help = computed(() =>
  props.errors || (props.persistentHint && props.description) || undefined,
);
</script>
