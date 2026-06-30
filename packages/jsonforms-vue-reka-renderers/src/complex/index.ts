import {
  composePaths,
  createCombinatorRenderInfos,
  createDefaultValue,
  findUISchema,
  Generate,
  and,
  isAllOfControl,
  isAnyOfControl,
  isObjectArrayControl,
  isObjectControl,
  isOneOfControl,
  isPrimitiveArrayControl,
  optionIs,
  or,
  rankWith,
  type CombinatorSubSchemaRenderInfo,
  type ControlElement,
  type GroupLayout,
  type JsonFormsRendererRegistryEntry,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsAllOfControl,
  useJsonFormsAnyOfControl,
  useJsonFormsArrayControl,
  useJsonFormsControlWithDetail,
  useJsonFormsOneOfControl,
  type RendererProps,
} from '@jsonforms/vue';
import {
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from 'reka-ui';
import cloneDeep from 'lodash/cloneDeep';
import isEmpty from 'lodash/isEmpty';
import startCase from 'lodash/startCase';
import { computed, defineComponent, h, provide, ref, type ComputedRef } from 'vue';
import {
  IsDynamicPropertyContext,
  isControlEditable,
  useControlAppliedOptions,
  useRekaProps,
} from '../util';
import { useStyles } from '../styles';

const dispatch = (
  control: ComputedRef<any>,
  schema: any,
  uischema: UISchemaElement,
  path = control.value.path,
  key?: string,
) =>
  h(DispatchRenderer, {
    key,
    schema,
    uischema,
    path,
    enabled: control.value.enabled,
    readonly: control.value.readonly,
    renderers: control.value.renderers,
    cells: control.value.cells,
  });

export const ObjectRenderer = defineComponent({
  name: 'reka-object-renderer',
  props: rendererProps<ControlElement>(),
  setup(props: RendererProps<ControlElement>) {
    const input = useJsonFormsControlWithDetail(props);
    provide(IsDynamicPropertyContext, false);

    const detailUiSchema = computed<UISchemaElement>(() => {
      const control = input.control.value;
      const generator = () => {
        const generated = Generate.uiSchema(
          control.schema,
          'Group',
          undefined,
          control.rootSchema,
        );
        if (isEmpty(control.path)) {
          generated.type = 'VerticalLayout';
        } else {
          (generated as GroupLayout).label = control.label;
        }
        return generated;
      };

      const result = findUISchema(
        control.uischemas,
        control.schema,
        control.uischema.scope,
        control.path,
        generator,
        control.uischema,
        control.rootSchema,
      );
      return cloneDeep(result);
    });

    return () =>
      input.control.value.visible
        ? dispatch(input.control, input.control.value.schema, detailUiSchema.value)
        : null;
  },
});

const arrayItemUiSchema = (schema: any, propName?: string): ControlElement => ({
  type: 'Control',
  scope:
    schema.type === 'object' && propName
      ? `#/properties/${propName}`
      : '#',
  label: false,
});

export const ArrayControlRenderer = defineComponent({
  name: 'reka-array-control-renderer',
  props: rendererProps<ControlElement>(),
  setup(props: RendererProps<ControlElement>) {
    const input = useJsonFormsArrayControl(props);
    const appliedOptions = useControlAppliedOptions(input);
    const styles = useStyles(input.control.value.uischema);
    const rekaProps = useRekaProps(appliedOptions);
    const dataLength = computed(() => input.control.value.data?.length ?? 0);
    const validColumnProps = computed(() => {
      const schema = input.control.value.schema;
      if (schema.type === 'object' && typeof schema.properties === 'object') {
        return Object.keys(schema.properties).filter(
          (prop) => schema.properties![prop].type !== 'array',
        );
      }
      return [''];
    });
    const add = () => {
      input.addItem(
        input.control.value.path,
        createDefaultValue(input.control.value.schema, input.control.value.rootSchema),
      )();
    };
    const remove = (index: number) => {
      input.removeItems?.(input.control.value.path, [index])();
    };

    return () => {
      const control = input.control.value;
      if (!control.visible) return null;
      return h('div', { class: styles.arrayList.root }, [
        h('div', { class: styles.arrayList.toolbar }, [
          h('strong', { class: styles.arrayList.title }, control.label),
          h(
            'button',
            {
              type: 'button',
              class: 'jsonforms-reka-button jsonforms-reka-button-primary',
              disabled:
                !isControlEditable(control) ||
                (appliedOptions.value.restrict &&
                  control.arraySchema?.maxItems !== undefined &&
                  dataLength.value >= control.arraySchema.maxItems),
              onClick: add,
              ...rekaProps('AddButton'),
            },
            'Add',
          ),
        ]),
        dataLength.value === 0
          ? h('div', { class: styles.arrayList.noData }, 'No items')
          : (control.data ?? []).map((_item: unknown, index: number) =>
              h(
                'div',
                {
                  key: `${control.path}-${index}`,
                  class: styles.arrayList.item,
                  ...rekaProps('ArrayItem'),
                },
                [
                  h('div', { class: styles.arrayList.itemHeader }, [
                    h('strong', `${control.label ?? 'Item'} ${index + 1}`),
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'jsonforms-reka-button jsonforms-reka-button-danger',
                        disabled:
                          !isControlEditable(control) ||
                          (appliedOptions.value.restrict &&
                            control.arraySchema?.minItems !== undefined &&
                            dataLength.value <= control.arraySchema.minItems),
                        onClick: () => remove(index),
                        ...rekaProps('RemoveButton'),
                      },
                      'Remove',
                    ),
                  ]),
                  validColumnProps.value.map((propName) =>
                    h(
                      'div',
                      {
                        key: `${control.path}-${index}-${propName}`,
                        class: styles.arrayList.itemContent,
                      },
                      [
                        propName
                          ? h(
                              'div',
                              { class: styles.arrayList.itemLabel },
                              control.schema.properties?.[propName]?.title ??
                                startCase(propName),
                            )
                          : null,
                        dispatch(
                          input.control,
                          control.schema,
                          arrayItemUiSchema(control.schema, propName),
                          composePaths(control.path, `${index}`),
                          `${control.path}-${index}-${propName}-dispatch`,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
      ]);
    };
  },
});

const renderInfo = (
  input: { control: ComputedRef<any> },
  info: CombinatorSubSchemaRenderInfo,
) =>
  h(DispatchRenderer, {
    schema: info.schema,
    uischema: info.uischema,
    path: input.control.value.path,
    enabled: input.control.value.enabled,
    readonly: input.control.value.readonly,
    renderers: input.control.value.renderers,
    cells: input.control.value.cells,
  });

const createCombinatorRenderer = (
  name: string,
  keyword: 'allOf' | 'anyOf' | 'oneOf',
  useCombinator: typeof useJsonFormsOneOfControl,
) =>
  defineComponent({
    name,
    props: rendererProps<ControlElement>(),
    setup(props: RendererProps<ControlElement>) {
      const input = useCombinator(props);
      const active = ref('0');
      const infos = computed(() =>
        createCombinatorRenderInfos(
          input.control.value.schema[keyword]!,
          input.control.value.rootSchema,
          keyword,
          input.control.value.uischema,
          input.control.value.path,
          input.control.value.uischemas,
        ).filter((info) => info.uischema),
      );
      return () =>
        input.control.value.visible
          ? h(
              TabsRoot,
              {
                class: 'jsonforms-reka-categorization',
                modelValue: active.value,
                'onUpdate:modelValue': (value: string | number) => {
                  active.value = String(value);
                },
              },
              () => [
                h(
                  TabsList,
                  { class: 'jsonforms-reka-tabs-list' },
                  () =>
                    infos.value.map((info, index) =>
                      h(
                        TabsTrigger,
                        {
                          key: `tab-${index}`,
                          value: `${index}`,
                          class: 'jsonforms-reka-tab-trigger',
                        },
                        () => info.label,
                      ),
                    ),
                ),
                infos.value.map((info, index) =>
                  h(
                    TabsContent,
                    { key: `content-${index}`, value: `${index}` },
                    () => renderInfo(input, info),
                  ),
                ),
              ],
            )
          : null;
    },
  });

export const AllOfRenderer = createCombinatorRenderer(
  'reka-all-of-renderer',
  'allOf',
  useJsonFormsAllOfControl as typeof useJsonFormsOneOfControl,
);
export const AnyOfRenderer = createCombinatorRenderer(
  'reka-any-of-renderer',
  'anyOf',
  useJsonFormsAnyOfControl as typeof useJsonFormsOneOfControl,
);
export const OneOfRenderer = createCombinatorRenderer(
  'reka-one-of-renderer',
  'oneOf',
  useJsonFormsOneOfControl,
);

export const allOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AllOfRenderer,
  tester: rankWith(3, isAllOfControl),
};
export const anyOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AnyOfRenderer,
  tester: rankWith(3, isAnyOfControl),
};
export const arrayControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ArrayControlRenderer,
  tester: rankWith(3, or(isObjectArrayControl, isPrimitiveArrayControl)),
};
export const objectRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ObjectRenderer,
  tester: rankWith(1, isObjectControl),
};
export const oneOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: rankWith(3, and(isOneOfControl, optionIs('format', 'tabs'))),
};
export const oneOfDefaultRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: rankWith(2, isOneOfControl),
};

export const complexRenderers = [
  allOfRendererEntry,
  anyOfRendererEntry,
  oneOfRendererEntry,
  oneOfDefaultRendererEntry,
  arrayControlRendererEntry,
  objectRendererEntry,
];
