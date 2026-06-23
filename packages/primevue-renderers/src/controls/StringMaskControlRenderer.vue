<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <InputText
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? appliedOptions.mask"
      :required="control.required"
      :invalid="!!control.errors"
      :maxlength="
        appliedOptions.restrict ? control.schema.maxLength : undefined
      "
      fluid
      :counter="control.schema.maxLength ?? undefined"
      v-bind="primevueProps('InputText')"
      @focus="handleFocus"
      @blur="handleBlur"
      v-model="maskModel"
      v-maska:[options]
    />
  </control-wrapper>
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  type RendererProps,
  useJsonFormsControl,
} from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import { Mask, type MaskTokens, vMaska } from 'maska';
import InputText from 'primevue/inputtext';
import { computed, defineComponent } from 'vue';
import { determineClearValue, usePrimeVueControl } from '../util';
import { default as ControlWrapper } from './ControlWrapper.vue';
import { DisabledIconFocus } from './directives';

const defaultTokens: MaskTokens = {
  '#': { pattern: /[0-9]/ },
  '@': { pattern: /[a-zA-Z]/ },
  '*': { pattern: /[a-zA-Z0-9]/ },
};

const controlRenderer = defineComponent({
  name: 'string-mask-control-renderer',
  components: {
    ControlWrapper,
    InputText,
  },
  directives: {
    DisabledIconFocus,
    maska: vMaska,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const adaptValue = (value: any) => value || clearValue;

    const control = usePrimeVueControl(useJsonFormsControl(props), adaptValue);

    const toTokens = (tokenParams: Record<string, any>): MaskTokens => {
      let tokens = cloneDeep(defaultTokens);
      if (tokenParams) {
        for (let key in tokenParams) {
          const value = tokenParams[key];
          if (value) {
            if (typeof value === 'string') {
              tokens[key] = { pattern: new RegExp(value) };
            } else {
              tokens[key] = { ...value, pattern: new RegExp(value.pattern) };
            }
          } else {
            delete tokens[key];
          }
        }
      }
      return tokens;
    };

    const tokens = computed(() => {
      let tokens: MaskTokens | undefined = undefined;

      if (control.appliedOptions.value.maskReplacers) {
        tokens = toTokens(control.appliedOptions.value.maskReplacers);
      }
      if (control.appliedOptions.value.tokens) {
        tokens = toTokens(control.appliedOptions.value.tokens);
      }

      if (!tokens) {
        tokens = defaultTokens;
      }

      return tokens;
    });

    const returnMaskedValue = computed(
      () => control.appliedOptions.value.returnMaskedValue === true,
    );
    const tokensReplace = computed(
      () =>
        control.appliedOptions.value.tokensReplace !==
        false /* default is true*/,
    );
    const eager = computed(
      () => control.appliedOptions.value.eager === false /* default is false*/,
    );
    const reversed = computed(
      () =>
        control.appliedOptions.value.reversed === false /* default is false*/,
    );

    const options = computed(() => ({
      mask: control.appliedOptions.value.mask,
      tokens: tokens.value,
      tokensReplace: tokensReplace.value,
      reversed: reversed.value,
      eager: eager.value,
    }));

    const mask = computed(() => new Mask(options.value));

    const maskModel = computed({
      get: () => control.control.value.data,
      set: (val: string | undefined) => {
        let value = val;
        if (!returnMaskedValue.value && value) {
          value = mask.value.unmasked(value);
        }
        if (adaptValue(value) !== control.control.value.data) {
          control.onChange(value);
        }
      },
    });

    return {
      ...control,
      maskModel,
      options,
      mask,
      returnMaskedValue,
      tokensReplace,
      eager,
      reversed,
    };
  },
});

export default controlRenderer;
</script>
