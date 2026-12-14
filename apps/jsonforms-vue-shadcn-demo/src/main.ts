import { registerJsonFormsShadcn } from '@chobantonov/jsonforms-vue-shadcn-webcomponent';
import { createApp } from 'vue';
import App from './App.vue';
import '@chobantonov/jsonforms-vue-shadcn-renderers/lib/jsonforms-vue-shadcn.css';
import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
import '@chobantonov/jsonforms-vue-shadcn-extended-renderers/lib/jsonforms-vue-shadcn-extended-renderers.css';
import '@chobantonov/jsonforms-vue-demo-common/demo-shell.css';
import './styles.css';

registerJsonFormsShadcn();

createApp(App).mount('#app');
