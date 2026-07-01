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
      name: 'JsonFormsVueArkExtendedRenderers',
      formats: ['es', 'cjs'],
      fileName: (format) =>
        `jsonforms-vue-ark-extended.${format === 'es' ? 'esm' : format}.js`,
      cssFileName: 'jsonforms-vue-ark-extended-renderers',
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        /^@chobantonov\/jsonforms-vue-ark-renderers/,
        /^@jsonforms\//,
        /^@ark-ui\/vue/,
        'vue',
      ],
    },
    sourcemap: true,
  },
});
