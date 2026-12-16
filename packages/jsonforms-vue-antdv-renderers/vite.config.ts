import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'node:path';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

import { rendererFileName } from '../../scripts/renderer-build';
import packageJson from './package.json';

const umdGlobals = new Map([
  ['vue', 'Vue'],
  ['@chobantonov/jsonforms-vue-renderer-common', 'JsonFormsVueRendererCommon'],
  ['@chobantonov/jsonforms-vue-extended-renderers', 'JsonFormsVueExtendedRenderers'],
  ['ant-design-vue', 'antd'],
  ['dayjs', 'dayjs'],
  ['lodash', '_'],
]);

function umdGlobal(name: string) {
  if (name.startsWith('lodash/')) return `_.${name.slice('lodash/'.length).replaceAll('/', '.')}`;
  return umdGlobals.get(name) ?? umdGlobals.get(name.split('/')[0]) ?? name;
}

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: packageJson.name,
      formats: ['es', 'cjs', 'umd'],
      fileName: rendererFileName('jsonforms-vue-antdv'),
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        ...Object.keys(packageJson.dependencies ?? {}),
        'vue',
        /^ant-design-vue\/.*/,
        /^dayjs\/.*/,
        /^lodash\/.*/,
      ],
      output: {
        globals: umdGlobal,
      },
    },
    minify: false,
    sourcemap: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
