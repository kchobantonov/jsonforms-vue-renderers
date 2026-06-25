# JSON Forms Vue PrimeVue Renderers

A Vue 3 renderer monorepo for JSON Forms `^3.8.0`. It currently contains a
PrimeVue 4 renderer set, a renderer-specific demo application, and a shared
demo package designed for reuse by additional renderer sets.

## Workspace

- `packages/jsonforms-vue-primevue-renderers` — PrimeVue 4 renderer set.
- `packages/jsonforms-vue-primevue-extended-renderers` — optional advanced PrimeVue renderers.
- `packages/jsonforms-vue-primevue-webcomponent` — self-registering PrimeVue custom element.
- `packages/jsonforms-vue-demo-common` — shared examples, localization, Monaco
  setup, and demo components.
- `apps/jsonforms-vue-primevue-demo` — PrimeVue renderer demo.

## Development

Requires Node.js 22 and pnpm 10.

```sh
pnpm install
pnpm build
pnpm example:primevue:dev
```

The renderer packages are published as
`@chobantonov/jsonforms-vue-primevue-renderers` and
`@chobantonov/jsonforms-vue-primevue-extended-renderers`.
