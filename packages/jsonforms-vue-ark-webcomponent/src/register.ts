import rendererStyles from '@chobantonov/jsonforms-vue-ark-renderers/lib/jsonforms-vue-ark.css?inline';
import extendedRendererStyles from '@chobantonov/jsonforms-vue-ark-extended-renderers/lib/jsonforms-vue-ark-extended-renderers.css?inline';
import sharedExtendedRendererStyles from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import { defineCustomElement } from 'vue';
import JsonFormsArkElementComponent from './web-components/JsonFormsArk.ce.vue';

export const JSON_FORMS_ARK_TAG = 'jsonforms-vue-ark';

const component = JsonFormsArkElementComponent as typeof JsonFormsArkElementComponent & {
  styles?: string[];
};

component.styles = [
  ...(component.styles ?? []),
  rendererStyles,
  sharedExtendedRendererStyles,
  extendedRendererStyles,
];

export const JsonFormsArkElement = defineCustomElement(component);

export const registerJsonFormsArk = (tagName = JSON_FORMS_ARK_TAG): CustomElementConstructor => {
  const existing = customElements.get(tagName);
  if (existing) return existing;
  customElements.define(tagName, JsonFormsArkElement);
  return JsonFormsArkElement;
};
