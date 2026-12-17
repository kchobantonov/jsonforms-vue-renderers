# JSON Forms Vue shadcn-vue Renderers

shadcn-vue renderer set for JSON Forms and Vue 3.

## Installation

```bash
pnpm add @chobantonov/jsonforms-vue-shadcn-renderers
```

Install any peer dependencies reported by your package manager.

### Install the Shadcn components

This package does not ship generated Shadcn component source. In keeping with Shadcn's
application-ownership model, add the minimum component set to the consuming application:

```bash
pnpm dlx shadcn-vue@latest add accordion breadcrumb button calendar checkbox dialog field input native-select popover radio-group resizable select slider stepper switch table tabs textarea tooltip
```

The optional `@chobantonov/jsonforms-vue-shadcn-extended-renderers` package additionally
requires:

```bash
pnpm dlx shadcn-vue@latest add alert label
```

The CLI may install supporting components and dependencies automatically. Commit the generated
source so the application can customize and update it like any other application code.

## Map the UI import prefix

Published renderers import UI primitives through the stable
`@jsonforms-vue-shadcn-ui/*` prefix. Map it to the generated component directory in
`vite.config.ts`:

```ts
import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@jsonforms-vue-shadcn-ui': fileURLToPath(new URL('./src/components/ui', import.meta.url)),
    },
  },
});
```

Add the equivalent TypeScript path mapping:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@jsonforms-vue-shadcn-ui/*": ["./src/components/ui/*"]
    }
  }
}
```

The mapped directory must expose the normal Shadcn barrel subpaths, for example
`@jsonforms-vue-shadcn-ui/button`, `@jsonforms-vue-shadcn-ui/field`, and
`@jsonforms-vue-shadcn-ui/select`. Configure the equivalent alias and TypeScript mapping when
using another bundler.

The repository's demo and Web Component share the [workspace UI components](../jsonforms-vue-shadcn-ui/src).

The renderer library is published as ESM and CommonJS so this client-owned alias can be resolved
by the consuming build. Use `@chobantonov/jsonforms-vue-shadcn-webcomponent` when a self-contained
browser bundle is needed.

## Usage

```vue
<script setup lang="ts">
import { JsonForms } from '@jsonforms/vue';
import { shadcnCells, shadcnRenderers } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import '@chobantonov/jsonforms-vue-shadcn-renderers/lib/jsonforms-vue-shadcn.css';
import { markRaw } from 'vue';

const renderers = markRaw(shadcnRenderers);
const cells = markRaw(shadcnCells);
</script>

<template>
  <JsonForms
    :data="data"
    :schema="schema"
    :uischema="uischema"
    :renderers="renderers"
    :cells="cells"
  />
</template>
```

Renderer-specific components such as `TemporalPicker` and `TimePicker` remain exported.
Generated Shadcn UI primitives are deliberately not exported; import and customize them from the
consuming application's component directory.
