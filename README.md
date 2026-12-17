# JSON Forms Vue renderers

A pnpm monorepo for JSON Forms 3.9 on Vue 3 with Ant Design Vue 4, shadcn-vue,
and Vuetify 4. Each family has extended renderers, a demo application, and a Web
Component. Vuetify uses the upstream JSON Forms base renderers.

The JSON Forms Extended Specification defines portable behavior and UI Schema
options. This workspace consumes `@chobantonov/jsonforms-extended-spec@1.3.0`.
The [verification backlog](TODO.md) tracks tested behavior and open work by renderer family.

## Packages

| Family         | Base renderers                                                                        | Extended renderers                                                                                      | Web Component                                                                      |
| -------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Ant Design Vue | [`jsonforms-vue-antdv-renderers`](packages/jsonforms-vue-antdv-renderers/README.md)   | [`jsonforms-vue-antdv-extended-renderers`](packages/jsonforms-vue-antdv-extended-renderers/README.md)   | [`<jsonforms-vue-antdv>`](packages/jsonforms-vue-antdv-webcomponent/README.md)     |
| shadcn-vue     | [`jsonforms-vue-shadcn-renderers`](packages/jsonforms-vue-shadcn-renderers/README.md) | [`jsonforms-vue-shadcn-extended-renderers`](packages/jsonforms-vue-shadcn-extended-renderers/README.md) | [`<jsonforms-vue-shadcn>`](packages/jsonforms-vue-shadcn-webcomponent/README.md)   |
| Vuetify        | [`@jsonforms/vue-vuetify`](https://www.npmjs.com/package/@jsonforms/vue-vuetify)      | [`jsonforms-vue-vuetify-extended-renderers`](docs/vue-integration.md#vuetify-registry)                  | [`<jsonforms-vue-vuetify>`](packages/jsonforms-vue-vuetify-webcomponent/README.md) |

The renderer packages in this workspace use the `@chobantonov` npm scope.
[`jsonforms-vue-extended-renderers`](packages/jsonforms-vue-extended-renderers)
provides shared extended features, and
[`jsonforms-vue-renderer-common`](packages/jsonforms-vue-renderer-common/README.md)
holds behavior shared across renderer families.

The shadcn-vue setup guide lists the UI components, import aliases, and styles
to configure in the consuming application.
[shadcn-vue setup](packages/jsonforms-vue-shadcn-renderers/README.md)

## Get started

Use the Node version in [`.node-version`](.node-version) and the pnpm version
pinned in [`package.json`](package.json). The workspace uses [Vite+](https://viteplus.dev/).

```sh
pnpm install --frozen-lockfile
pnpm build:libs
pnpm example:antdv:dev
# Or: pnpm example:shadcn:dev / pnpm example:vuetify:dev
```

Run `pnpm pages:preview` for a combined selector or `pnpm build:pages` to build
the static site. The demo guide covers shared examples and `.form.json` import
and export. [Vue demo examples](docs/demo-examples.md)

For direct Vue usage, see registry and stylesheet setup in the
[Vue integration guide](docs/vue-integration.md). For a plain HTML host, use the
Web Component guide for your family in the table above.

## Documentation

- [Documentation guide](docs/README.md) for Vue integration, features, and verification.
- [Renderer features](docs/renderer-features.md) for controls, tables, Monaco, and Vue-specific options.
- [Runtime capabilities](docs/runtime-capabilities.md) for registry ranks, validator support, and known limits.
- [Layouts and templates](docs/layouts-and-templates.md) for sizing, slots, conditional fields, and presentation.
- [Development checks](docs/linting-and-formatting.md) for focused builds, tests, and analysis.
- [Renderer and demo contract](https://github.com/kchobantonov/jsonforms-extended-spec/blob/v1.3.0/docs/renderer-and-demo.md) for the portable requirements.

## Development and releases

Run `pnpm lint` and `pnpm check-format` before submitting changes. Use
`pnpm exec vp test run <test-file>` for a focused test run and
`pnpm type-check` for workspace type checks.
[Development checks](docs/linting-and-formatting.md)

The public packages release together as one fixed Changesets group. Add a
changeset for a publishable package change with `pnpm changeset`.
[Release guide](.changeset/README.md)

## Coverage

`pnpm test:coverage` collects package test coverage. After building the demos
and Web Components, run `pnpm test:coverage:browser` to add Chromium line hits.
The combined report is written to `coverage/combined/`.
[Coverage commands](docs/linting-and-formatting.md#coverage)

## License

[MIT](LICENSE)
