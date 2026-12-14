import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import packageJson from './package.json';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'JsonFormsVueAntdvExtendedRenderers',
      formats: ['es', 'cjs'],
      fileName: (format) =>
        `jsonforms-vue-antdv-extended.${format === 'es' ? 'esm.js' : format === 'cjs' ? 'cjs' : format + '.js'}`,
      cssFileName: 'jsonforms-vue-antdv-extended-renderers',
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        /^@chobantonov\/jsonforms-vue-antdv-renderers/,
        /^@jsonforms\//,
        /^ant-design-vue/,
        'vue',
      ],
    },
    sourcemap: true,
  },
});
