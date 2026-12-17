import vue from '@vitejs/plugin-vue';
import { workspaceSourceMaps } from './workspace-source-maps';
import { resolve } from 'node:path';
import type { PluginOption } from 'vite';
import { defineConfig } from 'vitest/config';

export const webComponentPolyfillOptions = {
  include: ['path' as const, 'querystring' as const],
  globals: { global: true, process: true },
};

export function webComponentPolyfillAliases(packageDir: string) {
  const shims = ['buffer', 'global', 'process'];
  return Object.fromEntries(
    shims.map((shim) => [
      `vite-plugin-node-polyfills/shims/${shim}`,
      resolve(packageDir, `node_modules/vite-plugin-node-polyfills/shims/${shim}/dist/index.js`),
    ]),
  );
}

export function workspaceWebComponentConfig(
  packageDir: string,
  tag: string,
  name: string,
  polyfills: PluginOption,
  aliases: Record<string, string> = {},
) {
  return defineConfig({
    base: './',
    plugins: [workspaceSourceMaps(), vue({ customElement: true }), polyfills],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      minify: true,
      sourcemap: true,
      lib: {
        entry: {
          [tag]: resolve(packageDir, 'src/web-component.ts'),
          define: resolve(packageDir, 'src/index.ts'),
        },
        name,
        formats: ['es'],
        fileName: (_format, entry) => `${entry}.js`,
      },
      rollupOptions: {
        output: {
          entryFileNames: '[name].js',
          chunkFileNames: 'chunks/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
    resolve: {
      alias: { ...webComponentPolyfillAliases(packageDir), ...aliases },
    },
    test: {
      environment: 'jsdom',
    },
  });
}
