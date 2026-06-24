import Aura from '@primeuix/themes/aura';
import { registerJsonFormsPrimeVue } from '@chobantonov/jsonforms-vue-primevue-webcomponent';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import { createApp } from 'vue';
import App from './App.vue';
import 'primeicons/primeicons.css';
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
