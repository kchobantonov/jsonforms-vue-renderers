<template>
  <div v-if="component" ref="root" style="display: contents">
    <component :is="component" :="$attrs">
      <template v-for="{ address, name, element, inactive } in childSlots" v-slot:[address]>
        <template v-if="inactive">{{ '' }}</template>
        <div v-else data-jsonforms-template-slot style="display: contents">
          <slot v-if="hasOuterSlot(name)" :name="name" />
          <dispatch-renderer
            v-else
            :key="`${layout.path}:${address}`"
            :schema="layoutSchemaFor?.(element) ?? layout.schema"
            :uischema="element"
            :path="layout.path"
            :enabled="layout.enabled"
            :readonly="layout.readonly"
            :renderers="layout.renderers"
            :cells="layout.cells"
          />
        </div>
      </template>
    </component>
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import type {
  Component,
  ComponentPublicInstance,
  ComputedOptions,
  Directive,
  MethodOptions,
  RenderFunction,
} from 'vue';
import * as Vue from 'vue';
import { useJsonForms, type RendererProps } from '@jsonforms/vue';
import type { NamedUISchemaElement } from '../core/types';
import { useTemplateUrlPolicy } from '../util/templateUrls';

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    // fallow-ignore-next-line unused-component-prop
    parent?: ComponentPublicInstance;
    template?: string;
    layout: RendererProps;
    layoutSchemaFor?: (element: UISchemaElement) => JsonSchema;
    inactiveNames?: ReadonlySet<string>;
    componentDirectives?: Record<string, Directive>;
    componentComputed?: ComputedOptions;
    componentMethods?: MethodOptions;
    componentFilters?: MethodOptions;
    componentComponents?: Record<string, Component>;
    elements?: NamedUISchemaElement[];
  }>(),
  { template: '<div></div>' },
);
const emit = defineEmits<{
  failure: [kind: 'load' | 'render', message: string];
  ready: [];
}>();

const component = Vue.shallowRef<Component>();
let compiledComponent: Component | undefined;
const root = Vue.ref<HTMLElement>();
const form = useJsonForms(true);
const discardBlockedUrls = useTemplateUrlPolicy(
  root,
  () => props.layout.config?.jsonformsExtended?.security?.urlPolicy,
);
Vue.watch(
  () => form?.core?.data,
  () => {
    discardBlockedUrls();
    if (component.value || !compiledComponent) return;
    // Retry the same compiled template when its form inputs change.
    component.value = compiledComponent;
    emit('ready');
  },
  { deep: true },
);
const compile = Vue.shallowRef<typeof import('@vue/compiler-dom').compile>();
const outerSlots = Vue.useSlots();
const slotPrefix = 'jsonforms:';

const hasOuterSlot = (name: string) => Object.prototype.hasOwnProperty.call(outerSlots, name);
const childSlots = Vue.computed(() => {
  const slots = (props.elements ?? []).map((element) => ({
    name: element.name,
    address: element.name === 'default' ? 'default' : `${slotPrefix}${element.name}`,
    element,
    inactive: props.inactiveNames?.has(element.name),
  }));
  const onlyChild = slots.length === 1 ? slots[0] : undefined;
  if (onlyChild && onlyChild.name !== 'default') {
    slots.unshift({ ...onlyChild, name: 'default', address: 'default' });
  }
  return slots;
});

function literalSlots(slots: Vue.Slots): Vue.Slots {
  const own: Record<string, Vue.Slot | undefined> = Object.create(null);
  if (slots.default) own.default = slots.default;
  for (const [key, slot] of Object.entries(slots)) {
    if (key.startsWith(slotPrefix)) own[key.slice(slotPrefix.length)] = slot;
  }
  return own;
}

function withLiteralSlots(render: RenderFunction): RenderFunction {
  return new Proxy(render, {
    apply(target, instance, [context, ...args]) {
      // Vue's internal slot assignments use ordinary objects. Only the template sees literal keys.
      let slots: Vue.Slots | undefined;
      const bindings = new Proxy(context as { $slots: Vue.Slots }, {
        get(target, key, receiver) {
          if (key === '$slots') return (slots ??= literalSlots(target.$slots));
          return Reflect.get(target, key, receiver);
        },
      });
      return Reflect.apply(target, instance, [bindings, ...args]);
    },
  });
}

let mounted = true;
Vue.onBeforeUnmount(() => {
  mounted = false;
});

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

Vue.onMounted(async () => {
  try {
    const compiler = await import('@vue/compiler-dom');
    if (mounted) compile.value = compiler.compile;
  } catch (error) {
    if (mounted) emit('failure', 'load', message(error));
  }
});

Vue.watch([compile, () => props.template], ([compiler, source]) => {
  if (!compiler) return;
  try {
    const { code } = compiler(source, { mode: 'function' });
    const render = new Function('Vue', code)(Vue) as RenderFunction;
    compiledComponent = Vue.markRaw(
      Vue.defineComponent({
        render: withLiteralSlots(render),
        computed: props.componentComputed,
        methods: props.componentMethods,
        filters: props.componentFilters,
        directives: props.componentDirectives,
        components: props.componentComponents,
      }),
    );
    component.value = compiledComponent;
    emit('ready');
  } catch (error) {
    compiledComponent = undefined;
    component.value = undefined;
    emit('failure', 'render', message(error));
  }
});

Vue.onErrorCaptured((error) => {
  component.value = undefined;
  emit('failure', 'render', message(error));
  return false;
});
</script>
