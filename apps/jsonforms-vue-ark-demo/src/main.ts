import { registerJsonFormsArk } from '@chobantonov/jsonforms-vue-ark-webcomponent';
import { createApp } from 'vue';
import App from './App.vue';
import '@chobantonov/jsonforms-vue-ark-renderers/lib/jsonforms-vue-ark.css';
import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
import '@chobantonov/jsonforms-vue-ark-extended-renderers/lib/jsonforms-vue-ark-extended-renderers.css';
import './styles.css';

registerJsonFormsArk();

createApp(App).mount('#app');
