import { type App, defineCustomElement } from 'vue';
import {
  registerVueFormElement,
  type FormElementRegistration,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import JsonFormsVuetify from './web-components/JsonFormsVuetify.ce.vue';

import LoadScript from 'vue-plugin-load-script';

import { styles } from './styles';

export const JSON_FORMS_VUETIFY_TAG = 'jsonforms-vue-vuetify';

export const JsonFormsVuetifyElement = defineCustomElement(JsonFormsVuetify, {
  shadowRoot: true, // Ensure shadow DOM is used
  configureApp: (app: App) => {
    // provide dummy usehead to disable injection of theme css with id vuetify-theme-stylesheet
    app.provide('usehead', {
      push() {
        return {
          patch() {},
        };
      },
    });
    app.use(LoadScript);
  },
  styles,
});

export const registerJsonFormsVuetify = (
  tagName = JSON_FORMS_VUETIFY_TAG,
  options?: FormElementRegistration<InstanceType<typeof JsonFormsVuetify>['$props']>,
): CustomElementConstructor => registerVueFormElement(JsonFormsVuetifyElement, tagName, options);
