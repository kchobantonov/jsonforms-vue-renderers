import { useVuetifyControl } from '../util/controlFeedback';
import {
  choicePermissions,
  isRadioChoiceEditable,
  radioChoiceProps,
  resolveChoiceOrientation,
  useChoiceOptions,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement, ControlProps } from '@jsonforms/core';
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
} from '@jsonforms/vue-vuetify';
import { computed, type Component } from 'vue';
import { VAutocomplete, VRadioGroup, VSelect } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';
import { useVuetifyChoiceSearch } from '../util/choiceSearch';

function radioGroupProps(
  control: Pick<ControlProps, 'uischema' | 'label' | 'errors'> &
    Parameters<typeof radioChoiceProps>[0],
  native: Record<string, unknown>,
) {
  const orientation = resolveChoiceOrientation(control.uischema.options, control.config);
  return {
    inline: orientation === 'horizontal',
    'aria-orientation': orientation,
    'aria-label': control.label,
    'aria-labelledby': null,
    ...radioChoiceProps(control, native),
    'aria-invalid': !!control.errors || undefined,
    readonly: control.readonly || native.readonly === true,
    editor: VRadioGroup,
    group: true,
  };
}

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
      const tableCellLabel = useTableCellLabel();
      const cellLabel = computed(() =>
        props.uischema.options?.tableCell === true ? tableCellLabel() : undefined,
      );
      const radioProps = computed(() =>
        radioGroupProps(binding.control.value, binding.vuetifyProps('v-radio-group')),
      );
      const searchable = computed(() => binding.appliedOptions.value.autocomplete === true);
      const selectPath = computed(() => (searchable.value ? 'v-autocomplete' : 'v-select'));
      const nativeSelect = computed(() => binding.vuetifyProps(selectPath.value));
      const selectPermission = computed(() =>
        choicePermissions(binding.control.value, nativeSelect.value),
      );
      const choice = useChoiceOptions(
        binding.control,
        (value) => {
          const editable = radio
            ? isRadioChoiceEditable(radioProps.value)
            : selectPermission.value.editable;
          if (editable) binding.onChange(value);
        },
        radio ? undefined : determineClearValue(''),
      );
      const search = radio ? undefined : useVuetifyChoiceSearch();
      function selectWidgetProps(path: string) {
        if (path !== selectPath.value) return binding.vuetifyProps(path);
        const { disabled, readonly } = selectPermission.value;
        const { label, required, errors } = binding.control.value;
        return {
          ...(searchable.value ? search?.value : undefined),
          'aria-label': nativeSelect.value.label ?? cellLabel.value ?? label,
          'aria-labelledby': null,
          ...nativeSelect.value,
          disabled,
          readonly,
          'aria-required': required || undefined,
          'aria-invalid': !!errors,
          editor: searchable.value ? VAutocomplete : VSelect,
          adornments: binding.appliedOptions.value,
          canClear: choice.canClear.value,
        };
      }
      function radioWidgetProps(path: string) {
        if (path === 'v-radio-group') {
          return {
            ...radioProps.value,
            clearable: binding.clearable.value,
            canClear: choice.canClear.value,
          };
        }
        const radioOption = /^v-radio\[(\d+)\]$/.exec(path);
        if (!radioOption) return binding.vuetifyProps(path);
        const indexed = choice.indexed.value[Number(radioOption[1])];
        return binding.vuetifyProps(`v-radio[${String(indexed?.choiceValue)}]`);
      }
      return {
        ...binding,
        appliedOptions: radio
          ? binding.appliedOptions
          : computed(() => ({
              ...binding.appliedOptions.value,
              autocomplete: searchable.value,
            })),
        control: computed(() => ({
          ...binding.control.value,
          data: choice.selected.value,
          options: choice.indexed.value,
        })),
        onChange: choice.select,
        vuetifyProps: radio ? radioWidgetProps : selectWidgetProps,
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
