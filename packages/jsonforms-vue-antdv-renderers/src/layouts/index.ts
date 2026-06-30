import {
  and,
  categorizationHasCategory,
  isCategorization,
  isLayout,
  optionIs,
  rankWith,
  uiTypeIs,
  type Categorization,
  type Layout,
  type JsonFormsRendererRegistryEntry,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { Button, Card, Col, Row, Steps, Tabs } from 'ant-design-vue';
import { computed, defineComponent, h, ref } from 'vue';

import { useAntdvLayout } from '../util';

const dispatch = (layout: any, element: UISchemaElement, index: number) =>
  h(DispatchRenderer, {
    key: `${layout.value.path}-${index}`,
    schema: layout.value.schema,
    uischema: element,
    path: layout.value.path,
    enabled: layout.value.enabled,
    readonly: layout.value.readonly,
    renderers: layout.value.renderers,
    cells: layout.value.cells,
  });

export const VerticalLayoutRenderer = defineComponent({
  name: 'antdv-vertical-layout-renderer',
  props: rendererProps<Layout>(),
  setup(props: RendererProps<Layout>) {
    const input = useAntdvLayout(useJsonFormsLayout(props));
    const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);

    return () =>
      input.layout.value.visible && elements.value.length > 0
        ? h(
            'div',
            {
              class: input.styles.verticalLayout.root,
              ...input.antdvProps('VerticalLayout'),
            },
            elements.value.map((element, index) =>
              h(
                'div',
                {
                  key: `${input.layout.value.path}-${index}`,
                  class: input.styles.verticalLayout.item,
                },
                dispatch(input.layout, element, index),
              ),
            ),
          )
        : null;
  },
});

export const HorizontalLayoutRenderer = defineComponent({
  name: 'antdv-horizontal-layout-renderer',
  props: rendererProps<Layout>(),
  setup(props: RendererProps<Layout>) {
    const input = useAntdvLayout(useJsonFormsLayout(props));
    const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);

    const colSpan = (index: number) => {
      const override =
        input.antdvProps(`Col[${index}]`)?.span ??
        (input.appliedOptions.value.cols as number[] | undefined)?.[index];
      return typeof override === 'number'
        ? Math.min(24, Math.max(1, Math.floor(override)))
        : Math.floor(24 / Math.max(1, elements.value.length));
    };

    return () =>
      input.layout.value.visible && elements.value.length > 0
        ? h(
            Row,
            {
              gutter: input.appliedOptions.value.gutter ?? [16, 0],
              class: input.styles.horizontalLayout.root,
              ...input.antdvProps('Row'),
            },
            () =>
              elements.value.map((element, index) =>
                h(
                  Col,
                  {
                    key: `${input.layout.value.path}-${index}`,
                    span: colSpan(index),
                    xs: input.appliedOptions.value.breakHorizontal ? 24 : undefined,
                    class: input.styles.horizontalLayout.item,
                    ...input.antdvProps(`Col[${index}]`),
                  },
                  () => dispatch(input.layout, element, index),
                ),
              ),
          )
        : null;
  },
});

export const GroupRenderer = defineComponent({
  name: 'antdv-group-renderer',
  props: rendererProps<Layout>(),
  setup(props: RendererProps<Layout>) {
    const input = useAntdvLayout(useJsonFormsLayout(props));
    const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);

    return () => {
      if (!input.layout.value.visible) {
        return null;
      }
      const bare = input.appliedOptions.value.bare === true;
      const content = elements.value.map((element, index) =>
        h(
          'div',
          {
            key: `${input.layout.value.path}-${index}`,
            class: input.styles.group.item,
          },
          dispatch(input.layout, element, index),
        ),
      );
      if (bare) {
        return h(
          'fieldset',
          {
            class: [
              input.styles.group.root,
              input.styles.group.bare,
              input.appliedOptions.value.alignLeft ? input.styles.group.alignLeft : undefined,
            ],
          },
          [
            input.layout.value.label
              ? h('legend', { class: input.styles.group.label }, input.layout.value.label)
              : null,
            content,
          ],
        );
      }
      return h(
        Card,
        {
          title: input.layout.value.label,
          class: [
            input.styles.group.root,
            input.appliedOptions.value.alignLeft ? input.styles.group.alignLeft : undefined,
          ],
          ...input.antdvProps('Card'),
        },
        () => content,
      );
    };
  },
});

