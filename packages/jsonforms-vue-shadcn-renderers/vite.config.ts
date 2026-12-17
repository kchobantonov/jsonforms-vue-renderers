import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { rendererFileName } from '../../scripts/renderer-build';
import packageJson from './package.json';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: packageJson.name,
      formats: ['es', 'cjs'],
      fileName: rendererFileName('jsonforms-vue-shadcn'),
      cssFileName: 'jsonforms-vue-shadcn',
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        ...Object.keys(packageJson.dependencies ?? {}).filter(
          (dependency) => dependency !== '@lucide/vue',
        ),
        'vue',
        /^@jsonforms-vue-shadcn-ui\//,
        /^reka-ui\/.*/,
        /^lodash\/.*/,
      ],
    },
    minify: false,
    sourcemap: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@jsonforms-vue-shadcn-ui': fileURLToPath(
        new URL('./src', import.meta.resolve('@chobantonov/jsonforms-vue-shadcn-ui/package.json')),
      ),
    },
  },
});
