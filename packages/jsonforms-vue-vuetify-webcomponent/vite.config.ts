import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { workspaceSourceMaps } from '../../scripts/workspace-source-maps';
import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { resolve } from 'node:path';
import { visualizer } from 'rollup-plugin-visualizer';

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
    nodePolyfills({
      include: ['path', 'querystring'],
      globals: {
        global: true,
        process: true,
      },
    }),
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
          // Check if the module is inside node_modules
          if (id.includes('node_modules') && !id.includes('monaco-editor')) {
            // Extract the package name (considering scoped packages as well)
            let packageName = id.split('node_modules/').pop()!.split('/')[0];

            // Handle scoped packages like @vue/cli
            if (packageName.startsWith('@')) {
              packageName = packageName.replace('@', '').replace(/[\\/]/g, '_');
            }

            // Remove version information from package name
            packageName = packageName.replace(/@[^/]+$/, '');

            // Return the custom chunk name based on the package name
            return `npm.${packageName}`;
          }

          // Return null for other modules, keeping them in the main chunk
          return null;
        },
        chunkFileNames: (chunkInfo) => {
          let name = chunkInfo.name;

          if (!chunkInfo.isDynamicEntry) {
            // Extract package name from the module path
            let packageName = chunkInfo.name.split('/').pop();

            // Handle scoped packages like @vue/cli
            if (packageName && packageName.startsWith('@')) {
              packageName = packageName
                .replace('@', '') // Remove '@'
                .replace(/[\\/]/g, '_'); // Replace '/' with '_'
            }

            // Remove version information (anything after the '@')
            packageName = packageName?.replace(/@[^/]+$/, '');

            // Return the final chunk name
            name = packageName ?? name;
          }

          return `chunks/${name}-[hash].js`; // Default naming if name is undefined
        },
      },
    },
  },
  resolve: {
    dedupe: ['vue', 'monaco-editor'],
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'vite-plugin-node-polyfills/shims/buffer': resolve(
        __dirname,
        'node_modules/vite-plugin-node-polyfills/shims/buffer/dist/index.js',
      ),
      'vite-plugin-node-polyfills/shims/global': resolve(
        __dirname,
        'node_modules/vite-plugin-node-polyfills/shims/global/dist/index.js',
      ),
      'vite-plugin-node-polyfills/shims/process': resolve(
        __dirname,
        'node_modules/vite-plugin-node-polyfills/shims/process/dist/index.js',
      ),
      // support runtime compilation of Vue components
      vue: 'vue/dist/vue.esm-bundler.js',
    },
  },
});
