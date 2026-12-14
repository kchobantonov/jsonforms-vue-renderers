import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { workspaceSourceMaps } from '../../scripts/workspace-source-maps';

export default defineConfig({
  base: './',
  build: { sourcemap: true },
  plugins: [
    workspaceSourceMaps(),
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('jsonforms-'),
        },
      },
    }),
    nodePolyfills({
      include: ['path', 'querystring'],
      globals: {
        process: true,
        global: false,
        Buffer: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@jsonforms-vue-shadcn-ui': fileURLToPath(new URL('./src/components/ui', import.meta.url)),
      'vite-plugin-node-polyfills/shims/process': fileURLToPath(
        new URL(
          './node_modules/vite-plugin-node-polyfills/shims/process/dist/index.js',
          import.meta.url,
        ),
      ),
    },
  },
});
