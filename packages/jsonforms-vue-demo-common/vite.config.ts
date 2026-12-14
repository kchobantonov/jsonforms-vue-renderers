import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'dist',
    sourcemap: true,
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
    },
    rollupOptions: {
      external: [
        '@chobantonov/jsonforms-vue-extended-renderers/i18n',
        'vue',
        '@jsonforms/core',
        '@jsonforms/examples',
        'monaco-editor',
        /^lodash\/.*/,
        /^monaco-editor\/.*/,
      ],
    },
  },
});
