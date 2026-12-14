import { registerJsonFormsAntdv } from '@chobantonov/jsonforms-vue-antdv-webcomponent';
import Antd from 'ant-design-vue';
import { createApp } from 'vue';
import App from './App.vue';
import 'ant-design-vue/dist/reset.css';
import '@chobantonov/jsonforms-vue-antdv-renderers/lib/jsonforms-vue-antdv-renderers.css';
import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
import '@chobantonov/jsonforms-vue-antdv-extended-renderers/lib/jsonforms-vue-antdv-extended-renderers.css';
import '@chobantonov/jsonforms-vue-demo-common/demo-shell.css';
import './styles.css';

registerJsonFormsAntdv();

createApp(App).use(Antd).mount('#app');
