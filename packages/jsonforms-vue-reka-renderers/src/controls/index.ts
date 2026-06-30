import {
  and,
  formatIs,
  hasOption,
  isBooleanControl,
  isDateControl,
  isDateTimeControl,
  isEnumControl,
  isIntegerControl,
  isMultiLineControl,
  isNumberControl,
  isOneOfEnumControl,
  isRangeControl,
  isStringControl,
  isTimeControl,
  optionIs,
  rankWith,
  schemaMatches,
  uiTypeIs,
  type ControlElement,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
} from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useJsonFormsEnumControl,
  useJsonFormsMultiEnumControl,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import {
  CheckboxIndicator,
  CheckboxRoot,
  RadioGroupIndicator,
  RadioGroupItem,
  RadioGroupRoot,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SwitchRoot,
  SwitchThumb,
} from 'reka-ui';
import dayjs from 'dayjs';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { computed, defineComponent, h, type PropType } from 'vue';
import {
  determineClearValue,
  parseDateTime,
  useRekaControl,
} from '../util';
import type { Styles } from '../styles';

type ControlWrapperProps = {
  id?: string;
  description?: string;
  errors?: string;
  label?: string;
  computedLabel?: string;
  visible?: boolean;
  required?: boolean;
  persistentHint?: boolean;
  styles?: Styles;
  appliedOptions?: Record<string, any>;
};

export const ControlWrapper = defineComponent({
  name: 'reka-control-wrapper',
  props: {
    id: String,
    description: String,
    errors: String,
    label: String,
    computedLabel: String,
    visible: Boolean,
    required: Boolean,
    persistentHint: Boolean,
    styles: Object as PropType<Styles>,
    appliedOptions: Object as PropType<Record<string, any>>,
  },
  setup(props: ControlWrapperProps, { slots }) {
    return () => {
      if (props.visible === false) return null;
      const hideLabel = props.appliedOptions?.hideLabel === true;
      return h('div', { class: props.styles?.control.root }, [
        hideLabel
          ? null
          : h(
              'label',
              {
                class: props.styles?.control.label,
                for: props.id ? `${props.id}-input` : undefined,
                'data-required': props.required ? 'true' : undefined,
              },
              props.computedLabel,
            ),
        slots.default?.(),
        props.errors
          ? h('div', { class: props.styles?.control.error }, props.errors)
          : props.persistentHint && props.description
            ? h('div', { class: props.styles?.control.description }, props.description)
            : null,
      ]);
    };
  },
});

const controlProps = {
  ...rendererProps<ControlElement>(),
};

const withWrapper = (
  control: ReturnType<typeof useRekaControl>,
  input: () => any,
) =>
  h(
    ControlWrapper,
    {
      ...control.controlWrapper.value,
      styles: control.styles,
      appliedOptions: control.appliedOptions.value,
    },
    { default: input },
  );

const commonInputProps = (control: ReturnType<typeof useRekaControl>) => ({
  id: `${control.control.value.id}-input`,
  class: control.styles.control.input,
  disabled: !control.control.value.enabled || control.control.value.readonly,
  readonly: control.control.value.readonly,
  autofocus: control.appliedOptions.value.focus,
  placeholder: control.appliedOptions.value.placeholder,
  'aria-invalid': !!control.control.value.errors,
  onFocus: control.handleFocus,
  onBlur: control.handleBlur,
});

const stringModelProps = (control: ReturnType<typeof useRekaControl>) => ({
  value: control.control.value.data ?? '',
  maxlength: control.appliedOptions.value.restrict
    ? control.control.value.schema.maxLength
    : undefined,
  onInput: (event: Event) =>
    control.onChange((event.target as HTMLInputElement).value),
});

export const StringControlRenderer = defineComponent({
  name: 'reka-string-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useRekaControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );
    const suggestions = computed(() => {
      const values = control.control.value.uischema.options?.suggestion;
      return isArray(values) && every(values, isString) ? values : undefined;
    });

    return () =>
      withWrapper(control, () =>
        [
          h('input', {
            ...commonInputProps(control),
            ...stringModelProps(control),
            ...control.rekaProps('Input'),
            list: suggestions.value ? `${control.control.value.id}-suggestions` : undefined,
          }),
          suggestions.value
            ? h(
                'datalist',
                { id: `${control.control.value.id}-suggestions` },
                suggestions.value.map((value) => h('option', { value })),
              )
            : null,
        ],
      );
  },
});

