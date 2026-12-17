import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@jsonforms-vue-shadcn-ui': fileURLToPath(
        new URL('./src', import.meta.resolve('@chobantonov/jsonforms-vue-shadcn-ui/package.json')),
      ),
    },
  },
  test: {
    environment: 'jsdom',
  },
});
