import Aura from '@primeuix/themes/aura';
import primeIcons from 'primeicons/primeicons.css?inline';
import PrimeVue from 'primevue/config';
import { defineCustomElement } from 'vue';
import JsonFormsPrimeVueElementComponent from './JsonFormsPrimeVueElement.ce.vue';

export const JSON_FORMS_PRIMEVUE_TAG = 'jsonforms-vue-primevue';

const component = JsonFormsPrimeVueElementComponent as typeof JsonFormsPrimeVueElementComponent & {
  styles?: string[];
};
component.styles = [...(component.styles ?? []), primeIcons];

export const JsonFormsPrimeVueElement = defineCustomElement(
  component,
  {
    configureApp(app) {
      app.use(PrimeVue, {
        theme: {
          preset: Aura,
          options: {
            darkModeSelector: '.dark',
          },
        },
        ripple: true,
      });
    },
  },
);

export const registerJsonFormsPrimeVue = (
  tagName = JSON_FORMS_PRIMEVUE_TAG,
): CustomElementConstructor => {
  const existing = customElements.get(tagName);
  if (existing) return existing;
  customElements.define(tagName, JsonFormsPrimeVueElement);
  return JsonFormsPrimeVueElement;
};
