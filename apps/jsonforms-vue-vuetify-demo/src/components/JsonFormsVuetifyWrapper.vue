<script lang="ts">
import {
  encodeDemoElementData,
  watchDemoElementData,
} from '@chobantonov/jsonforms-vue-demo-common';
import type { JsonFormsValidityEvent } from '@chobantonov/jsonforms-vue-extended-renderers';
import type {
  JsonFormsUISchemaRegistryEntry,
  JsonSchema,
  UISchemaElement,
  ValidationMode,
} from '@jsonforms/core';
import type { JsonFormsChangeEvent, MaybeReadonly } from '@jsonforms/vue';
import { useScriptTag } from '@vueuse/core';
import type { ErrorObject } from 'ajv';
import isPlainObject from 'lodash/isPlainObject';
import {
  defineComponent,
  h,
  isRef,
  onBeforeUnmount,
  ref,
  toRaw,
  unref,
  useAttrs,
  watch,
  type PropType,
  type VNode,
} from 'vue';
import type { VuetifyOptions } from 'vuetify';
import { VProgressLinear } from 'vuetify/components';

export default defineComponent({
  name: 'JsonFormsVuetifyWrapper',
  components: { VProgressLinear },
  emits: ['change', 'handle-action', 'validity-change'],
  props: {
    data: { type: [String, Number, Boolean, Array, Object] as PropType<any> },
    schema: { type: [Object, Boolean] as PropType<JsonSchema> },
    uischema: { type: Object as PropType<UISchemaElement> },
    schemaUrl: { type: String },
    config: {
      type: Object as PropType<Record<string, unknown>>,
      validator: validateObj,
    },
    uischemas: {
      type: Array as PropType<MaybeReadonly<JsonFormsUISchemaRegistryEntry[]>>,
    },
    translations: {
      type: Object as PropType<Record<string, unknown>>,
      validator: validateObj,
    },
    additionalErrors: { type: Array as PropType<ErrorObject[]> },
    uidata: {
      type: Object as PropType<Record<string, unknown>>,
      validator: validateObj,
    },
    readonly: { type: Boolean, default: false },
    validationMode: {
      type: String as PropType<ValidationMode>,
      default: 'ValidateAndShow',
      validator: (v: string) => ['ValidateAndShow', 'ValidateAndHide', 'NoValidation'].includes(v),
    },
    locale: { type: String, default: 'en' },
    dark: { type: Boolean, default: undefined },
    rtl: { type: Boolean, default: false },
    vuetifyOptions: {
      type: Object as PropType<Partial<VuetifyOptions>>,
      validator: validateObj,
    },
    customStyle: { type: String },
  },
  setup(props, { slots, emit }) {
    const attrs = useAttrs();
    const loading = ref(true);
    const elRef = ref<HTMLElement | null>(null);

    const normalize = (val: any) => {
      if (isRef(val)) return unref(val);
      if (typeof val === 'object' && val !== null) return toRaw(val);
      return val;
    };

    const assignProp = (el: HTMLElement, key: string, value: any) => {
      const raw = key === 'data' ? encodeDemoElementData(normalize(value)) : normalize(value);
      if ((el as any)[key] !== raw) {
        (el as any)[key] = raw;
      }
    };

    const assignAll = (el: HTMLElement, obj: Record<string, any>) => {
      Object.entries(obj).forEach(([k, v]) => assignProp(el, k, v));
    };

    const handleChange = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail = event.detail as JsonFormsChangeEvent | [JsonFormsChangeEvent] | undefined;
      const change = Array.isArray(detail) ? detail[0] : detail;
      if (change) emit('change', change);
    };
    const handleAction = (e: Event) => {
      const details = (e as CustomEvent).detail as any[];
      emit('handle-action', details[0]);
    };
    const handleValidityChange = (event: Event) => {
      const { detail } = event as CustomEvent<JsonFormsValidityEvent | [JsonFormsValidityEvent]>;
      emit('validity-change', Array.isArray(detail) ? detail[0] : detail);
    };

    const initializeElement = ({ el }: VNode) => {
      const element = el as HTMLElement;
      assignAll(element, { ...attrs, ...props });
      element.addEventListener('change', handleChange);
      element.addEventListener('handle-action', handleAction);
      element.addEventListener('validity-change', handleValidityChange);
    };

    // Load the web component
    useScriptTag(
      './js/jsonforms-vue-vuetify.js',
      () => {
        loading.value = false;
      },
      { type: 'module' },
    );

    function snapshot(value: unknown) {
      const raw = normalize(value);
      if (raw == null || typeof raw !== 'object') return raw;
      return Array.isArray(raw) ? [...raw] : { ...raw };
    }

    function updateProp(key: string, value: unknown) {
      if (elRef.value) assignProp(elRef.value, key, snapshot(value));
    }

    watchDemoElementData(
      () => props.data,
      (value) => updateProp('data', value),
    );
    for (const key of Object.keys(props) as Array<keyof typeof props>) {
      if (key === 'data') continue;
      watch(
        () => props[key],
        (value) => updateProp(key, value),
        { deep: true },
      );
    }

    // Watch attrs as a group (attrs is shallow, no individual keys)
    watch(
      () => ({ ...attrs }),
      (newAttrs) => {
        if (elRef.value) assignAll(elRef.value, newAttrs);
      },
      { deep: true },
    );

    onBeforeUnmount(() => {
      if (!elRef.value) return;
      elRef.value.removeEventListener('change', handleChange);
      elRef.value.removeEventListener('handle-action', handleAction);
      elRef.value.removeEventListener('validity-change', handleValidityChange);
    });

    return () => {
      if (loading.value) {
        return h(VProgressLinear, {
          indeterminate: true,
          rounded: true,
          height: 6,
        });
      }

      return h(
        'jsonforms-vue-vuetify',
        {
          ref: elRef,
          onVnodeBeforeMount: initializeElement,
        },
        Object.keys(slots).length ? Object.fromEntries(Object.entries(slots)) : undefined,
      );
    };
  },
});

function validateObj(value: any) {
  try {
    const obj = typeof value === 'string' ? JSON.parse(value) : value;
    return obj == null || isPlainObject(obj);
  } catch {
    return false;
  }
}
</script>
