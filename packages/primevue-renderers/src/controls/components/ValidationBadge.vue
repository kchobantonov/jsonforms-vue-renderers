<template>
  <div>
    <div
      v-if="errors.length > 0"
      class="jsonforms-primevue-validation-badge"
      :class="{ 'jsonforms-primevue-validation-badge-inline': inline }"
    >
      <OverlayBadge
        :value="errors.length"
        :severity="color"
        class="jsonforms-primevue-overlay-badge"
        :class="{
          'jsonforms-primevue-overlay-badge-bordered': bordered,
          'jsonforms-primevue-overlay-badge-inline': inline,
          'jsonforms-primevue-overlay-badge-floating': floating,
          'jsonforms-primevue-overlay-badge-offset': hasOffset,
        }"
        :style="badgeOffsetStyle"
        @mouseenter="showTooltip"
        @mouseleave="hideTooltip"
        @click="toggleTooltip"
      >
        <slot></slot>
      </OverlayBadge>

      <Popover ref="popover" class="jsonforms-primevue-validation-popover">
        <div class="jsonforms-primevue-validation-popover-content">
          <p class="jsonforms-primevue-validation-popover-title">
            {{
              t
                ? t('Validation Errors', 'Validation Errors')
                : 'Validation Errors'
            }}
          </p>
          <p
            v-for="(message, index) in tooltipMessages"
            :key="`${tooltipMessages.length}-${index}`"
            class="jsonforms-primevue-validation-popover-message"
            :class="{
              'jsonforms-primevue-validation-popover-message-last':
                index === tooltipMessages.length - 1,
            }"
          >
            {{ message }}
          </p>
        </div>
      </Popover>
    </div>
    <slot v-else></slot>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, ref, type PropType } from 'vue';
import OverlayBadge from 'primevue/overlaybadge';
import Popover from 'primevue/popover';
import type { ErrorObject } from 'ajv';
import findIndex from 'lodash/findIndex';
import {
  createControlElement,
  createLabelDescriptionFrom,
  type JsonFormsSubStates,
  type JsonSchema,
} from '@jsonforms/core';
import { useTranslator } from '../../util';

const controlRenderer = defineComponent({
  name: 'validation-badge',
  components: {
    OverlayBadge,
    Popover,
  },
  props: {
    errors: {
      required: true,
      type: Array as PropType<ErrorObject[]>,
    },
    bordered: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      default: 'danger',
    },
    inline: {
      type: Boolean,
      default: false,
    },
    offsetX: {
      type: [Number, String],
      default: undefined,
    },
    offsetY: {
      type: [Number, String],
      default: undefined,
    },
    floating: {
      type: Boolean,
      default: false,
    },
    overlap: {
      type: Boolean,
      default: false,
    },
  },
  setup(props: {
    errors: ErrorObject[];
    bordered: boolean;
    color: string;
    inline: boolean;
    offsetX: number | string | undefined;
    offsetY: number | string | undefined;
    floating: boolean;
    overlap: boolean;
  }) {
    // allow using the ValidationBadge outside the jsonforms like in the ExampleView in the demo app
    const jsonforms = inject<JsonFormsSubStates | undefined>(
      'jsonforms',
      undefined,
    );

    const t = jsonforms !== undefined ? useTranslator() : null;
    const popover = ref();

    const tooltipMessages = computed((): string[] => {
      const error: {
        instancePath: string;
        schemaPath: string;
        labels: (string | undefined)[];
        message: string;
      }[] = [];

      for (const e of props.errors) {
        const errorObject = e as ErrorObject;
        const index = findIndex(error, { schemaPath: errorObject.schemaPath });
        if (errorObject.message) {
          if (index == -1) {
            error.push({
              schemaPath: errorObject.schemaPath,
              instancePath: errorObject.instancePath,
              labels: [
                createLabelDescriptionFrom(
                  createControlElement(errorObject.instancePath),
                  errorObject.schema as JsonSchema,
                ).text,
              ],
              message: errorObject.message,
            });
          } else {
            error[index].labels.push(
              createLabelDescriptionFrom(
                createControlElement(errorObject.instancePath),
                errorObject.schema as JsonSchema,
              ).text,
            );
          }
        }
      }

      return error.map((v) => v.labels.join(',') + ': ' + v.message);
    });

    const hasOffset = computed(
      () => props.offsetX !== undefined || props.offsetY !== undefined,
    );
    const badgeOffsetStyle = computed(() => {
      if (!hasOffset.value) return undefined;
      return {
        '--jsonforms-primevue-badge-offset-x':
          props.offsetX !== undefined ? `${props.offsetX}px` : '0',
        '--jsonforms-primevue-badge-offset-y':
          props.offsetY !== undefined ? `${props.offsetY}px` : '0',
      };
    });

    const showTooltip = (event: Event) => {
      popover.value?.show(event);
    };

    const hideTooltip = () => {
      popover.value?.hide();
    };

    const toggleTooltip = (event: Event) => {
      popover.value?.toggle(event);
    };

    return {
      t,
      tooltipMessages,
      hasOffset,
      badgeOffsetStyle,
      popover,
      showTooltip,
      hideTooltip,
      toggleTooltip,
    };
  },
});

export default controlRenderer;
</script>

<style scoped>
.jsonforms-primevue-validation-badge {
  display: inline-block;
  position: relative;
}

.jsonforms-primevue-validation-badge-inline,
.jsonforms-primevue-overlay-badge-inline {
  display: inline-flex;
}

.jsonforms-primevue-overlay-badge-bordered {
  box-shadow: 0 0 0 2px var(--p-content-background);
}

.jsonforms-primevue-overlay-badge-floating,
.jsonforms-primevue-overlay-badge-offset {
  position: absolute;
}

.jsonforms-primevue-overlay-badge-offset {
  transform: translate(
    var(--jsonforms-primevue-badge-offset-x),
    var(--jsonforms-primevue-badge-offset-y)
  );
}

.jsonforms-primevue-validation-popover {
  max-width: 20rem;
}

.jsonforms-primevue-validation-popover-content {
  padding: 0.75rem;
}

.jsonforms-primevue-validation-popover-title {
  font-size: 0.875rem;
  font-weight: 500;
  margin: 0 0 0.5rem;
}

.jsonforms-primevue-validation-popover-message {
  font-size: 0.75rem;
  line-height: 1.25;
  margin: 0 0 0.25rem;
}

.jsonforms-primevue-validation-popover-message-last {
  margin-bottom: 0;
}
</style>
