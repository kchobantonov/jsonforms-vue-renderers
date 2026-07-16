import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
// needed for json-refs ($ref resolution in ResolvedJsonForms): bundle the node
// polyfills into the web component so its dist is self-contained and can be
// loaded standalone or bundled by a host app without extra configuration.
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig({
  plugins: [
    vue({ customElement: true }),
    nodePolyfills({
      include: ['path', 'querystring'],
      globals: {
        global: true,
        process: true,
      },
    }),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'esbuild',
    sourcemap: true,
    lib: {
      entry: resolve(__dirname, 'src/webcomponent-entry.ts'),
      name: 'JsonFormsVuePrimeVueWebComponent',
      formats: ['es'],
      fileName: () => 'jsonforms-vue-primevue.js',
    },
    rollupOptions: {
      output: {
        entryFileNames: 'jsonforms-vue-primevue.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      // vite-plugin-node-polyfills injects these shim imports into the
      // pre-built extended-renderers lib, but bare specifiers can't be
      // resolved from that package's directory (the plugin is only a dep
      // here). Alias them to the concrete files so rollup can resolve them.
      'vite-plugin-node-polyfills/shims/buffer': resolve(
        __dirname,
        'node_modules/vite-plugin-node-polyfills/shims/buffer/dist/index.js',
      ),
      'vite-plugin-node-polyfills/shims/global': resolve(
        __dirname,
        'node_modules/vite-plugin-node-polyfills/shims/global/dist/index.js',
      ),
      'vite-plugin-node-polyfills/shims/process': resolve(
        __dirname,
        'node_modules/vite-plugin-node-polyfills/shims/process/dist/index.js',
      ),
    },
  },
  test: {
    environment: 'jsdom',
  },
});
