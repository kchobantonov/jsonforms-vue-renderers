import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
// needed for json-refs ($ref resolution in ResolvedJsonForms)
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('jsonforms-'),
        },
      },
    }),
    // json-refs (used for schema $ref resolution) relies on node's `path`,
    // `querystring` and `process`, so polyfill them for the browser.
    nodePolyfills({
      include: ['path', 'querystring'],
      globals: {
        process: true,
        // Disable global/Buffer shim injection: they default to `true` and get
        // injected into prebuilt workspace libs that reference a guarded
        // `global` fallback, but vite-plugin-node-polyfills is not resolvable
        // from those packages' locations, which breaks the build.
        global: false,
        Buffer: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'vite-plugin-node-polyfills/shims/process': fileURLToPath(
        new URL('./node_modules/vite-plugin-node-polyfills/shims/process/dist/index.js', import.meta.url),
      ),
    },
  },
});
