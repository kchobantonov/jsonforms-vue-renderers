import antdResetStyles from 'ant-design-vue/dist/reset.css?inline';
import extendedRendererStyles from '@chobantonov/jsonforms-vue-antdv-extended-renderers/lib/jsonforms-vue-antdv-extended-renderers.css?inline';
import Antd from 'ant-design-vue';
import { defineCustomElement } from 'vue';
import JsonFormsAntdvElementComponent from './web-components/JsonFormsAntdv.ce.vue';

export const JSON_FORMS_ANTDV_TAG = 'jsonforms-vue-antdv';

const component = JsonFormsAntdvElementComponent as typeof JsonFormsAntdvElementComponent & {
  styles?: string[];
};

component.styles = [
  ...(component.styles ?? []),
  antdResetStyles,
  extendedRendererStyles,
];

export const JsonFormsAntdvElement = defineCustomElement(component, {
  configureApp(app) {
    app.use(Antd);
  },
});

export const registerJsonFormsAntdv = (
  tagName = JSON_FORMS_ANTDV_TAG,
): CustomElementConstructor => {
  const existing = customElements.get(tagName);
  if (existing) return existing;
  customElements.define(tagName, JsonFormsAntdvElement);
  return JsonFormsAntdvElement;
};
