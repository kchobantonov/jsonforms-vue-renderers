import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import packageJson from './package.json';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'JsonFormsVueExtendedRenderers',
      formats: ['es', 'cjs'],
      fileName: (format) =>
        `jsonforms-vue-extended.${format === 'es' ? 'esm' : format}.js`,
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        /^@jsonforms\//,
        'shady-css-parser',
        'vue',
        /^vue\/.*/,
      ],
    },
    sourcemap: true,
  },
});
