import rendererStyles from '@chobantonov/jsonforms-vue-reka-renderers/lib/jsonforms-vue-reka.css?inline';
import extendedRendererStyles from '@chobantonov/jsonforms-vue-reka-extended-renderers/lib/jsonforms-vue-reka-extended-renderers.css?inline';
import sharedExtendedRendererStyles from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import { defineCustomElement } from 'vue';
import JsonFormsRekaElementComponent from './web-components/JsonFormsReka.ce.vue';

export const JSON_FORMS_REKA_TAG = 'jsonforms-vue-reka';

const component = JsonFormsRekaElementComponent as typeof JsonFormsRekaElementComponent & {
  styles?: string[];
};

component.styles = [
  ...(component.styles ?? []),
  rendererStyles,
  sharedExtendedRendererStyles,
  extendedRendererStyles,
];

export const JsonFormsRekaElement = defineCustomElement(component);

export const registerJsonFormsReka = (tagName = JSON_FORMS_REKA_TAG): CustomElementConstructor => {
  const existing = customElements.get(tagName);
  if (existing) return existing;
  customElements.define(tagName, JsonFormsRekaElement);
  return JsonFormsRekaElement;
};
