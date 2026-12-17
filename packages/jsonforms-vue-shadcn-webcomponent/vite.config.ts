import { fileURLToPath } from 'node:url';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import {
  webComponentPolyfillOptions,
  workspaceWebComponentConfig,
} from '../../scripts/workspace-webcomponent-config';

export default workspaceWebComponentConfig(
  import.meta.dirname,
  'jsonforms-vue-shadcn',
  'JsonFormsVueShadcnWebComponent',
  nodePolyfills(webComponentPolyfillOptions),
  {
    '@jsonforms-vue-shadcn-ui': fileURLToPath(
      new URL('./src', import.meta.resolve('@chobantonov/jsonforms-vue-shadcn-ui/package.json')),
    ),
  },
);
