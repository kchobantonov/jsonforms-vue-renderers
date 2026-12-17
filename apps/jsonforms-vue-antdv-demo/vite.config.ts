import { nodePolyfills } from 'vite-plugin-node-polyfills';
import {
  workspaceDemoConfig,
  workspaceDemoPolyfillOptions,
} from '../../scripts/workspace-demo-config';

export default workspaceDemoConfig(import.meta.url, nodePolyfills(workspaceDemoPolyfillOptions));
