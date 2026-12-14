import { defineConfig } from 'vite-plus';
import vue from '@vitejs/plugin-vue';

const generated = [
  '**/node_modules/**',
  '**/dist/**',
  '**/lib/**',
  '**/coverage/**',
  '**/.fallow/**',
  '**/.pnpm-store/**',
  '**/.vite-plus/**',
  '**/stats.html',
  '**/CHANGELOG.md',
];
const vendoredComponents = [
  'apps/jsonforms-vue-shadcn-demo/src/components/ui/**',
  'packages/jsonforms-vue-shadcn-webcomponent/src/components/ui/**',
];

export default defineConfig({
  plugins: [vue()],
  test: {
    projects: ['packages/*'],
    maxWorkers: 2,
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.{ts,vue}'],
      exclude: ['**/*.d.ts', 'packages/jsonforms-vue-demo-common/src/examples/**'],
      reporter: ['text', 'json', 'lcov'],
    },
  },
  lint: {
    plugins: ['oxc', 'typescript', 'unicorn'],
    categories: { correctness: 'warn' },
    ignorePatterns: [...generated, ...vendoredComponents],
  },
  fmt: {
    singleQuote: true,
    semi: true,
    trailingComma: 'all',
    printWidth: 100,
    sortPackageJson: false,
    ignorePatterns: [...generated, ...vendoredComponents, 'pnpm-lock.yaml'],
  },
});
