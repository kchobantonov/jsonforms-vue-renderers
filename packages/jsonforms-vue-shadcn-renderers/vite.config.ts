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
      formats: ['es', 'cjs'],
      fileName: (format: string) =>
        `jsonforms-vue-shadcn.${format === 'es' ? 'esm.js' : format === 'cjs' ? 'cjs' : format + '.js'}`,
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
      output: {
        globals: (name: string) => {
          if (name === 'vue') return 'Vue';
          if (name === '@chobantonov/jsonforms-vue-extended-renderers') {
            return 'JsonFormsVueExtendedRenderers';
          }
          if (name === 'reka-ui' || name.startsWith('reka-ui')) return 'ShadcnUI';
          if (name === 'lodash') return '_';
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
      '@jsonforms-vue-shadcn-ui': resolve(
        __dirname,
        '../../apps/jsonforms-vue-shadcn-demo/src/components/ui',
      ),
    },
  },
});
