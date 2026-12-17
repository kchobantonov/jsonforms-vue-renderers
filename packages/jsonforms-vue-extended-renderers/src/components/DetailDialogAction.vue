<template>
  <span
    class="jsonforms-detail-footer-action"
    :data-detail-action="kind"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @focusin="onFocus"
    @focusout="hide"
    @click="hide"
  >
    <component
      :is="buttons?.hint ?? 'span'"
      :text="buttons?.hint ? hint : undefined"
      :open="buttons?.hint ? open : undefined"
      :align="buttons?.hint ? (kind === 'apply' || kind === 'cancel' ? 'end' : 'start') : undefined"
    >
      <component
        :is="button"
        v-bind="buttonProps"
        class="jsonforms-detail-action-button"
        :class="{ 'jsonforms-detail-button': !nativeProps }"
        :data-destructive="kind === 'remove' ? '' : undefined"
        :data-primary="kind === 'apply' ? '' : undefined"
        :aria-description="hint"
        :disabled="disabled"
        @click="emit('activate')"
      >
        <span class="jsonforms-detail-action-label">{{ label }}</span>
      </component>
    </component>
    <span v-if="!buttons?.hint && open" class="jsonforms-detail-tooltip" aria-hidden="true">{{
      hint
    }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, inject, shallowRef } from 'vue';
import { detailActionHint, type RowDetailButtons } from './rowDetailButtons';

const props = defineProps<{
  kind: 'clear' | 'remove' | 'cancel' | 'apply';
  label: string;
  hint: string;
  disabled?: boolean;
  buttons?: RowDetailButtons;
}>();
const emit = defineEmits<{ activate: [] }>();
const nativeProps = computed(() => props.buttons?.[props.kind === 'clear' ? 'cancel' : props.kind]);
const button = computed(() => (nativeProps.value ? props.buttons?.component : 'button'));
const buttonProps = computed(() => nativeProps.value ?? { type: 'button' });
const active = inject(detailActionHint, shallowRef());
const id = Symbol();
const open = computed(() => active.value === id);

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType !== 'touch') active.value = id;
}

function onPointerLeave(event: PointerEvent) {
  if (!(event.currentTarget as HTMLElement).querySelector(':focus-visible')) hide();
}

function onFocus(event: FocusEvent) {
  if ((event.target as HTMLElement).matches(':focus-visible')) active.value = id;
}

function hide() {
  if (open.value) active.value = undefined;
}
</script>
