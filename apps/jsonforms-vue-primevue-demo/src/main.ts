import Aura from '@primeuix/themes/aura';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import { createApp, defineCustomElement } from 'vue';
import App from './App.vue';
import JsonFormsElement from './components/JsonFormsElement.ce.vue';
import 'primeicons/primeicons.css';
import './styles.css';

if (!customElements.get('jsonforms-primevue-element')) {
  customElements.define(
    'jsonforms-primevue-element',
    defineCustomElement(JsonFormsElement, {
      configureApp(app) {
        app.use(PrimeVue, {
          theme: {
            preset: Aura,
            options: { darkModeSelector: '.dark' },
          },
          ripple: true,
        });
      },
    }),
  );
}

createApp(App)
  .use(PrimeVue, {
    theme: {
      preset: Aura,
      options: {
        darkModeSelector: '.app-dark',
      },
    },
    ripple: true,
  })
  .use(ToastService)
  .mount('#app');
