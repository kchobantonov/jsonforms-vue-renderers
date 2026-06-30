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
  AutoComplete,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Radio,
  Select,
  Slider,
  Switch,
  TimePicker,
} from 'ant-design-vue';
import dayjs from 'dayjs';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import {
  computed,
  defineComponent,
  h,
  ref,
  type Component,
  type PropType,
} from 'vue';

import {
  determineClearValue,
  parseDateTime,
  useAntdvControl,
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

const FormItem = Form.Item as Component;
const PasswordInput = Input.Password as Component;
const TextArea = Input.TextArea as Component;
const RadioGroup = Radio.Group as Component;

export const ControlWrapper = defineComponent({
  name: 'antdv-control-wrapper',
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
      if (props.visible === false) {
        return null;
      }
      const hideLabel = props.appliedOptions?.hideLabel === true;
      const help = props.errors || (props.persistentHint && props.description);
      return h(
        FormItem,
        {
          class: props.styles?.control.root,
          htmlFor: props.id ? `${props.id}-input` : undefined,
          label: hideLabel ? undefined : props.computedLabel,
          required: props.required,
          validateStatus: props.errors ? 'error' : undefined,
          help,
        },
        slots.default,
      );
    };
  },
});

const controlProps = {
  ...rendererProps<ControlElement>(),
};

const withWrapper = (
  control: ReturnType<typeof useAntdvControl>,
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

const commonInputProps = (control: ReturnType<typeof useAntdvControl>) => ({
  id: `${control.control.value.id}-input`,
  class: control.styles.control.input,
  disabled: !control.control.value.enabled,
  readonly: control.control.value.readonly,
  autofocus: control.appliedOptions.value.focus,
  placeholder: control.appliedOptions.value.placeholder,
  status: control.control.value.errors ? 'error' : undefined,
  onFocus: control.handleFocus,
  onBlur: control.handleBlur,
});

const stringModelProps = (control: ReturnType<typeof useAntdvControl>) => ({
  value: control.control.value.data ?? '',
  maxlength: control.appliedOptions.value.restrict
    ? control.control.value.schema.maxLength
    : undefined,
  'onUpdate:value': control.onChange,
});

export const StringControlRenderer = defineComponent({
  name: 'antdv-string-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );

    const suggestions = computed(() => {
      const values = control.control.value.uischema.options?.suggestion;
      return isArray(values) && every(values, isString) ? values : undefined;
    });
    const options = ref<{ value: string }[]>([]);
    const updateOptions = (query = '') => {
      const source = suggestions.value ?? [];
      options.value = source
        .filter((value) => value.toLowerCase().includes(query.toLowerCase()))
        .map((value) => ({ value }));
    };

    return () =>
      withWrapper(control, () =>
        suggestions.value
          ? h(AutoComplete, {
              ...commonInputProps(control),
              ...stringModelProps(control),
              ...control.antdvProps('AutoComplete'),
              options: options.value,
              allowClear: control.clearable.value,
              onFocus: (event: FocusEvent) => {
                control.handleFocus();
                updateOptions();
                const onFocus = control.antdvProps('AutoComplete').onFocus;
                if (typeof onFocus === 'function') {
                  onFocus(event);
                }
              },
              onSearch: updateOptions,
            })
          : h(Input, {
              ...commonInputProps(control),
              ...stringModelProps(control),
              ...control.antdvProps('Input'),
              allowClear: control.clearable.value,
            }),
      );
  },
});

export const PasswordControlRenderer = defineComponent({
  name: 'antdv-password-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );

    return () =>
      withWrapper(control, () =>
        h(PasswordInput, {
          ...commonInputProps(control),
          ...stringModelProps(control),
          ...control.antdvProps('InputPassword'),
          allowClear: control.clearable.value,
        }),
      );
  },
});

