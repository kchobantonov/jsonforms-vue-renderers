import { defineConfig } from 'vite';
import packageJson from './package.json';

export default defineConfig({
  build: {
    outDir: 'lib',
    lib: {
      entry: 'src/index.ts',
      name: 'JsonFormsVueRendererCommon',
      formats: ['es', 'cjs', 'umd'],
      fileName: 'index',
    },
    rollupOptions: {
      external: Object.keys(packageJson.peerDependencies),
      output: { globals: (name) => (name === 'vue' ? 'Vue' : name) },
    },
    sourcemap: true,
  },
});
