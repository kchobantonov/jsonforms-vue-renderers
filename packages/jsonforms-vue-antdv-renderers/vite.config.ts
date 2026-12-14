import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'node:path';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

import packageJson from './package.json';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: packageJson.name,
      formats: ['es', 'cjs', 'umd'],
      fileName: (format: string) =>
        `jsonforms-vue-antdv.${format === 'es' ? 'esm.js' : format === 'cjs' ? 'cjs' : format + '.js'}`,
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
        globals: (name: string) => {
          if (name === 'vue') {
            return 'Vue';
          }
          if (name === '@chobantonov/jsonforms-vue-renderer-common') {
            return 'JsonFormsVueRendererCommon';
          }
          if (name === '@chobantonov/jsonforms-vue-extended-renderers') {
            return 'JsonFormsVueExtendedRenderers';
          }
          if (name === 'ant-design-vue' || name.startsWith('ant-design-vue')) {
            return 'antd';
          }
          if (name === 'dayjs' || name.startsWith('dayjs')) {
            return 'dayjs';
          }
          if (name === 'lodash') {
            return '_';
          }
          if (name.startsWith('lodash/')) {
            return name.replace(/lodash\/(.*)/, (_, p1) => `_.${p1.replace(/\//g, '.')}`);
          }
          return name;
        },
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
