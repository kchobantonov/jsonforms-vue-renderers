import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue({ customElement: true })],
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
  test: {
    environment: 'jsdom',
  },
});
