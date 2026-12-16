import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

import { resolve } from 'node:path';
import { rendererFileName } from '../../scripts/renderer-build';
import packageJson from './package.json';

// https://vitejs.dev/config/
export default defineConfig({
  base: './', // Use relative paths for assets
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      // tell the build process to treat this project as library
      entry: resolve(__dirname, 'src/index.ts'),
      name: packageJson.name,
      formats: ['es', 'cjs'],
      fileName: rendererFileName('jsonforms-vue-vuetify-extended'),
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        '@chobantonov/jsonforms-vue-renderer-common',
        'vue',
        /^lodash\/.*/,
        /^dayjs\/.*/,
        /^ajv\/.*/,
        /^ajv-keywords\/.*/,
        /^vuetify\/.*/,
        'monaco-editor/esm/vs/editor/common/languages.js',
      ],
      output: {
        assetFileNames: 'jsonforms-vue-vuetify-extended.[ext]',
      },
    },
    minify: false, // builds unminified files
    sourcemap: true, // generates sourcemap files
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