export const PasswordControlRenderer = defineComponent({
  name: 'reka-password-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useRekaControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );
    return () =>
      withWrapper(control, () =>
        h('input', {
          ...commonInputProps(control),
          ...stringModelProps(control),
          ...control.rekaProps('Input'),
          type: 'password',
        }),
      );
  },
});

export const MultiStringControlRenderer = defineComponent({
  name: 'reka-multi-string-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useRekaControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );
    return () =>
      withWrapper(control, () =>
        h('textarea', {
          ...commonInputProps(control),
          ...stringModelProps(control),
          ...control.rekaProps('Textarea'),
          class: ['jsonforms-reka-textarea', control.styles.control.input],
          rows: control.appliedOptions.value.rows ?? 3,
        }),
      );
  },
});

const numberValue = (value: any, clearValue: any) =>
  value === null || value === '' || value === undefined ? clearValue : value;

export const NumberControlRenderer = defineComponent({
  name: 'reka-number-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(undefined);
    const control = useRekaControl(
      useJsonFormsControl(props),
      (value) => numberValue(value, clearValue),
      300,
    );
    return () =>
      withWrapper(control, () =>
        h('input', {
          ...commonInputProps(control),
          ...control.rekaProps('NumberInput'),
          type: 'number',
          value: control.control.value.data ?? '',
          min: control.control.value.schema.minimum,
          max: control.control.value.schema.maximum,
          step: control.appliedOptions.value.step ?? 'any',
          onInput: (event: Event) => {
            const value = (event.target as HTMLInputElement).value;
            control.onChange(value === '' ? clearValue : Number(value));
          },
        }),
      );
  },
});

export const IntegerControlRenderer = defineComponent({
  name: 'reka-integer-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(undefined);
    const control = useRekaControl(
      useJsonFormsControl(props),
      (value) => {
        const next = numberValue(value, clearValue);
        return typeof next === 'number' ? Math.trunc(next) : next;
      },
      300,
    );
    return () =>
      withWrapper(control, () =>
        h('input', {
          ...commonInputProps(control),
          ...control.rekaProps('NumberInput'),
          type: 'number',
          value: control.control.value.data ?? '',
          min: control.control.value.schema.minimum,
          max: control.control.value.schema.maximum,
          step: control.appliedOptions.value.step ?? 1,
          onInput: (event: Event) => {
            const value = (event.target as HTMLInputElement).value;
            control.onChange(value === '' ? clearValue : Math.trunc(Number(value)));
          },
        }),
      );
  },
});

export const BooleanControlRenderer = defineComponent({
  name: 'reka-boolean-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsControl(props));
    return () =>
      withWrapper(control, () =>
        h('span', { class: 'jsonforms-reka-checkbox-row' }, [
          h(
            CheckboxRoot,
            {
              id: `${control.control.value.id}-input`,
              class: 'jsonforms-reka-checkbox',
              modelValue: !!control.control.value.data,
              disabled: !control.control.value.enabled || control.control.value.readonly,
              'onUpdate:modelValue': control.onChange,
              onFocus: control.handleFocus,
              onBlur: control.handleBlur,
              ...control.rekaProps('CheckboxRoot'),
            },
            () => h(CheckboxIndicator, null, () => '✓'),
          ),
          control.appliedOptions.value.hideCheckboxLabel ? null : control.computedLabel.value,
        ]),
      );
  },
});

export const BooleanToggleControlRenderer = defineComponent({
  name: 'reka-boolean-toggle-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsControl(props));
    return () =>
      withWrapper(control, () =>
        h(
          SwitchRoot,
          {
            id: `${control.control.value.id}-input`,
            class: 'jsonforms-reka-switch',
            modelValue: !!control.control.value.data,
            disabled: !control.control.value.enabled || control.control.value.readonly,
            'onUpdate:modelValue': control.onChange,
            onFocus: control.handleFocus,
            onBlur: control.handleBlur,
            ...control.rekaProps('SwitchRoot'),
          },
          () => h(SwitchThumb, { class: 'jsonforms-reka-switch-thumb' }),
        ),
      );
  },
});

