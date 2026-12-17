import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig, type PluginOption } from 'vite';
import { workspaceSourceMaps } from './workspace-source-maps';

export const workspaceDemoPolyfillOptions = {
  include: ['path' as const, 'querystring' as const],
  globals: { process: true, global: false, Buffer: false },
};

export function workspaceDemoConfig(
  configUrl: string,
  polyfills: PluginOption,
  localAliases: Record<string, string> = {},
) {
  const localPath = (path: string) => fileURLToPath(new URL(path, configUrl));
  return defineConfig({
    base: './',
    build: { sourcemap: true },
    plugins: [
      workspaceSourceMaps(),
      vue({
        template: {
          compilerOptions: { isCustomElement: (tag) => tag.startsWith('jsonforms-') },
        },
      }),
      polyfills,
    ],
    resolve: {
      alias: {
        '@': localPath('./src'),
        'vite-plugin-node-polyfills/shims/process': localPath(
          './node_modules/vite-plugin-node-polyfills/shims/process/dist/index.js',
        ),
        ...Object.fromEntries(
          Object.entries(localAliases).map(([key, path]) => [key, localPath(path)]),
        ),
      },
    },
  });
}
