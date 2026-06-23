<template>
  <div v-if="visible" class="w-full flex flex-col mb-2">
    <FloatLabel variant="on" :class="[styles?.control.root, 'w-full']" :id="id">
      <slot></slot>
      <label
        :for="id + '-input'"
        class="truncate block overflow-hidden whitespace-nowrap text-ellipsis max-w-full"
        >{{ computedLabel }}</label
      >
    </FloatLabel>

    <small
      class="mt-1 text-sm break-words min-h-[1.25rem] transition-opacity duration-200 ease-in-out"
      :class="{
        'opacity-100': hasErrors || showDescription,
        'opacity-0': !hasErrors && !showDescription,
      }"
      :style="helpMessageStyles"
      role="alert"
      :aria-live="hasErrors ? 'assertive' : showDescription ? 'polite' : 'off'"
    >
      {{ helpMessage }}
    </small>
  </div>
</template>

<script lang="ts">
import type { Styles } from '../../styles';
import type { AppliedOptions, ControlWrapperType } from '../../util';
import FloatLabel from 'primevue/floatlabel';
import { defineComponent, type PropType } from 'vue';

export default defineComponent({
  name: 'default-control-wrapper',
  components: { FloatLabel },
  props: {
    id: { type: String },
    description: { type: String },
    errors: { type: String },
    label: { type: String },
    computedLabel: { type: String },
    visible: { type: Boolean },
    required: { type: Boolean },
    persistentHint: { type: Boolean },
    isFocused: { type: Boolean },
    styles: { type: Object as PropType<Styles> },
    appliedOptions: { type: Object as PropType<AppliedOptions> },
  },
  computed: {
    hasErrors(): boolean {
      return !!this.errors?.trim();
    },
    showDescription(): boolean {
      return (
        !this.hasErrors &&
        !!this.description &&
        (this.isFocused || this.persistentHint)
      );
    },
    helpMessage(): string {
      if (this.hasErrors) return this.errors;
      if (this.showDescription) return this.description;
      return '';
    },
    /**
     * Applies the theme-defined colors for errors (danger) and descriptions (secondary text).
     */
    helpMessageStyles(): Record<string, string> {
      if (this.hasErrors) {
        // Theme-consistent error color
        return { color: 'var(--p-inputtext-invalid-border-color)' };
      }
      if (this.showDescription) {
        // Theme-consistent muted text color
        return { color: 'var(--p-text-color-secondary)' };
      }
      return {};
    },
  },
}) as ControlWrapperType;
</script>
