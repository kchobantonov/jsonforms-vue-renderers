import {
  getAjv,
  getCells,
  getConfig,
  getData,
  getI18nKeyPrefixBySchema,
  getRenderers,
  getTranslator,
  hasShowRule,
  isInherentlyEnabled,
  isVisible,
  type BaseUISchemaElement,
  type Internationalizable,
  type JsonFormsState,
  type Layout,
  type OwnPropsOfRenderer,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';
import { useControl, type RendererProps } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import type { InjectionKey, Ref } from 'vue';

export interface ButtonElement extends BaseUISchemaElement, Internationalizable {
  type: 'Button';
  label?: string;
  icon?: string;
  color?: string;
  params?: Record<string, unknown>;
  action?: string;
  script?: string;
}

export interface TemplateLayout extends Layout {
  type: 'TemplateLayout';
  template: string;
  lang?: string;
}

export interface TemplateElement extends BaseUISchemaElement {
  type: 'Template';
  name: string;
  elements?: UISchemaElement[];
}

export interface SlotElement extends BaseUISchemaElement {
  type: 'Slot';
  name?: string;
  elements?: UISchemaElement[];
}

export interface FormContext {
  [key: string]: unknown;
  data?: unknown;
  locale?: string;
  translate?: Translator;
  errors?: ErrorObject[];
  fireActionEvent?: (
    action: string,
    params: Record<string, unknown> | undefined,
    element: Element,
  ) => Promise<void>;
}

export interface ActionEvent {
  action: string;
  callback?: (event: ActionEvent) => void | Promise<void>;
  context: FormContext;
  params: Record<string, unknown>;
  $el: Element;
}

export const AsyncFunction = Object.getPrototypeOf(async function (
  _event: ActionEvent,
) {}).constructor;

export const FormContextKey: InjectionKey<Ref<FormContext>> = Symbol.for(
  'jsonforms-vue-renderers:extended:form-context',
);

export const TemplateSlotsKey: InjectionKey<Ref<Record<string, UISchemaElement>>> =
  Symbol.for('jsonforms-vue-renderers:extended:template-slots');

interface OwnPropsOfButton extends OwnPropsOfRenderer {
  uischema: ButtonElement;
}

const mapStateToButtonProps = (
  state: JsonFormsState,
  ownProps: OwnPropsOfButton,
) => {
  const data = getData(state);
  const config = getConfig(state);
  const { uischema } = ownProps;
  const visible =
    ownProps.visible === undefined || hasShowRule(uischema)
      ? isVisible(uischema, data, ownProps.path ?? '', getAjv(state), config)
      : ownProps.visible;
  const translator = getTranslator()(state);
  const prefix = getI18nKeyPrefixBySchema(undefined, uischema);
  const key = prefix ? `${prefix}.label` : (uischema.label ?? '');

  return {
    label: translator(key, uischema.label, { uischema }),
    icon: uischema.icon,
    action: uischema.action,
    script: uischema.script,
    params: uischema.params,
    color: uischema.color,
    visible,
    enabled: isInherentlyEnabled(
      state,
      ownProps,
      uischema,
      undefined,
      data,
      config,
    ),
    config,
    renderers: ownProps.renderers || getRenderers(state),
    cells: ownProps.cells || getCells(state),
  };
};

export const useJsonFormsButton = (props: RendererProps<ButtonElement>) => {
  const { control, ...other } = useControl(props, mapStateToButtonProps);
  return { button: control, ...other };
};
