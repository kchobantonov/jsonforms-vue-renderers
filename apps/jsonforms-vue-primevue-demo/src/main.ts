import Aura from '@primeuix/themes/aura';
import { registerJsonFormsPrimeVue } from '@chobantonov/jsonforms-vue-primevue-webcomponent';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import { createApp } from 'vue';
import App from './App.vue';
import 'primeflex/primeflex.css';
import 'primeicons/primeicons.css';
import '@chobantonov/jsonforms-vue-primevue-renderers/lib/jsonforms-vue-primevue.css';
import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
import '@chobantonov/jsonforms-vue-primevue-extended-renderers/lib/jsonforms-vue-primevue-extended-renderers.css';
import './styles.css';

registerJsonFormsPrimeVue();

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
