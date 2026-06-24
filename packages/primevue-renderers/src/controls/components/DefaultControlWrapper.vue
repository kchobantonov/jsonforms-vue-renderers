<template>
  <div v-if="visible" :style="wrapperStyles">
    <FloatLabel
      variant="on"
      :class="styles?.control.root"
      :id="id"
      :style="floatLabelStyles"
    >
      <slot></slot>
      <label
        :for="id + '-input'"
        :style="labelStyles"
        >{{ computedLabel }}</label
      >
    </FloatLabel>

    <small
      :style="[helpMessageBaseStyles, helpMessageVisibilityStyles, helpMessageStyles]"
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
    wrapperStyles(): Record<string, string> {
      return {
        display: 'flex',
        flexDirection: 'column',
        marginBottom: '0.5rem',
        minWidth: '0',
        width: '100%',
      };
    },
    floatLabelStyles(): Record<string, string> {
      return {
        minWidth: '0',
        width: '100%',
      };
    },
    labelStyles(): Record<string, string> {
      return {
        display: 'block',
        maxWidth: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      };
    },
    helpMessageBaseStyles(): Record<string, string> {
      return {
        display: 'block',
        fontSize: '0.875rem',
        lineHeight: '1.25rem',
        marginTop: '0.25rem',
        minHeight: '1.25rem',
        overflowWrap: 'anywhere',
        transition: 'opacity 0.2s ease-in-out',
      };
    },
    helpMessageVisibilityStyles(): Record<string, string> {
      return {
        opacity: this.hasErrors || this.showDescription ? '1' : '0',
      };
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
