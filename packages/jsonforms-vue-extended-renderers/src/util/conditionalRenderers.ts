import {
  Paths,
  Resolve,
  composePaths,
  type ControlElement,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { rendererProps, useJsonForms } from '@jsonforms/vue';
import { computed, defineComponent, h, markRaw } from 'vue';
import {
  conditionalSchemaFor,
  isConditionalLayout,
  isWholeValueControl,
  projectConditionalLayout,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useConditionalFields, useCurrentConditionalBoundary } from './useConditionalFields';
import { useRuleResolver } from './ruleValidation';

const wrappers = new WeakMap<
  JsonFormsRendererRegistryEntry['renderer'],
  JsonFormsRendererRegistryEntry['renderer']
>();
const wrapped = new WeakSet<JsonFormsRendererRegistryEntry['renderer']>();

function conditionalRenderer(renderer: JsonFormsRendererRegistryEntry['renderer']) {
  const existing = wrappers.get(renderer);
  if (existing) return existing;
  if (wrapped.has(renderer)) return renderer;

  const layoutRenderer = defineComponent({
    name: 'ConditionalLayout',
    inheritAttrs: false,
    props: rendererProps(),
    setup(props, { attrs }) {
      const state = useJsonForms();
      const input = computed(() => ({
        schema: props.schema,
        path: props.path,
        uischema: props.uischema,
        config: state.config,
      }));
      const { boundary } = useConditionalFields(() => input.value);
      const presentation = computed(() =>
        projectConditionalLayout(props.uischema, boundary.value.projection),
      );
      return () =>
        h(renderer, {
          ...attrs,
          ...props,
          uischema: presentation.value,
          schema: boundary.value.projection?.schema ?? props.schema,
        });
    },
  });

  const objectRenderer = defineComponent({
    name: 'ConditionalObjectBoundary',
    inheritAttrs: false,
    props: rendererProps<ControlElement>(),
    setup(props, { attrs }) {
      const state = useJsonForms();
      const input = computed(() => {
        const scope = props.uischema.scope;
        const root = state.core?.schema ?? props.schema;
        return {
          schema:
            scope === '#'
              ? props.schema
              : (Resolve.schema(props.schema, scope, root) ?? props.schema),
          path: composePaths(props.path, Paths.fromScoped(props.uischema)),
          uischema: props.uischema,
          config: state.config,
        };
      });
      useConditionalFields(() => input.value, 'control');
      return () => h(renderer, { ...attrs, ...props });
    },
  });

  const component = markRaw(
    defineComponent({
      name: 'RendererWithConditionalBoundary',
      inheritAttrs: false,
      props: rendererProps(),
      setup(props, { attrs }) {
        const parent = useCurrentConditionalBoundary(() => props.path);
        const resolveRules = useRuleResolver();
        const resolvedUISchema = computed(() => resolveRules(props.uischema));
        return () => {
          const { uischema } = props;
          const control = uischema.type === 'Control' ? (uischema as ControlElement) : undefined;
          const target = isConditionalLayout(uischema)
            ? layoutRenderer
            : control && typeof control.options?.conditionalFields === 'boolean'
              ? objectRenderer
              : renderer;
          const schema = isWholeValueControl(uischema)
            ? (parent.value?.original ?? conditionalSchemaFor(uischema, props.schema))
            : props.schema;
          return h(target, { ...attrs, ...props, schema, uischema: resolvedUISchema.value });
        };
      },
    }),
  );
  wrappers.set(renderer, component);
  wrapped.add(component);
  return component;
}

/** Preserve native/custom tester selection and decorate its selected layout. */
export function withConditionalFields(renderers: JsonFormsRendererRegistryEntry[]) {
  return renderers.map((entry): JsonFormsRendererRegistryEntry => {
    const { renderer, tester } = entry;
    if (wrapped.has(renderer)) return entry;
    return {
      ...entry,
      tester: (uischema, schema, context) =>
        tester(uischema, conditionalSchemaFor(uischema, schema), context),
      renderer: conditionalRenderer(renderer),
    };
  });
}
