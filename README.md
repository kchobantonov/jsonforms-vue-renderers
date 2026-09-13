# JSON Forms Vue Renderers

A Vue 3 monorepo providing renderer sets, advanced renderers, web components,
and demo applications for [JSON Forms](https://jsonforms.io/).

The project supports JSON Forms `^3.8.0` and four Vue UI libraries:

- [Ant Design Vue](https://antdv.com/) 4
- [PrimeVue](https://primevue.org/) 4
- [shadcn-vue](https://www.shadcn-vue.com/)
- [Vuetify](https://vuetifyjs.com/) 3

Ant Design Vue, PrimeVue, and shadcn-vue have complete renderer sets in this
repository. The Vuetify packages build on the official
[`@jsonforms/vue-vuetify`](https://www.npmjs.com/package/@jsonforms/vue-vuetify)
renderer set.

## Packages

### Renderer packages

| UI library     | Standard renderers                                                                           | Advanced renderers                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Ant Design Vue | [`@chobantonov/jsonforms-vue-antdv-renderers`](packages/jsonforms-vue-antdv-renderers)       | [`@chobantonov/jsonforms-vue-antdv-extended-renderers`](packages/jsonforms-vue-antdv-extended-renderers)       |
| PrimeVue       | [`@chobantonov/jsonforms-vue-primevue-renderers`](packages/jsonforms-vue-primevue-renderers) | [`@chobantonov/jsonforms-vue-primevue-extended-renderers`](packages/jsonforms-vue-primevue-extended-renderers) |
| shadcn-vue     | [`@chobantonov/jsonforms-vue-shadcn-renderers`](packages/jsonforms-vue-shadcn-renderers)     | [`@chobantonov/jsonforms-vue-shadcn-extended-renderers`](packages/jsonforms-vue-shadcn-extended-renderers)     |
| Vuetify        | [`@jsonforms/vue-vuetify`](https://www.npmjs.com/package/@jsonforms/vue-vuetify)             | [`@chobantonov/jsonforms-vue-vuetify-extended-renderers`](packages/jsonforms-vue-vuetify-extended-renderers)   |

The advanced packages add renderer support for actions, data providers, file
and duration values, Monaco editors, null values, split layouts, templates,
and slots. The Vuetify package also includes an AG Grid array renderer.

[`@chobantonov/jsonforms-vue-extended-renderers`](packages/jsonforms-vue-extended-renderers)
contains the shared components, composition utilities, localization helpers,
and web-component utilities used by the UI-library-specific advanced packages.

### Web components

Each UI library has a standalone package that bundles its standard and
advanced renderers into a custom element.

| Package                                                                                            | Custom element             |
| -------------------------------------------------------------------------------------------------- | -------------------------- |
| [`@chobantonov/jsonforms-vue-antdv-webcomponent`](packages/jsonforms-vue-antdv-webcomponent)       | `<jsonforms-vue-antdv>`    |
| [`@chobantonov/jsonforms-vue-primevue-webcomponent`](packages/jsonforms-vue-primevue-webcomponent) | `<jsonforms-vue-primevue>` |
| [`@chobantonov/jsonforms-vue-shadcn-webcomponent`](packages/jsonforms-vue-shadcn-webcomponent)     | `<jsonforms-vue-shadcn>`   |
| [`@chobantonov/jsonforms-vue-vuetify-webcomponent`](packages/jsonforms-vue-vuetify-webcomponent)   | `<vuetify-json-forms>`     |

The package READMEs document their attributes, JavaScript properties, events,
slots, and styling hooks.

### Demos

The four applications under [`apps`](apps) exercise the standard renderers,
advanced renderers, and web components against the same collection of schemas
and UI schemas:

- [`jsonforms-vue-antdv-demo`](apps/jsonforms-vue-antdv-demo)
- [`jsonforms-vue-primevue-demo`](apps/jsonforms-vue-primevue-demo)
- [`jsonforms-vue-shadcn-demo`](apps/jsonforms-vue-shadcn-demo)
- [`jsonforms-vue-vuetify-demo`](apps/jsonforms-vue-vuetify-demo)

They share examples, localization, Monaco setup, and demo components through
[`@chobantonov/jsonforms-vue-demo-common`](packages/jsonforms-vue-demo-common).

## Using a renderer set

Install the standard package for the chosen UI library, along with the peer
dependencies declared in its `package.json`. Install the corresponding
advanced package only when those renderers are needed.

The renderer and cell registries can then be combined and passed to JSON
Forms. shadcn-vue, for example, is configured as follows:

```vue
<script setup lang="ts">
import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import { shadcnCells, shadcnRenderers } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import {
  shadcnExtendedCells,
  shadcnExtendedRenderers,
} from '@chobantonov/jsonforms-vue-shadcn-extended-renderers';
import '@chobantonov/jsonforms-vue-shadcn-renderers/lib/jsonforms-vue-shadcn.css';
import '@chobantonov/jsonforms-vue-shadcn-extended-renderers/lib/jsonforms-vue-shadcn-extended-renderers.css';
import { markRaw, ref } from 'vue';

const data = ref({ name: '' });
const schema: JsonSchema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
  },
};
const uischema: UISchemaElement = {
  type: 'Control',
  scope: '#/properties/name',
};
const renderers = markRaw([...shadcnRenderers, ...shadcnExtendedRenderers]);
const cells = markRaw([...shadcnExtendedCells, ...shadcnCells]);
const handleChange = (event: JsonFormsChangeEvent) => {
  data.value = event.data;
};
</script>

<template>
  <JsonForms
    :data="data"
    :schema="schema"
    :uischema="uischema"
    :renderers="renderers"
    :cells="cells"
    @change="handleChange"
  />
</template>
```

See the individual package READMEs for UI-library setup and package-specific
options. The shadcn-vue renderer package intentionally does not bundle generated
Shadcn components; its README lists the minimum client-owned component set and
the required `@jsonforms-vue-shadcn-ui/*` alias.

## Development

The workspace requires Node.js 22 and pnpm 10 or newer.

```sh
pnpm install
pnpm build
```

Run a demo with:

```sh
pnpm example:antdv:dev
pnpm example:primevue:dev
pnpm example:shadcn:dev
pnpm example:vuetify:dev
```

To rebuild one renderer family while developing, run its library watcher in
one terminal and its demo in another:

```sh
pnpm watch:primevue:libs
pnpm example:primevue:dev
```

Replace `primevue` with `antdv`, `shadcn`, or `vuetify` for the other
families.

Web-component development servers use the `wc:<library>:dev` scripts:

```sh
pnpm wc:antdv:dev
pnpm wc:primevue:dev
pnpm wc:shadcn:dev
pnpm wc:vuetify:dev
```

### Workspace commands

| Command                  | Purpose                                                                   |
| ------------------------ | ------------------------------------------------------------------------- |
| `pnpm build`             | Build every workspace package and application that defines a build script |
| `pnpm build:libs`        | Build the publishable renderer and web-component packages                 |
| `pnpm test`              | Run tests in every workspace package that defines them                    |
| `pnpm type-check`        | Type-check every workspace package that defines the script                |
| `pnpm clean`             | Remove generated output across the workspace                              |
| `pnpm demo-common:watch` | Watch the shared demo package                                             |

Each demo also has `example:<library>:build` and
`example:<library>:preview` commands. Each web component has corresponding
`wc:<library>:build` and `wc:<library>:preview` commands.

## License

[MIT](LICENSE)

## Presentation and layout extensions

All four Vue demos include **Presentation Renderers**, **Horizontal Layout Sizing**,
**Collapsible Groups**, and **Split Layout**, matching the Svelte/React examples.
The shared extended renderer package exports `SpacerRenderer`, `ImageViewRenderer`,
and `SeparatorRenderer`; every themed extended registry includes them.

- `Spacer`: `options.height` is a finite number of pixels (default 32, negatives become zero).
- `ImageView`: `options.src` and `options.alt`; responsive image sizing, no image for a missing source.
- `Separator`: a horizontal rule. All presentation elements honor visibility rules.
- `Group`: opt in with `options.collapsible: true`; `collapsed: true` sets initial state,
  and `showDataIndicator: true` marks meaningful bound descendant data. False and zero
  count, blank strings and empty containers do not. Collapsing preserves mounted controls.
  Ant Design Vue uses Collapse, PrimeVue uses Panel, and Vuetify uses expansion panels.
- `HorizontalLayout`: direct children accept `options.columns` as integers 2–16 or
  `"auto"`/null/omitted. Fixed allocations reserve part of a 16-column row; Auto children
  share the remainder. Hidden children release their space. Invalid options use Auto and
  expose `data-columns-diagnostic`. Mixed rows wrap in document order; all-Auto rows keep
  equal fractional widths. Legacy `cols`/responsive/library overrides remain available when
  direct-child columns are not supplied. Vuetify requires its extended registry.
- Split panes: `options.variant: "splitter"` on horizontal/vertical layouts; vertical
  panes accept CSS lengths or numeric pixels in `height` and `minHeight`. Split drags
  change local pane sizes, not form data or column options. Ant Design Vue 4 has no native
  Splitter, so it and Shadcn use the shared pointer/keyboard splitter. PrimeVue and
  Vuetify retain their native/existing splitter components, including legacy SplitLayout.

UI-schema options override form configuration defaults. The Ant Design Vue month/year
picker also selects the appropriate picker mode from `dateSaveFormat`, so a selection
commits without requiring a day selection.
