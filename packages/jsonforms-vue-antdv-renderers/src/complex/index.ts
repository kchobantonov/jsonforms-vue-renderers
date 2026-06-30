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
  type Layout,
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
import { Button, Card, Empty, Space, Tabs } from 'ant-design-vue';
import cloneDeep from 'lodash/cloneDeep';
import isEmpty from 'lodash/isEmpty';
import startCase from 'lodash/startCase';
import {
  computed,
  defineComponent,
  h,
  provide,
  ref,
  type ComputedRef,
} from 'vue';

import {
  IsDynamicPropertyContext,
  isControlEditable,
  useAntdvControl,
  useAntdvProps,
  useControlAppliedOptions,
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
  name: 'antdv-object-renderer',
  props: rendererProps<ControlElement>(),
  setup(props: RendererProps<ControlElement>) {
    const input = useAntdvControl(useJsonFormsControlWithDetail(props));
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
  name: 'antdv-array-control-renderer',
  props: rendererProps<ControlElement>(),
  setup(props: RendererProps<ControlElement>) {
    const input = useJsonFormsArrayControl(props);
    const appliedOptions = useControlAppliedOptions(input);
    const styles = useStyles(input.control.value.uischema);
    const antdvProps = useAntdvProps(appliedOptions);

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
      if (!control.visible) {
        return null;
      }
      return h('div', { class: styles.arrayList.root }, [
        h(
          Space,
          {
            class: styles.arrayList.toolbar,
            style: { width: '100%', justifyContent: 'space-between' },
          },
          () => [
            h('strong', { class: styles.arrayList.title }, control.label),
            h(
              Button,
              {
                type: 'primary',
                class: styles.arrayList.addButton,
                disabled:
                  !isControlEditable(control) ||
                  (appliedOptions.value.restrict &&
                    control.arraySchema?.maxItems !== undefined &&
                    dataLength.value >= control.arraySchema.maxItems),
                onClick: add,
                ...antdvProps('AddButton'),
              },
              () => 'Add',
            ),
          ],
        ),
        dataLength.value === 0
          ? h(Empty, { class: styles.arrayList.noData, image: Empty.PRESENTED_IMAGE_SIMPLE })
          : (control.data ?? []).map((_item: unknown, index: number) =>
              h(
                Card,
                {
                  key: `${control.path}-${index}`,
                  size: 'small',
                  class: styles.arrayList.item,
                  title: `${control.label ?? 'Item'} ${index + 1}`,
                  ...antdvProps('Card'),
                },
                {
                  extra: () =>
                    h(
                      Button,
                      {
                        danger: true,
                        size: 'small',
                        disabled:
                          !isControlEditable(control) ||
                          (appliedOptions.value.restrict &&
                            control.arraySchema?.minItems !== undefined &&
                            dataLength.value <= control.arraySchema.minItems),
                        onClick: () => remove(index),
                        ...antdvProps('RemoveButton'),
                      },
                      () => 'Remove',
                    ),
                  default: () =>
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
                },
              ),
            ),
      ]);
    };
  },
});

const CombinatorRenderer = (
  name: string,
  keyword: 'allOf' | 'anyOf' | 'oneOf',
  useHook: typeof useJsonFormsAllOfControl,
) =>
  defineComponent({
    name,
    props: rendererProps<ControlElement>(),
    setup(props: RendererProps<ControlElement>) {
      const base = useHook(props);
      const input = useAntdvControl(base);
      const selected = ref(`${input.control.value.indexOfFittingSchema ?? 0}`);
      const infos = computed<CombinatorSubSchemaRenderInfo[]>(() =>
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
          ? h(Tabs, {
              activeKey: selected.value,
              'onUpdate:activeKey': (value: string) => {
                selected.value = value;
              },
              items: infos.value.map((info, index) => ({
                key: `${index}`,
                label: info.label,
                children:
                  selected.value === `${index}`
                    ? dispatch(
                        input.control,
                        info.schema,
                        info.uischema,
                        input.control.value.path,
                        `${input.control.value.path}-${keyword}-${index}`,
                      )
                    : null,
              })),
              ...input.antdvProps('Tabs'),
            })
          : null;
    },
  });

export const AllOfRenderer = CombinatorRenderer(
  'antdv-all-of-renderer',
  'allOf',
  useJsonFormsAllOfControl,
);
export const AnyOfRenderer = CombinatorRenderer(
  'antdv-any-of-renderer',
  'anyOf',
  useJsonFormsAnyOfControl as any,
);
export const OneOfRenderer = CombinatorRenderer(
  'antdv-one-of-renderer',
  'oneOf',
  useJsonFormsOneOfControl as any,
);
export const OneOfTabRenderer = OneOfRenderer;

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
  tester: rankWith(2, isObjectControl),
};
export const oneOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfRenderer,
  tester: rankWith(3, isOneOfControl),
};
export const oneOfTabRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: OneOfTabRenderer,
  tester: rankWith(4, and(isOneOfControl, optionIs('variant', 'tab'))),
};

export const complexRenderers = [
  allOfRendererEntry,
  anyOfRendererEntry,
  arrayControlRendererEntry,
  objectRendererEntry,
  oneOfRendererEntry,
  oneOfTabRendererEntry,
];
