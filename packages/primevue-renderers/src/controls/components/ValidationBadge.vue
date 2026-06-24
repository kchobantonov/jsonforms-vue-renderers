<template>
  <div>
    <div v-if="errors.length > 0" :style="outerStyle">
      <OverlayBadge
        :value="errors.length"
        :severity="color"
        :style="badgeStyle"
        @mouseenter="showTooltip"
        @mouseleave="hideTooltip"
        @click="toggleTooltip"
      >
        <slot></slot>
      </OverlayBadge>

      <Popover ref="popover" :style="popoverStyle">
        <div :style="popoverContentStyle">
          <p :style="popoverTitleStyle">
            {{
              t
                ? t('Validation Errors', 'Validation Errors')
                : 'Validation Errors'
            }}
          </p>
          <p
            v-for="(message, index) in tooltipMessages"
            :key="`${tooltipMessages.length}-${index}`"
            :style="messageStyle(index)"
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
import {
  computed,
  defineComponent,
  inject,
  ref,
  type CSSProperties,
  type PropType,
} from 'vue';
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

    const outerStyle = computed<CSSProperties>(() => ({
      display: props.inline ? 'inline-flex' : 'inline-block',
      position: 'relative',
    }));

    const badgeStyle = computed<CSSProperties>(() => {
      const style: CSSProperties = {};
      if (props.bordered) {
        style.boxShadow = '0 0 0 2px var(--p-content-background)';
      }
      if (props.inline) {
        style.display = 'inline-flex';
      }
      if (props.floating) {
        style.position = 'absolute';
      }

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
    const popoverStyle: CSSProperties = {
      maxWidth: '20rem',
    };
    const popoverContentStyle: CSSProperties = {
      padding: '0.75rem',
    };
    const popoverTitleStyle: CSSProperties = {
      fontSize: '0.875rem',
      fontWeight: '500',
      margin: '0 0 0.5rem',
    };
    const messageStyle = (index: number): CSSProperties => ({
      fontSize: '0.75rem',
      lineHeight: '1.25',
      margin: index === tooltipMessages.value.length - 1 ? '0' : '0 0 0.25rem',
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
      outerStyle,
      badgeStyle,
      popoverStyle,
      popoverContentStyle,
      popoverTitleStyle,
      messageStyle,
      popover,
      showTooltip,
      hideTooltip,
      toggleTooltip,
    };
  },
});

export default controlRenderer;
</script>
