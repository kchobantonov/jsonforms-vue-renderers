import Aura from '@primeuix/themes/aura';
import rendererStyles from '@chobantonov/jsonforms-vue-primevue-renderers/lib/jsonforms-vue-primevue.css?inline';
import extendedRendererStyles from '@chobantonov/jsonforms-vue-primevue-extended-renderers/lib/jsonforms-vue-primevue-extended-renderers.css?inline';
import sharedExtendedRendererStyles from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import primeFlex from 'primeflex/primeflex.css?inline';
import primeIcons from 'primeicons/primeicons.css?inline';
import PrimeVue from 'primevue/config';
import { defineCustomElement } from 'vue';
import JsonFormsPrimeVueElementComponent from './JsonFormsPrimeVueElement.ce.vue';

export const JSON_FORMS_PRIMEVUE_TAG = 'jsonforms-vue-primevue';

const component = JsonFormsPrimeVueElementComponent as typeof JsonFormsPrimeVueElementComponent & {
  styles?: string[];
};
// Inject the renderers' own (scoped) CSS, PrimeFlex (grid/col utility classes
// used by the layout renderers), and PrimeIcons into the shadow DOM. PrimeVue's
// runtime theme/component CSS is mirrored separately (see usePrimeVueShadowStyles).
component.styles = [
  ...(component.styles ?? []),
  rendererStyles,
  sharedExtendedRendererStyles,
  extendedRendererStyles,
  primeFlex,
  primeIcons,
];

export const JsonFormsPrimeVueElement = defineCustomElement(component, {
  configureApp(app) {
    app.use(PrimeVue, {
      theme: {
        preset: Aura,
        options: {
          // PrimeVue's theme service is shared across every PrimeVue app in
          // the same JavaScript realm. Use the same selector as the demos so
          // mounting this custom element cannot switch the host app's global
          // semantic variables back to their light values.
          darkModeSelector: '.app-dark',
        },
      },
      ripple: true,
    });
  },
});

export const registerJsonFormsPrimeVue = (
  tagName = JSON_FORMS_PRIMEVUE_TAG,
): CustomElementConstructor => {
  const existing = customElements.get(tagName);
  if (existing) return existing;
  customElements.define(tagName, JsonFormsPrimeVueElement);
  return JsonFormsPrimeVueElement;
};
