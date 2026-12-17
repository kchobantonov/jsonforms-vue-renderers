import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { workspaceSourceMaps } from '../../scripts/workspace-source-maps';
import {
  webComponentPolyfillAliases,
  webComponentPolyfillOptions,
} from '../../scripts/workspace-webcomponent-config';
import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { resolve } from 'node:path';
import { visualizer } from 'rollup-plugin-visualizer';

function formatPackageChunkName(name: string) {
  const packageName = name.startsWith('@') ? name.slice(1).replace(/[\\/]/g, '_') : name;
  return packageName.replace(/@[^/]+$/, '');
}

// https://vitejs.dev/config/
export default defineConfig({
  base: './', // Use relative paths for assets
  optimizeDeps: {
    // Exclude vuetify since it has an issue with vite dev - TypeError: makeVExpansionPanelTextProps is not a function - the makeVExpansionPanelTextProps is used before it is defined
    exclude: ['vuetify'],
  },
  plugins: [
    workspaceSourceMaps(),
    visualizer({ filename: 'dist/stats.html' }),
    vue({
      template: { transformAssetUrls },
    }),
    vuetify(),
    nodePolyfills(webComponentPolyfillOptions),
  ],
  build: {
    outDir: 'dist',
    minify: true,
    sourcemap: true, // generates sourcemap files
    rollupOptions: {
      preserveEntrySignatures: 'exports-only',
      input: {
        'jsonforms-vue-vuetify': resolve(__dirname, 'src/web-component.ts'),
        define: resolve(__dirname, 'src/index.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        manualChunks(id) {
          if (!id.includes('node_modules') || id.includes('monaco-editor')) return null;
          const packageName = id.split('node_modules/').pop()!.split('/')[0];
          return `npm.${formatPackageChunkName(packageName)}`;
        },
        chunkFileNames: (chunkInfo) => {
          const name = chunkInfo.isDynamicEntry
            ? chunkInfo.name
            : formatPackageChunkName(chunkInfo.name.split('/').pop()!);
          return `chunks/${name}-[hash].js`;
        },
      },
    },
  },
  resolve: {
    dedupe: ['vue', 'monaco-editor'],
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      ...webComponentPolyfillAliases(import.meta.dirname),
      // support runtime compilation of Vue components
      vue: 'vue/dist/vue.esm-bundler.js',
    },
  },
});
