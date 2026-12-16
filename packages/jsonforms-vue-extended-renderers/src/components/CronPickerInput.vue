<template>
  <component
    v-if="widget?.clearWrapper"
    :is="widget.clearWrapper"
    :show="showClear"
    :clear-label="clearLabel"
    restore-focus
    @clear="emit('clear')"
  >
    <component :is="widget.component" v-bind="inputBindings()" />
  </component>
  <component v-else-if="widget" :is="widget.component" v-bind="inputBindings()" />
  <div v-else class="cron-native-text">
    <input v-bind="inputBindings()" />
    <button
      v-if="showClear"
      type="button"
      :aria-label="clearLabel"
      @mousedown.prevent
      @click="clearNative"
    >
      <span aria-hidden="true">×</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, useAttrs, type Component } from 'vue';

export interface CronInputWidget {
  component: Component;
  model?: 'value' | 'modelValue';
  props?: Record<string, unknown>;
  errorProps?: Record<string, unknown>;
  clearWrapper?: Component;
  inlineClear?: boolean;
}

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  value: string;
  widget?: CronInputWidget;
  invalid?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  clearLabel?: string;
}>();
const emit = defineEmits<{ change: [value: string]; clear: [] }>();
const attrs = useAttrs();
const showClear = computed(() => props.clearable && !props.disabled && props.value !== '');
function inputBindings() {
  const { widget, value, invalid, disabled, clearLabel } = props;
  const input = { ...attrs, disabled, spellcheck: false };
  if (!widget) {
    return {
      ...input,
      value,
      onInput: (event: Event) => emit('change', (event.target as HTMLInputElement).value),
    };
  }
  const model = widget.model ?? 'modelValue';
  return {
    ...input,
    ...widget.props,
    ...(invalid ? widget.errorProps : undefined),
    ...(widget.inlineClear && {
      clearable: true,
      canClear: showClear.value,
      clearLabel,
      clearAction: () => emit('clear'),
    }),
    [model]: value,
    [`onUpdate:${model}`]: (next: string | null) => emit('change', next ?? ''),
  };
}

function clearNative(event: Event) {
  (event.currentTarget as HTMLElement).parentElement?.querySelector('input')?.focus();
  emit('clear');
}
</script>

<style scoped>
.cron-native-text {
  display: flex;
  min-inline-size: 0;
}
.cron-native-text input {
  flex: 1;
}
.cron-native-text button {
  opacity: 0;
  pointer-events: none;
}
.cron-native-text:hover button,
.cron-native-text:focus-within button {
  opacity: 1;
  pointer-events: auto;
}
</style>