export const MultiStringControlRenderer = defineComponent({
  name: 'antdv-multi-string-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );

    return () =>
      withWrapper(control, () =>
        h(TextArea, {
          ...commonInputProps(control),
          ...stringModelProps(control),
          ...control.antdvProps('TextArea'),
          rows:
            control.appliedOptions.value.trim &&
            control.control.value.schema.maxLength !== undefined
              ? control.control.value.schema.maxLength
              : 3,
        }),
      );
  },
});

const numberValue = (value: any, clearValue: any) =>
  value === null || value === '' || value === undefined ? clearValue : value;

export const NumberControlRenderer = defineComponent({
  name: 'antdv-number-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(undefined);
    const control = useAntdvControl(
      useJsonFormsControl(props),
      (value) => numberValue(value, clearValue),
      300,
    );

    return () =>
      withWrapper(control, () =>
        h(InputNumber, {
          ...commonInputProps(control),
          ...control.antdvProps('InputNumber'),
          value: control.control.value.data,
          min: control.control.value.schema.minimum,
          max: control.control.value.schema.maximum,
          step: control.appliedOptions.value.step,
          style: { width: '100%' },
          'onUpdate:value': control.onChange,
        }),
      );
  },
});

export const IntegerControlRenderer = defineComponent({
  name: 'antdv-integer-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(undefined);
    const control = useAntdvControl(
      useJsonFormsControl(props),
      (value) => {
        const next = numberValue(value, clearValue);
        return typeof next === 'number' ? Math.trunc(next) : next;
      },
      300,
    );

    return () =>
      withWrapper(control, () =>
        h(InputNumber, {
          ...commonInputProps(control),
          ...control.antdvProps('InputNumber'),
          value: control.control.value.data,
          min: control.control.value.schema.minimum,
          max: control.control.value.schema.maximum,
          precision: 0,
          step: control.appliedOptions.value.step ?? 1,
          style: { width: '100%' },
          'onUpdate:value': control.onChange,
        }),
      );
  },
});

export const BooleanControlRenderer = defineComponent({
  name: 'antdv-boolean-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useAntdvControl(useJsonFormsControl(props));

    return () =>
      withWrapper(control, () =>
        h(
          Checkbox,
          {
            ...control.antdvProps('Checkbox'),
            checked: !!control.control.value.data,
            disabled: !control.control.value.enabled || control.control.value.readonly,
            'onUpdate:checked': control.onChange,
            onFocus: control.handleFocus,
            onBlur: control.handleBlur,
          },
          () => control.appliedOptions.value.hideCheckboxLabel ? undefined : control.computedLabel.value,
        ),
      );
  },
});

export const BooleanToggleControlRenderer = defineComponent({
  name: 'antdv-boolean-toggle-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useAntdvControl(useJsonFormsControl(props));

    return () =>
      withWrapper(control, () =>
        h(Switch, {
          ...control.antdvProps('Switch'),
          checked: !!control.control.value.data,
          disabled: !control.control.value.enabled || control.control.value.readonly,
          'onUpdate:checked': control.onChange,
          onFocus: control.handleFocus,
          onBlur: control.handleBlur,
        }),
      );
  },
});

const selectProps = (control: ReturnType<typeof useAntdvControl>) => ({
  ...commonInputProps(control),
  readonly: undefined,
  value: control.control.value.data,
  options: control.control.value.options,
  allowClear: control.clearable.value,
  style: { width: '100%' },
  disabled: !control.control.value.enabled || control.control.value.readonly,
  'onUpdate:value': control.onChange,
});

export const EnumControlRenderer = defineComponent({
  name: 'antdv-enum-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(useJsonFormsEnumControl(props), (value) =>
      value === null ? clearValue : value,
    );

    return () =>
      withWrapper(control, () =>
        h(Select, {
          ...selectProps(control),
          ...control.antdvProps('Select'),
        }),
      );
  },
});

export const OneOfEnumControlRenderer = defineComponent({
  name: 'antdv-oneof-enum-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(
      useJsonFormsOneOfEnumControl(props),
      (value) => (value === null ? clearValue : value),
    );

    return () =>
      withWrapper(control, () =>
        h(Select, {
          ...selectProps(control),
          ...control.antdvProps('Select'),
        }),
      );
  },
});

