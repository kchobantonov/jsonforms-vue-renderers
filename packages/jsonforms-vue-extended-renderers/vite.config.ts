import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import packageJson from './package.json';

export default defineConfig({
  base: './',
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      entry: {
        'jsonforms-vue-extended': resolve(__dirname, 'src/index.ts'),
        i18n: resolve(__dirname, 'src/i18n/i18n.ts'),
      },
      name: 'JsonFormsVueExtendedRenderers',
      formats: ['es', 'cjs'],
      fileName: (format, entry) => `${entry}.${format === 'es' ? 'esm.js' : 'cjs'}`,
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        '@chobantonov/jsonforms-vue-renderer-common',
        '@vue/compiler-dom',
        'ag-grid-community',
        'ag-grid-vue3',
        /^ajv(?:-keywords)?\//,
        'ajv-formats',
        'monaco-editor/esm/vs/editor/common/languages.js',
        'monaco-editor/esm/vs/editor/editor.main.js',
        /^@jsonforms\//,
        'vue',
        /^vue\/.*/,
      ],
    },
    sourcemap: true,
  },
});
