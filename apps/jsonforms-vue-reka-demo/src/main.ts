import { registerJsonFormsReka } from '@chobantonov/jsonforms-vue-reka-webcomponent';
import { createApp } from 'vue';
import App from './App.vue';
import '@chobantonov/jsonforms-vue-reka-renderers/lib/jsonforms-vue-reka.css';
import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
import '@chobantonov/jsonforms-vue-reka-extended-renderers/lib/jsonforms-vue-reka-extended-renderers.css';
import './styles.css';

registerJsonFormsReka();

createApp(App).mount('#app');