export const CategorizationRenderer = defineComponent({
  name: 'antdv-categorization-renderer',
  props: rendererProps<Categorization>(),
  setup(props: RendererProps<Categorization>) {
    const input = useAntdvLayout(useJsonFormsLayout(props));
    const activeKey = ref('0');
    const categories = computed(
      () => (input.layout.value.uischema as Categorization).elements ?? [],
    );

    return () =>
      input.layout.value.visible
        ? h(Tabs, {
            class: input.styles.categorization.root,
            activeKey: activeKey.value,
            'onUpdate:activeKey': (key: string) => {
              activeKey.value = key;
            },
            items: categories.value.map((element, index) => ({
              key: `${index}`,
              label: element.label,
              children: dispatch(input.layout, element, index),
            })),
            ...input.antdvProps('Tabs'),
          })
        : null;
  },
});

export const CategorizationStepperRenderer = defineComponent({
  name: 'antdv-categorization-stepper-renderer',
  props: rendererProps<Categorization>(),
  setup(props: RendererProps<Categorization>) {
    const input = useAntdvLayout(useJsonFormsLayout(props));
    const current = ref(0);
    const categories = computed(
      () => (input.layout.value.uischema as Categorization).elements ?? [],
    );

    return () =>
      input.layout.value.visible
        ? h('div', { class: input.styles.categorization.root }, [
            h(Steps, {
              current: current.value,
              items: categories.value.map((element) => ({ title: element.label })),
              onChange: (index: number) => {
                current.value = index;
              },
              ...input.antdvProps('Steps'),
            }),
            h(
              'div',
              { class: 'jsonforms-antdv-categorization-step' },
              categories.value[current.value]
                ? [dispatch(input.layout, categories.value[current.value], current.value)]
                : [],
            ),
            h('div', { class: 'jsonforms-antdv-categorization-actions' }, [
              h(
                Button,
                {
                  disabled: current.value === 0,
                  onClick: () => {
                    current.value = Math.max(0, current.value - 1);
                  },
                },
                () => 'Previous',
              ),
              h(
                Button,
                {
                  type: 'primary',
                  disabled: current.value >= categories.value.length - 1,
                  onClick: () => {
                    current.value = Math.min(categories.value.length - 1, current.value + 1);
                  },
                },
                () => 'Next',
              ),
            ]),
          ])
        : null;
  },
});

export const layoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: VerticalLayoutRenderer,
  tester: rankWith(1, isLayout),
};
export const categorizationRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: CategorizationRenderer,
  tester: rankWith(2, and(isCategorization, categorizationHasCategory)),
};
export const categorizationStepperRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: CategorizationStepperRenderer,
  tester: rankWith(
    3,
    and(isCategorization, categorizationHasCategory, optionIs('variant', 'stepper')),
  ),
};
export const groupRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: GroupRenderer,
  tester: rankWith(2, and(isLayout, uiTypeIs('Group'))),
};
export const horizontalLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: HorizontalLayoutRenderer,
  tester: rankWith(2, uiTypeIs('HorizontalLayout')),
};
export const verticalLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: VerticalLayoutRenderer,
  tester: rankWith(2, uiTypeIs('VerticalLayout')),
};

export const layoutRenderers = [
  layoutRendererEntry,
  categorizationRendererEntry,
  categorizationStepperRendererEntry,
  groupRendererEntry,
  horizontalLayoutRendererEntry,
  verticalLayoutRendererEntry,
];
