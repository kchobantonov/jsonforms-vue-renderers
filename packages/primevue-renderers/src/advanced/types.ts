import type {
  BaseUISchemaElement,
  Internationalizable,
  Layout,
  Translator,
  UISchemaElement,
} from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import type { InjectionKey, Ref } from 'vue';

export interface ButtonElement extends BaseUISchemaElement, Internationalizable {
  type: 'Button';
  label?: string;
  icon?: string;
  color?: 'primary' | 'secondary' | 'alternative' | 'success' | 'warning' | 'error';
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
  'jsonforms-vue-renderers:primevue:form-context',
);

export const TemplateSlotsKey: InjectionKey<Ref<Record<string, UISchemaElement>>> =
  Symbol.for('jsonforms-vue-renderers:primevue:template-slots');