export const RadioGroupControlRenderer = defineComponent({
  name: 'antdv-radio-group-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useAntdvControl(useJsonFormsEnumControl(props));

    return () =>
      withWrapper(control, () =>
        h(RadioGroup, {
          ...commonInputProps(control),
          ...control.antdvProps('RadioGroup'),
          value: control.control.value.data,
          options: control.control.value.options,
          disabled: !control.control.value.enabled || control.control.value.readonly,
          'onUpdate:value': control.onChange,
        }),
      );
  },
});

export const OneOfRadioGroupControlRenderer = defineComponent({
  name: 'antdv-oneof-radio-group-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useAntdvControl(useJsonFormsOneOfEnumControl(props));

    return () =>
      withWrapper(control, () =>
        h(RadioGroup, {
          ...commonInputProps(control),
          ...control.antdvProps('RadioGroup'),
          value: control.control.value.data,
          options: control.control.value.options,
          disabled: !control.control.value.enabled || control.control.value.readonly,
          'onUpdate:value': control.onChange,
        }),
      );
  },
});

export const EnumArrayRenderer = defineComponent({
  name: 'antdv-enum-array-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const control = useAntdvControl(useJsonFormsMultiEnumControl(props));

    return () =>
      withWrapper(control, () =>
        h(Select, {
          ...selectProps(control),
          ...control.antdvProps('Select'),
          mode: 'multiple',
          value: control.control.value.data ?? [],
        }),
      );
  },
});

export const SliderControlRenderer = defineComponent({
  name: 'antdv-slider-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(undefined);
    const control = useAntdvControl(
      useJsonFormsControl(props),
      (value) => numberValue(value, clearValue),
    );

    return () =>
      withWrapper(control, () =>
        h(Slider, {
          ...control.antdvProps('Slider'),
          value: control.control.value.data,
          min: control.control.value.schema.minimum,
          max: control.control.value.schema.maximum,
          step: control.appliedOptions.value.step,
          disabled: !control.control.value.enabled || control.control.value.readonly,
          'onUpdate:value': control.onChange,
          onFocus: control.handleFocus,
          onBlur: control.handleBlur,
        }),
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

export const DateControlRenderer = defineComponent({
  name: 'antdv-date-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(useJsonFormsControl(props), (value) =>
      value || clearValue,
    );
    const format = computed(() => control.appliedOptions.value.dateFormat ?? 'YYYY-MM-DD');
    const saveFormat = computed(
      () => control.appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD',
    );
    const pickerValue = computed(() =>
      parseDateTime(control.control.value.data, [saveFormat.value, format.value, ...dateFormats]),
    );

    return () =>
      withWrapper(control, () =>
        h(DatePicker, {
          ...commonInputProps(control),
          ...control.antdvProps('DatePicker'),
          readonly: undefined,
          value: pickerValue.value,
          format: format.value,
          disabled: !control.control.value.enabled || control.control.value.readonly,
          allowClear: control.clearable.value,
          style: { width: '100%' },
          onChange: (value: any) => {
            control.onChange(value ? dayjs(value).format(saveFormat.value) : clearValue);
          },
        }),
      );
  },
});

export const DateTimeControlRenderer = defineComponent({
  name: 'antdv-date-time-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(useJsonFormsControl(props), (value) =>
      value || clearValue,
    );
    const format = computed(
      () => control.appliedOptions.value.dateTimeFormat ?? 'YYYY-MM-DD HH:mm:ss',
    );
    const saveFormat = computed(
      () => control.appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ss',
    );
    const pickerValue = computed(() =>
      parseDateTime(control.control.value.data, [
        saveFormat.value,
        format.value,
        ...dateTimeFormats,
      ]),
    );

    return () =>
      withWrapper(control, () =>
        h(DatePicker, {
          ...commonInputProps(control),
          ...control.antdvProps('DatePicker'),
          readonly: undefined,
          value: pickerValue.value,
          format: format.value,
          showTime: true,
          disabled: !control.control.value.enabled || control.control.value.readonly,
          allowClear: control.clearable.value,
          style: { width: '100%' },
          onChange: (value: any) => {
            control.onChange(value ? dayjs(value).format(saveFormat.value) : clearValue);
          },
        }),
      );
  },
});

