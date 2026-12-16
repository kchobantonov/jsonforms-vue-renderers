import rendererStyles from '@chobantonov/jsonforms-vue-shadcn-renderers/lib/jsonforms-vue-shadcn.css?inline';
import extendedRendererStyles from '@chobantonov/jsonforms-vue-shadcn-extended-renderers/lib/jsonforms-vue-shadcn-extended-renderers.css?inline';
import sharedExtendedRendererStyles from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import { defineCustomElement } from 'vue';
import {
  registerVueFormElement,
  webComponentPresentationStyles,
  type FormElementRegistration,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import JsonFormsShadcnElementComponent from './web-components/JsonFormsShadcn.ce.vue';

export const JSON_FORMS_SHADCN_TAG = 'jsonforms-vue-shadcn';

const component = JsonFormsShadcnElementComponent as typeof JsonFormsShadcnElementComponent & {
  styles?: string[];
};

component.styles = [
  ...(component.styles ?? []),
  rendererStyles,
  sharedExtendedRendererStyles,
  webComponentPresentationStyles,
  extendedRendererStyles,
];

export const JsonFormsShadcnElement = defineCustomElement(component);

export const registerJsonFormsShadcn = (
  tagName = JSON_FORMS_SHADCN_TAG,
  options?: FormElementRegistration<InstanceType<typeof component>['$props']>,
): CustomElementConstructor => registerVueFormElement(JsonFormsShadcnElement, tagName, options);
