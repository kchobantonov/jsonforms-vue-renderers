import { fileURLToPath } from 'node:url';
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      alias: [
        {
          find: /^monaco-editor$/,
          replacement: fileURLToPath(
            import.meta.resolve('monaco-editor/esm/vs/editor/editor.main.js'),
          ),
        },
      ],
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
      },
      server: {
        deps: {
          inline: ['vuetify', '@jsonforms/vue-vuetify'],
        },
      },
    },
  }),
);
