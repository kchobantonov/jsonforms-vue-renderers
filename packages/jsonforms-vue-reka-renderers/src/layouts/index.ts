import {
  and,
  categorizationHasCategory,
  isCategorization,
  isLayout,
  optionIs,
  rankWith,
  uiTypeIs,
  type Categorization,
  type JsonFormsRendererRegistryEntry,
  type Layout,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import {
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from 'reka-ui';
import { computed, defineComponent, h, ref } from 'vue';
import { useRekaLayout } from '../util';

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
  name: 'reka-vertical-layout-renderer',
  props: rendererProps<Layout>(),
  setup(props: RendererProps<Layout>) {
    const input = useRekaLayout(useJsonFormsLayout(props));
    const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
    return () =>
      input.layout.value.visible && elements.value.length > 0
        ? h(
            'div',
            {
              class: input.styles.verticalLayout.root,
              ...input.rekaProps('VerticalLayout'),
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
  name: 'reka-horizontal-layout-renderer',
  props: rendererProps<Layout>(),
  setup(props: RendererProps<Layout>) {
    const input = useRekaLayout(useJsonFormsLayout(props));
    const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
    return () =>
      input.layout.value.visible && elements.value.length > 0
        ? h(
            'div',
            {
              class: input.styles.horizontalLayout.root,
              ...input.rekaProps('HorizontalLayout'),
            },
            elements.value.map((element, index) =>
              h(
                'div',
                {
                  key: `${input.layout.value.path}-${index}`,
                  class: input.styles.horizontalLayout.item,
                },
                dispatch(input.layout, element, index),
              ),
            ),
          )
        : null;
  },
});

export const GroupRenderer = defineComponent({
  name: 'reka-group-renderer',
  props: rendererProps<Layout>(),
  setup(props: RendererProps<Layout>) {
    const input = useRekaLayout(useJsonFormsLayout(props));
    const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
    return () => {
      if (!input.layout.value.visible) return null;
      const bare = input.appliedOptions.value.bare === true;
      return h(
        'fieldset',
        {
          class: [
            input.styles.group.root,
            bare ? input.styles.group.bare : undefined,
            input.appliedOptions.value.alignLeft ? input.styles.group.alignLeft : undefined,
          ],
          ...input.rekaProps('Group'),
        },
        [
          input.layout.value.label
            ? h('legend', { class: input.styles.group.label }, input.layout.value.label)
            : null,
          elements.value.map((element, index) =>
            h(
              'div',
              {
                key: `${input.layout.value.path}-${index}`,
                class: input.styles.group.item,
              },
              dispatch(input.layout, element, index),
            ),
          ),
        ],
      );
    };
  },
});

export const CategorizationRenderer = defineComponent({
  name: 'reka-categorization-renderer',
  props: rendererProps<Categorization>(),
  setup(props: RendererProps<Categorization>) {
    const input = useRekaLayout(useJsonFormsLayout(props));
    const categories = computed(
      () => (input.layout.value.uischema as Categorization).elements ?? [],
    );
    const active = ref('0');
    return () =>
      input.layout.value.visible
        ? h(
            TabsRoot,
            {
              class: input.styles.categorization.root,
              modelValue: active.value,
              'onUpdate:modelValue': (value: string) => {
                active.value = value;
              },
              ...input.rekaProps('TabsRoot'),
            },
            () => [
              h(
                TabsList,
                {
                  class: 'jsonforms-reka-tabs-list',
                  ...input.rekaProps('TabsList'),
                },
                () =>
                  categories.value.map((element, index) =>
                    h(
                      TabsTrigger,
                      {
                        key: `tab-${index}`,
                        value: `${index}`,
                        class: 'jsonforms-reka-tab-trigger',
                        ...input.rekaProps(`TabsTrigger[${index}]`),
                      },
                      () => element.label,
                    ),
                  ),
              ),
              categories.value.map((element, index) =>
                h(
                  TabsContent,
                  {
                    key: `content-${index}`,
                    value: `${index}`,
                    ...input.rekaProps(`TabsContent[${index}]`),
                  },
                  () => dispatch(input.layout, element, index),
                ),
              ),
            ],
          )
        : null;
  },
});

export const CategorizationStepperRenderer = defineComponent({
  name: 'reka-categorization-stepper-renderer',
  props: rendererProps<Categorization>(),
  setup(props: RendererProps<Categorization>) {
    const input = useRekaLayout(useJsonFormsLayout(props));
    const current = ref(0);
    const categories = computed(
      () => (input.layout.value.uischema as Categorization).elements ?? [],
    );
    return () =>
      input.layout.value.visible
        ? h('div', { class: input.styles.categorization.root }, [
            h(
              'div',
              { class: 'jsonforms-reka-stepper-list' },
              categories.value.map((element, index) =>
                h(
                  'button',
                  {
                    key: `step-${index}`,
                    type: 'button',
                    class: 'jsonforms-reka-step-trigger',
                    'aria-current': current.value === index ? 'step' : undefined,
                    onClick: () => {
                      current.value = index;
                    },
                  },
                  element.label,
                ),
              ),
            ),
            categories.value[current.value]
              ? dispatch(input.layout, categories.value[current.value], current.value)
              : null,
            h('div', { class: 'jsonforms-reka-categorization-actions' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'jsonforms-reka-button',
                  disabled: current.value === 0,
                  onClick: () => {
                    current.value = Math.max(0, current.value - 1);
                  },
                },
                'Previous',
              ),
              h(
                'button',
                {
                  type: 'button',
                  class: 'jsonforms-reka-button jsonforms-reka-button-primary',
                  disabled: current.value >= categories.value.length - 1,
                  onClick: () => {
                    current.value = Math.min(categories.value.length - 1, current.value + 1);
                  },
                },
                'Next',
              ),
            ]),
          ])
        : null;
  },
});

export const verticalLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: VerticalLayoutRenderer,
  tester: rankWith(1, uiTypeIs('VerticalLayout')),
};
export const horizontalLayoutRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: HorizontalLayoutRenderer,
  tester: rankWith(1, uiTypeIs('HorizontalLayout')),
};
export const groupRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: GroupRenderer,
  tester: rankWith(1, uiTypeIs('Group')),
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

export const layoutRenderers = [
  categorizationStepperRendererEntry,
  categorizationRendererEntry,
  groupRendererEntry,
  horizontalLayoutRendererEntry,
  verticalLayoutRendererEntry,
  {
    renderer: VerticalLayoutRenderer,
    tester: rankWith(0, isLayout),
  },
];