const enumOptions = (control: ReturnType<typeof useRekaControl>) =>
  (control.control.value.options ?? []).map((option: any) => ({
    label: option.label ?? option.value,
    value: option.value,
  }));

const renderSelect = (control: ReturnType<typeof useRekaControl>) =>
  h(
    SelectRoot,
    {
      modelValue: control.control.value.data,
      disabled: !control.control.value.enabled || control.control.value.readonly,
      'onUpdate:modelValue': control.onChange,
      ...control.rekaProps('SelectRoot'),
    },
    () => [
      h(
        SelectTrigger,
        {
          id: `${control.control.value.id}-input`,
          class: 'jsonforms-reka-select-trigger',
          'aria-invalid': !!control.control.value.errors,
          ...control.rekaProps('SelectTrigger'),
        },
        () => h(SelectValue, { placeholder: control.appliedOptions.value.placeholder ?? 'Select...' }),
      ),
      h(SelectPortal, null, () =>
        h(SelectContent, { class: 'jsonforms-reka-select-content' }, () =>
          h(SelectViewport, null, () =>
            enumOptions(control).map((option) =>
              h(
                SelectItem,
                {
                  key: String(option.value),
                  value: option.value,
                  class: 'jsonforms-reka-select-item',
                },
                () => h(SelectItemText, null, () => option.label),
              ),
            ),
          ),
        ),
      ),
    ],
  );

export const EnumControlRenderer = defineComponent({
  name: 'reka-enum-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useRekaControl(useJsonFormsEnumControl(props), (value) =>
      value === null ? clearValue : value,
    );
    return () => withWrapper(control, () => renderSelect(control));
  },
});

export const OneOfEnumControlRenderer = defineComponent({
  name: 'reka-oneof-enum-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useRekaControl(
      useJsonFormsOneOfEnumControl(props),
      (value) => (value === null ? clearValue : value),
    );
    return () => withWrapper(control, () => renderSelect(control));
  },
});

export const RadioGroupControlRenderer = defineComponent({
  name: 'reka-radio-group-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsEnumControl(props));
    return () =>
      withWrapper(control, () =>
        h(
          RadioGroupRoot,
          {
            class: 'jsonforms-reka-radio-group',
            modelValue: control.control.value.data,
            disabled: !control.control.value.enabled || control.control.value.readonly,
            'onUpdate:modelValue': control.onChange,
            ...control.rekaProps('RadioGroupRoot'),
          },
          () =>
            enumOptions(control).map((option) =>
              h('label', { key: String(option.value), class: 'jsonforms-reka-radio-row' }, [
                h(
                  RadioGroupItem,
                  {
                    value: option.value,
                    class: 'jsonforms-reka-radio',
                    disabled: !control.control.value.enabled || control.control.value.readonly,
                  },
                  () => h(RadioGroupIndicator, null, () => '•'),
                ),
                option.label,
              ]),
            ),
        ),
      );
  },
});

export const OneOfRadioGroupControlRenderer = defineComponent({
  name: 'reka-oneof-radio-group-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsOneOfEnumControl(props));
    return () =>
      withWrapper(control, () =>
        h(
          RadioGroupRoot,
          {
            class: 'jsonforms-reka-radio-group',
            modelValue: control.control.value.data,
            disabled: !control.control.value.enabled || control.control.value.readonly,
            'onUpdate:modelValue': control.onChange,
            ...control.rekaProps('RadioGroupRoot'),
          },
          () =>
            enumOptions(control).map((option) =>
              h('label', { key: String(option.value), class: 'jsonforms-reka-radio-row' }, [
                h(
                  RadioGroupItem,
                  {
                    value: option.value,
                    class: 'jsonforms-reka-radio',
                    disabled: !control.control.value.enabled || control.control.value.readonly,
                  },
                  () => h(RadioGroupIndicator, null, () => '•'),
                ),
                option.label,
              ]),
            ),
        ),
      );
  },
});

export const EnumArrayRenderer = defineComponent({
  name: 'reka-enum-array-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsMultiEnumControl(props));
    return () =>
      withWrapper(control, () =>
        h(
          'select',
          {
            id: `${control.control.value.id}-input`,
            class: 'jsonforms-reka-native-select',
            multiple: true,
            value: control.control.value.data ?? [],
            disabled: !control.control.value.enabled || control.control.value.readonly,
            'aria-invalid': !!control.control.value.errors,
            onChange: (event: Event) => {
              const selected = Array.from(
                (event.target as HTMLSelectElement).selectedOptions,
              ).map((option) => option.value);
              control.onChange(selected);
            },
          },
          enumOptions(control).map((option) =>
            h(
              'option',
              {
                key: String(option.value),
                value: option.value,
                selected: (control.control.value.data ?? []).includes(option.value),
              },
              option.label,
            ),
          ),
        ),
      );
  },
});

