import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { rendererFileName } from '../../scripts/renderer-build';
import packageJson from './package.json';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'JsonFormsVueAntdvExtendedRenderers',
      formats: ['es', 'cjs'],
      fileName: rendererFileName('jsonforms-vue-antdv-extended'),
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
