<template>
  <div v-if="visible" class="jsonforms-primevue-control-wrapper">
    <div
      v-if="inlineLabel"
      :id="id"
      :class="styles?.control.root"
      class="jsonforms-primevue-inline-label"
    >
      <slot></slot>
      <label
        v-if="!normalizedAppliedOptions?.hideLabel"
        :for="id + '-input'"
        class="jsonforms-primevue-control-label"
        :data-required="showRequiredMarker ? 'true' : undefined"
        >{{ displayLabel }}</label
      >
    </div>
    <div
      v-else-if="stackedLabel"
      :id="id"
      :class="styles?.control.root"
      class="jsonforms-primevue-stacked-label"
    >
      <label
        v-if="!normalizedAppliedOptions?.hideLabel"
        :for="id + '-input'"
        class="jsonforms-primevue-control-label"
        :data-required="showRequiredMarker ? 'true' : undefined"
        >{{ displayLabel }}</label
      >
      <slot></slot>
    </div>
    <FloatLabel
      v-else
      variant="on"
      :class="styles?.control.root"
      :id="id"
      class="jsonforms-primevue-float-label"
    >
      <slot></slot>
      <label
        v-if="!normalizedAppliedOptions?.hideLabel"
        :for="id + '-input'"
        class="jsonforms-primevue-control-label"
        :data-required="showRequiredMarker ? 'true' : undefined"
        >{{ displayLabel }}</label
      >
    </FloatLabel>

    <small
      class="jsonforms-primevue-help-message"
      :class="{
        'jsonforms-primevue-help-message-visible': hasErrors || showDescription,
        'jsonforms-primevue-help-message-error': hasErrors,
        'jsonforms-primevue-help-message-description': showDescription,
      }"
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
    inlineLabel: { type: Boolean },
    stackedLabel: { type: Boolean },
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
    normalizedAppliedOptions(): Record<string, any> | undefined {
      return (this.appliedOptions as any)?.value ?? this.appliedOptions;
    },
    displayLabel(): string {
      return this.label ?? this.computedLabel?.replace(/ \*$/, '') ?? '';
    },
    showRequiredMarker(): boolean {
      return (
        !!this.required && !this.normalizedAppliedOptions?.hideRequiredAsterisk
      );
    },
  },
}) as ControlWrapperType;
</script>

<style scoped>
.jsonforms-primevue-control-wrapper {
  display: flex;
  flex-direction: column;
  margin-bottom: 0.5rem;
  min-width: 0;
  width: 100%;
}

.jsonforms-primevue-float-label {
  min-width: 0;
  width: 100%;
}

.jsonforms-primevue-inline-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  width: 100%;
}

.jsonforms-primevue-inline-label .jsonforms-primevue-control-label {
  cursor: pointer;
}

.jsonforms-primevue-stacked-label {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
  width: 100%;
}

.jsonforms-primevue-control-label {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jsonforms-primevue-control-label[data-required='true']::after {
  content: ' *';
  color: #dc2626;
}

.jsonforms-primevue-help-message {
  display: block;
  font-size: 0.875rem;
  line-height: 1.25rem;
  margin-top: 0.25rem;
  min-height: 1.25rem;
  opacity: 0;
  overflow-wrap: anywhere;
  transition: opacity 0.2s ease-in-out;
}

.jsonforms-primevue-help-message-visible {
  opacity: 1;
}

.jsonforms-primevue-help-message-error {
  color: var(--p-inputtext-invalid-border-color);
}

.jsonforms-primevue-help-message-description {
  color: var(--p-text-color-secondary);
}
</style>
