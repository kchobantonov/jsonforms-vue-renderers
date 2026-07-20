import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import packageJson from './package.json';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'lib',
    lib: {
      // tell the build process to treat this project as library
      entry: resolve(__dirname, 'src/index.ts'),
      name: packageJson.name,
      formats: ['es', 'cjs', 'umd'],
      fileName: (format: string) => {
        if (format === 'es') {
          format = 'esm';
        }
        return `jsonforms-vue-primevue.${format}.js`;
      },
    },
    rollupOptions: {
      external: [
        ...Object.keys(packageJson.peerDependencies),
        ...Object.keys(packageJson.dependencies ?? {}),
        'vue',
        /^lodash\/.*/,
        /^dayjs\/.*/,
        /^ajv\/.*/,
        /^primevue\/.*/,
      ],
      output: {
        globals: (name: string) => {
          if (name === 'vue') {
            return 'Vue';
          } else if (name === '@chobantonov/jsonforms-vue-extended-renderers') {
            return 'JsonFormsVueExtendedRenderers';
          } else if (name.startsWith('primevue')) {
            // check https://primevue.org/cdn/
            const parts = name.split('/');
            const comp = parts[1]
              ? parts[1].charAt(0).toUpperCase() + parts[1].slice(1)
              : '';
            return comp ? `PrimeVue.${comp}` : 'PrimeVue';
          } else if (name.startsWith('lodash')) {
            if (name === 'lodash') {
              return '_';
            }
            // Replace occurrences of 'lodash/XYZ' with '_.XYZ'
            const result = name.replace(/lodash\/(.*)/g, (match, p1) => {
              return '_.' + p1.replace(/\//g, '.');
            });

            return result;
          } else if (name.startsWith('dayjs')) {
            if (name === 'dayjs') {
              return 'dayjs';
            }
            // check https://day.js.org/docs/en/plugin/loading-into-browser
            // Replace occurrences of 'dayjs/XYZ' with 'dayjs_XYZ'
            const result = name.replace(/dayjs\/(.*)/g, (match, p1) => {
              return 'dayjs_' + p1.replace(/\//g, '_');
            });

            return result;
          }
          return name;
        },
        assetFileNames: 'jsonforms-vue-primevue.[ext]',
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
