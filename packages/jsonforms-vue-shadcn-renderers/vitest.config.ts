import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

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
  test: {
    environment: 'jsdom',
  },
});
