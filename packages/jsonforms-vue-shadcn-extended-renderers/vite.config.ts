import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import packageJson from './package.json';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@jsonforms-vue-shadcn-ui': resolve(
        __dirname,
        '../../apps/jsonforms-vue-shadcn-demo/src/components/ui',
      ),
    },
  },
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'JsonFormsVueShadcnExtendedRenderers',
      formats: ['es', 'cjs'],
      fileName: (format) =>
        `jsonforms-vue-shadcn-extended.${format === 'es' ? 'esm.js' : format === 'cjs' ? 'cjs' : format + '.js'}`,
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