export const SliderControlRenderer = defineComponent({
  name: 'reka-slider-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(undefined);
    const control = useRekaControl(
      useJsonFormsControl(props),
      (value) => numberValue(Array.isArray(value) ? value[0] : value, clearValue),
    );
    return () =>
      withWrapper(control, () =>
        h(
          SliderRoot,
          {
            class: 'jsonforms-reka-slider',
            modelValue: [control.control.value.data ?? control.control.value.schema.minimum ?? 0],
            min: control.control.value.schema.minimum,
            max: control.control.value.schema.maximum,
            step: control.appliedOptions.value.step ?? 1,
            disabled: !control.control.value.enabled || control.control.value.readonly,
            'onUpdate:modelValue': control.onChange,
            ...control.rekaProps('SliderRoot'),
          },
          () => [
            h(SliderTrack, { class: 'jsonforms-reka-slider-track' }, () =>
              h(SliderRange, { class: 'jsonforms-reka-slider-range' }),
            ),
            h(SliderThumb, { class: 'jsonforms-reka-slider-thumb' }),
          ],
        ),
      );
  },
});

const dateFormats = ['YYYY-MM-DD'];
const timeFormats = ['HH:mm:ss', 'HH:mm'];
const dateTimeFormats = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
  'YYYY-MM-DD HH:mm:ss',
];

const dateInput = (
  control: ReturnType<typeof useRekaControl>,
  type: 'date' | 'datetime-local' | 'time',
  format: string,
  saveFormat: string,
  formats: string[],
) =>
  h('input', {
    ...commonInputProps(control),
    ...control.rekaProps('Input'),
    type,
    value:
      parseDateTime(control.control.value.data, [saveFormat, format, ...formats])?.format(format) ??
      '',
    onInput: (event: Event) => {
      const value = (event.target as HTMLInputElement).value;
      control.onChange(value ? dayjs(value).format(saveFormat) : determineClearValue(''));
    },
  });

export const DateControlRenderer = defineComponent({
  name: 'reka-date-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsControl(props), (value) => value || determineClearValue(''));
    return () =>
      withWrapper(control, () =>
        dateInput(
          control,
          'date',
          'YYYY-MM-DD',
          control.appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD',
          dateFormats,
        ),
      );
  },
});

export const DateTimeControlRenderer = defineComponent({
  name: 'reka-date-time-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsControl(props), (value) => value || determineClearValue(''));
    return () =>
      withWrapper(control, () =>
        dateInput(
          control,
          'datetime-local',
          'YYYY-MM-DDTHH:mm:ss',
          control.appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ss',
          dateTimeFormats,
        ),
      );
  },
});

export const TimeControlRenderer = defineComponent({
  name: 'reka-time-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useRekaControl(useJsonFormsControl(props), (value) => value || determineClearValue(''));
    return () =>
      withWrapper(control, () =>
        dateInput(
          control,
          'time',
          'HH:mm:ss',
          control.appliedOptions.value.timeSaveFormat ?? 'HH:mm:ss',
          timeFormats,
        ),
      );
  },
});

export const AnyOfStringOrEnumControlRenderer = defineComponent({
  name: 'reka-anyof-string-or-enum-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useRekaControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );
    const options = computed(() => {
      const schemas = control.control.value.schema.anyOf as JsonSchema[] | undefined;
      return (schemas ?? [])
        .flatMap((schema) => schema.enum ?? [])
        .filter((value): value is string => typeof value === 'string');
    });
    return () =>
      withWrapper(control, () =>
        [
          h('input', {
            ...commonInputProps(control),
            ...stringModelProps(control),
            ...control.rekaProps('Input'),
            list: `${control.control.value.id}-anyof`,
          }),
          h(
            'datalist',
            { id: `${control.control.value.id}-anyof` },
            options.value.map((value) => h('option', { value })),
          ),
        ],
      );
  },
});

