import type {
  ActionEvent,
  JsonFormsProps,
  JsonFormsValidityEvent,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import {
  computed,
  defineComponent,
  h,
  type Component,
  type PropType,
  type Ref,
  type VNode,
} from 'vue';
import { useDemoFormElementInputs } from './formElementInputs';

export type DemoMode = 'system' | 'light' | 'dark';

export interface DemoFormPeer {
  data: JsonFormsProps['data'];
  change: (event: JsonFormsChangeEvent) => void;
}

interface DemoFormHostOptions {
  form: Readonly<Ref<JsonFormsProps>>;
  directForm: Component;
  wrapForm?: (form: VNode) => VNode;
  webComponent: {
    tag: string;
    enabled: Readonly<Ref<boolean>>;
    header: Component;
    customStyle: string;
  };
  dark: Readonly<Ref<boolean>>;
  mode: Readonly<Ref<DemoMode>>;
  rtl: Readonly<Ref<boolean>>;
  onChange: (event: JsonFormsChangeEvent) => void;
  onValidityChange: (event: JsonFormsValidityEvent) => void;
  onElementAction: (event: ActionEvent) => void | Promise<void>;
}

function unwrapDetail<T>(event: CustomEvent<T | [T]>): T {
  return Array.isArray(event.detail) ? event.detail[0] : event.detail;
}

export function createDemoFormHost(options: DemoFormHostOptions) {
  const { form, webComponent } = options;
  return defineComponent({
    name: 'DemoFormHost',
    props: {
      peer: { type: Object as PropType<DemoFormPeer> },
      customStyle: { type: String, default: '' },
    },
    setup(props) {
      const i18n = computed(() => form.value.i18n);
      const data = computed(() => (props.peer ? props.peer.data : form.value.data));
      const elementInputs = useDemoFormElementInputs(() => data.value);
      const onChange = (event: JsonFormsChangeEvent) =>
        (props.peer?.change ?? options.onChange)(event);
      const onValidityChange = (event: JsonFormsValidityEvent) => {
        if (!props.peer) options.onValidityChange(event);
      };

      function renderElement() {
        const { schema, uischema, uischemas, config, readonly, validationMode, additionalErrors } =
          form.value;
        return h(
          webComponent.tag,
          {
            ...elementInputs(schema),
            uischema,
            uischemas,
            config,
            readonly,
            validationMode,
            locale: i18n.value?.locale,
            translations: i18n.value?.translations,
            additionalErrors,
            customStyle: webComponent.customStyle + props.customStyle,
            dark: options.dark.value,
            mode: options.mode.value,
            rtl: options.rtl.value,
            onChange: (event: CustomEvent<JsonFormsChangeEvent | [JsonFormsChangeEvent]>) => {
              if (!(event instanceof CustomEvent)) return;
              const change = unwrapDetail(event);
              if (change) onChange(change);
            },
            onValidityChange: (
              event: CustomEvent<JsonFormsValidityEvent | [JsonFormsValidityEvent]>,
            ) => onValidityChange(unwrapDetail(event)),
            onHandleAction: (event: CustomEvent<ActionEvent | [ActionEvent]>) =>
              options.onElementAction(unwrapDetail(event)),
          },
          [
            h('div', { slot: 'form-header', class: 'webcomponent-form-header' }, [
              h(webComponent.header),
            ]),
          ],
        );
      }

      return () => {
        const content = webComponent.enabled.value
          ? renderElement()
          : h(options.directForm, {
              state: props.peer ? { ...form.value, data: data.value } : form.value,
              onChange,
              onValidityChange,
            });
        return options.wrapForm?.(content) ?? content;
      };
    },
  });
}