export const TimeControlRenderer = defineComponent({
  name: 'antdv-time-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(useJsonFormsControl(props), (value) =>
      value || clearValue,
    );
    const format = computed(() => control.appliedOptions.value.timeFormat ?? 'HH:mm:ss');
    const saveFormat = computed(
      () => control.appliedOptions.value.timeSaveFormat ?? 'HH:mm:ss',
    );
    const pickerValue = computed(() =>
      parseDateTime(control.control.value.data, [saveFormat.value, format.value, ...timeFormats]),
    );

    return () =>
      withWrapper(control, () =>
        h(TimePicker, {
          ...commonInputProps(control),
          ...control.antdvProps('TimePicker'),
          readonly: undefined,
          value: pickerValue.value,
          format: format.value,
          disabled: !control.control.value.enabled || control.control.value.readonly,
          allowClear: control.clearable.value,
          style: { width: '100%' },
          onChange: (value: any) => {
            control.onChange(value ? dayjs(value).format(saveFormat.value) : clearValue);
          },
        }),
      );
  },
});

export const AnyOfStringOrEnumControlRenderer = defineComponent({
  name: 'antdv-anyof-string-or-enum-control-renderer',
  props: controlProps,
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = useAntdvControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );
    const options = computed(() => {
      const schemas = control.control.value.schema.anyOf as JsonSchema[] | undefined;
      return (schemas ?? [])
        .flatMap((schema) => schema.enum ?? [])
        .filter((value): value is string => typeof value === 'string')
        .map((value) => ({ value }));
    });

    return () =>
      withWrapper(control, () =>
        h(AutoComplete, {
          ...commonInputProps(control),
          ...stringModelProps(control),
          ...control.antdvProps('AutoComplete'),
          options: options.value,
          allowClear: control.clearable.value,
        }),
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
  tester: rankWith(5, isOneOfEnumControl),
};
export const oneOfRadioGroupControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRadioGroupControlRenderer,
  tester: rankWith(20, and(isOneOfEnumControl, optionIs('format', 'radio'))),
};
export const passwordControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: PasswordControlRenderer,
  tester: rankWith(2, and(isStringControl, formatIs('password'))),
};
export const radioGroupControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: RadioGroupControlRenderer,
  tester: rankWith(20, and(isEnumControl, optionIs('format', 'radio'))),
};
export const sliderControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: SliderControlRenderer,
  tester: rankWith(4, isRangeControl),
};
export const stringControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: StringControlRenderer,
  tester: rankWith(1, isStringControl),
};
export const stringMaskControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: StringMaskControlRenderer,
  tester: rankWith(2, and(isStringControl, hasOption('mask'))),
};
export const timeControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: TimeControlRenderer,
  tester: rankWith(2, isTimeControl),
};

export const controlRenderers = [
  anyOfStringOrEnumControlRendererEntry,
  booleanControlRendererEntry,
  booleanToggleControlRendererEntry,
  dateControlRendererEntry,
  dateTimeControlRendererEntry,
  enumControlRendererEntry,
  enumArrayRendererEntry,
  integerControlRendererEntry,
  multiStringControlRendererEntry,
  numberControlRendererEntry,
  oneOfEnumControlRendererEntry,
  oneOfRadioGroupControlRendererEntry,
  passwordControlRendererEntry,
  radioGroupControlRendererEntry,
  sliderControlRendererEntry,
  stringControlRendererEntry,
  stringMaskControlRendererEntry,
  timeControlRendererEntry,
];
