import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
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
      entry: resolve(__dirname, 'src/web-component.ts'),
      name: 'JsonFormsVueShadcnWebComponent',
      formats: ['es'],
      fileName: () => 'jsonforms-vue-shadcn.js',
    },
    rollupOptions: {
      output: {
        entryFileNames: 'jsonforms-vue-shadcn.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      '@jsonforms-vue-shadcn-ui': resolve(__dirname, 'src/components/ui'),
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
