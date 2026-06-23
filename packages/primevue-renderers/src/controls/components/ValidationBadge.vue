<template>
  <div>
    <div v-if="errors.length > 0" class="relative inline-block">
      <OverlayBadge
        :value="errors.length"
        :severity="color"
        :class="badgeClasses"
        :style="badgeStyle"
        @mouseenter="showTooltip"
        @mouseleave="hideTooltip"
        @click="toggleTooltip"
      >
        <slot></slot>
      </OverlayBadge>

      <Popover ref="popover" class="max-w-xs">
        <div class="p-3">
          <p class="font-medium mb-2 text-sm">
            {{
              t
                ? t('Validation Errors', 'Validation Errors')
                : 'Validation Errors'
            }}
          </p>
          <p
            v-for="(message, index) in tooltipMessages"
            :key="`${tooltipMessages.length}-${index}`"
            class="mb-1 text-xs leading-tight last:mb-0"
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

    const badgeClasses = computed(() => {
      const classes: string[] = [];

      if (props.bordered) {
        classes.push('ring-2 ring-white dark:ring-gray-800');
      }

      if (props.inline) {
        classes.push('inline-flex');
      }

      if (props.floating) {
        classes.push('absolute');
      }

      return classes.join(' ');
    });

    const badgeStyle = computed(() => {
      const style: Record<string, string> = {};

      // Handle custom positioning with offsetX and offsetY
      if (props.offsetX !== undefined || props.offsetY !== undefined) {
        const translateX =
          props.offsetX !== undefined ? `${props.offsetX}px` : '0';
        const translateY =
          props.offsetY !== undefined ? `${props.offsetY}px` : '0';
        style.transform = `translate(${translateX}, ${translateY})`;

        if (!props.floating) {
          style.position = 'absolute';
        }
      }

      return style;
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
      badgeClasses,
      badgeStyle,
      popover,
      showTooltip,
      hideTooltip,
      toggleTooltip,
    };
  },
});

export default controlRenderer;
</script>
