import {
  resolveChoiceOrientation,
  useChoiceOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  useJsonFormsEnumControl,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import {
  determineClearValue,
  AutocompleteEnumControlRenderer,
  AutocompleteOneOfEnumControlRenderer,
  RadioGroupControlRenderer,
  OneOfRadioGroupControlRenderer,
  useVuetifyControl,
} from '@jsonforms/vue-vuetify';
import { computed, type Component } from 'vue';
import { VAutocomplete, VRadioGroup, VSelect } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';
import { useVuetifyChoiceSearch } from '../util/choiceSearch';

function enumRenderer(
  renderer: Component,
  useControl: typeof useJsonFormsEnumControl | typeof useJsonFormsOneOfEnumControl,
  radio = false,
): Component {
  return {
    ...renderer,
    components: {
      ...(renderer as { components?: Record<string, Component> }).components,
      ...(radio
        ? { VRadioGroup: ClearableField }
        : { VSelect: ClearableField, VAutocomplete: ClearableField }),
    },
    setup(props: RendererProps<ControlElement>) {
      const binding = useVuetifyControl(useControl(props));
      const choice = useChoiceOptions(
        binding.control,
        binding.onChange,
        radio ? undefined : determineClearValue(''),
      );
      const search = radio ? undefined : useVuetifyChoiceSearch();
      return {
        ...binding,
        appliedOptions: radio
          ? binding.appliedOptions
          : computed(() => ({
              ...binding.appliedOptions.value,
              autocomplete: binding.appliedOptions.value.autocomplete === true,
            })),
        control: computed(() => ({
          ...binding.control.value,
          data: choice.selected.value,
          options: choice.indexed.value,
        })),
        onChange: choice.select,
        vuetifyProps(path: string) {
          if (path === 'v-autocomplete' && search) {
            return {
              ...search.value,
              ...binding.vuetifyProps(path),
              editor: VAutocomplete,
              adornments: binding.appliedOptions.value,
              canClear: choice.canClear.value,
            };
          }
          if (path === 'v-select' && !radio) {
            return {
              ...binding.vuetifyProps(path),
              editor: VSelect,
              adornments: binding.appliedOptions.value,
              canClear: choice.canClear.value,
            };
          }
          if (path === 'v-radio-group' && radio) {
            const { uischema, config } = binding.control.value;
            const orientation = resolveChoiceOrientation(uischema.options, config);
            return {
              inline: orientation === 'horizontal',
              'aria-orientation': orientation,
              'aria-label': binding.control.value.label,
              ...binding.vuetifyProps(path),
              editor: VRadioGroup,
              group: true,
              clearable: binding.clearable.value,
              canClear: choice.canClear.value,
            };
          }
          const radioOption = /^v-radio\[(\d+)\]$/.exec(path);
          if (radioOption && radio) {
            const indexed = choice.indexed.value[Number(radioOption[1])];
            return binding.vuetifyProps(`v-radio[${String(indexed?.choiceValue)}]`);
          }
          return binding.vuetifyProps(path);
        },
      };
    },
  } as unknown as Component;
}

export const EnumChoiceRenderer = enumRenderer(
  AutocompleteEnumControlRenderer,
  useJsonFormsEnumControl,
);
export const OneOfEnumChoiceRenderer = enumRenderer(
  AutocompleteOneOfEnumControlRenderer,
  useJsonFormsOneOfEnumControl,
);

export const RadioChoiceRenderer = enumRenderer(
  RadioGroupControlRenderer,
  useJsonFormsEnumControl,
  true,
);
export const OneOfRadioChoiceRenderer = enumRenderer(
  OneOfRadioGroupControlRenderer,
  useJsonFormsOneOfEnumControl,
  true,
);
