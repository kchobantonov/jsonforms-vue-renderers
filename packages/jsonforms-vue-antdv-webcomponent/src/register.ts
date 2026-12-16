import antdResetStyles from 'ant-design-vue/dist/reset.css?inline';
import rendererStyles from '@chobantonov/jsonforms-vue-antdv-renderers/lib/jsonforms-vue-antdv-renderers.css?inline';
import extendedRendererStyles from '@chobantonov/jsonforms-vue-antdv-extended-renderers/lib/jsonforms-vue-antdv-extended-renderers.css?inline';
import sharedExtendedRendererStyles from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import Antd from 'ant-design-vue';
import { defineCustomElement } from 'vue';
import {
  registerVueFormElement,
  webComponentPresentationStyles,
  type FormElementRegistration,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import JsonFormsAntdvElementComponent from './web-components/JsonFormsAntdv.ce.vue';

export const JSON_FORMS_ANTDV_TAG = 'jsonforms-vue-antdv';

const component = JsonFormsAntdvElementComponent as typeof JsonFormsAntdvElementComponent & {
  styles?: string[];
};

component.styles = [
  ...(component.styles ?? []),
  antdResetStyles,
  rendererStyles,
  sharedExtendedRendererStyles,
  webComponentPresentationStyles,
  extendedRendererStyles,
];

export const JsonFormsAntdvElement = defineCustomElement(component, {
  configureApp(app) {
    app.use(Antd);
  },
});

export const registerJsonFormsAntdv = (
  tagName = JSON_FORMS_ANTDV_TAG,
  options?: FormElementRegistration<InstanceType<typeof component>['$props']>,
): CustomElementConstructor => registerVueFormElement(JsonFormsAntdvElement, tagName, options);