export const StringMaskControlRenderer = StringControlRenderer;

const findEnumSchema = (schemas: JsonSchema[]) =>
  schemas.find(
    (schema) =>
      schema.enum !== undefined &&
      (schema.type === 'string' || schema.type === undefined),
  );
const findTextSchema = (schemas: JsonSchema[]) =>
  schemas.find((schema) => schema.type === 'string' && schema.enum === undefined);
const hasEnumAndText = (schemas: JsonSchema[]): boolean => {
  const enumSchema = findEnumSchema(schemas);
  const stringSchema = findTextSchema(schemas);
  const wrongType = schemas.find((schema) => schema.type && schema.type !== 'string');
  return !!enumSchema && !!stringSchema && !wrongType;
};
const simpleAnyOf = and(
  uiTypeIs('Control'),
  schemaMatches(
    (schema) => Array.isArray(schema.anyOf) && hasEnumAndText(schema.anyOf),
  ),
);

const enumArrayTester = and(
  uiTypeIs('Control'),
  schemaMatches(
    (schema) =>
      schema.type === 'array' &&
      schema.uniqueItems === true &&
      typeof schema.items === 'object' &&
      !Array.isArray(schema.items) &&
      (((schema.items as JsonSchema).enum?.length ?? 0) > 0 ||
        ((schema.items as JsonSchema).oneOf?.length ?? 0) > 0),
  ),
);

export const anyOfStringOrEnumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AnyOfStringOrEnumControlRenderer,
  tester: rankWith(5, simpleAnyOf),
};
export const booleanControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: BooleanControlRenderer,
  tester: rankWith(1, isBooleanControl),
};
export const booleanToggleControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: BooleanToggleControlRenderer,
  tester: rankWith(3, and(isBooleanControl, optionIs('toggle', true))),
};
export const dateControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: DateControlRenderer,
  tester: rankWith(2, isDateControl),
};
export const dateTimeControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: DateTimeControlRenderer,
  tester: rankWith(2, isDateTimeControl),
};
export const enumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: EnumControlRenderer,
  tester: rankWith(2, isEnumControl),
};
export const enumArrayRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: EnumArrayRenderer,
  tester: rankWith(5, enumArrayTester),
};
export const integerControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: IntegerControlRenderer,
  tester: rankWith(1, isIntegerControl),
};
export const multiStringControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: MultiStringControlRenderer,
  tester: rankWith(2, and(isStringControl, isMultiLineControl)),
};
export const numberControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: NumberControlRenderer,
  tester: rankWith(1, isNumberControl),
};
export const oneOfEnumControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfEnumControlRenderer,
  tester: rankWith(2, isOneOfEnumControl),
};
export const oneOfRadioGroupControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRadioGroupControlRenderer,
  tester: rankWith(4, and(isOneOfEnumControl, optionIs('format', 'radio'))),
};
export const passwordControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: PasswordControlRenderer,
  tester: rankWith(4, and(isStringControl, formatIs('password'))),
};
export const radioGroupControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: RadioGroupControlRenderer,
  tester: rankWith(4, and(isEnumControl, optionIs('format', 'radio'))),
};
export const sliderControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: SliderControlRenderer,
  tester: rankWith(4, and(isRangeControl, isNumberControl)),
};
export const stringControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: StringControlRenderer,
  tester: rankWith(1, isStringControl),
};
export const stringMaskControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: StringMaskControlRenderer,
  tester: rankWith(4, and(isStringControl, hasOption('mask'))),
};
export const timeControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: TimeControlRenderer,
  tester: rankWith(2, isTimeControl),
};

export const controlRenderers = [
  anyOfStringOrEnumControlRendererEntry,
  booleanToggleControlRendererEntry,
  booleanControlRendererEntry,
  dateControlRendererEntry,
  dateTimeControlRendererEntry,
  enumArrayRendererEntry,
  oneOfRadioGroupControlRendererEntry,
  radioGroupControlRendererEntry,
  enumControlRendererEntry,
  oneOfEnumControlRendererEntry,
  integerControlRendererEntry,
  multiStringControlRendererEntry,
  numberControlRendererEntry,
  passwordControlRendererEntry,
  sliderControlRendererEntry,
  stringMaskControlRendererEntry,
  stringControlRendererEntry,
  timeControlRendererEntry,
];
