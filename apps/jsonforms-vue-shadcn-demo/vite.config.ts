import { nodePolyfills } from 'vite-plugin-node-polyfills';
import {
  workspaceDemoConfig,
  workspaceDemoPolyfillOptions,
} from '../../scripts/workspace-demo-config';

export default workspaceDemoConfig(import.meta.url, nodePolyfills(workspaceDemoPolyfillOptions), {
  '@jsonforms-vue-shadcn-ui': new URL(
    './src',
    import.meta.resolve('@chobantonov/jsonforms-vue-shadcn-ui/package.json'),
  ).href,
});
