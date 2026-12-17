import { nodePolyfills } from 'vite-plugin-node-polyfills';
import {
  webComponentPolyfillOptions,
  workspaceWebComponentConfig,
} from '../../scripts/workspace-webcomponent-config';

export default workspaceWebComponentConfig(
  import.meta.dirname,
  'jsonforms-vue-antdv',
  'JsonFormsVueAntdvWebComponent',
  nodePolyfills(webComponentPolyfillOptions),
);
