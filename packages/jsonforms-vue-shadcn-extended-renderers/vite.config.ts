import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { rendererFileName } from '../../scripts/renderer-build';
import packageJson from './package.json';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@jsonforms-vue-shadcn-ui': fileURLToPath(
        new URL('./src', import.meta.resolve('@chobantonov/jsonforms-vue-shadcn-ui/package.json')),
      ),
    },
  },
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'JsonFormsVueShadcnExtendedRenderers',
      formats: ['es', 'cjs'],
      fileName: rendererFileName('jsonforms-vue-shadcn-extended'),
      cssFileName: 'jsonforms-vue-shadcn-extended-renderers',
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        ...Object.keys(packageJson.dependencies ?? {}),
        /^@chobantonov\/jsonforms-vue-shadcn-renderers/,
        /^@jsonforms\//,
        /^@jsonforms-vue-shadcn-ui\//,
        /^reka-ui/,
        'vue',
      ],
    },
    sourcemap: true,
  },
});
