<template>
  <component :is="tooltip ?? 'span'" v-slot="scope" :label="tooltip ? label : undefined">
    <component
      :is="buttons?.component ?? 'button'"
      v-bind="{ ...buttonProps, ...scope?.activator }"
      :aria-label="label"
      :title="tooltip ? undefined : label"
      :disabled="disabled"
      @click="emit('activate', $event)"
    >
      <template v-if="icon" #default>
        <component :is="icon" aria-hidden="true" />
      </template>
      <template v-else-if="!buttons" #default>
        <span aria-hidden="true">{{ fallback[kind] }}</span>
      </template>
    </component>
  </component>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { TupleActionSurface, type TupleActionKind } from '../util/tupleDialog';

const props = defineProps<{ kind: TupleActionKind; label: string; disabled?: boolean }>();
const emit = defineEmits<{ activate: [event: MouseEvent] }>();
const buttons = inject(TupleActionSurface, undefined);
const icon = computed(() => buttons?.icons?.[props.kind]);
const tooltip = buttons?.tooltip;
const buttonProps = computed(() => buttons?.props[props.kind] ?? { type: 'button' });
const fallback = { add: '＋', delete: '×', edit: '✎' };
</script>
