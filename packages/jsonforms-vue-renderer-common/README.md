# JSON Forms Vue Renderer Common

This package contains framework-side behavior shared by standard and extended
Vue renderers. The same split is used by the React and Svelte renderer
packages.

- `controls` and `formats` own input options, password and choice policy, and
  parsing and bounds for ordinary inputs.
- `mixed`, `composition`, `objects`, and `tuple` own value, schema, and branch
  selection behavior.
- `layout`, `collections`, `interaction`, `label`, and `validation` own shared
  layout decisions, table state, pending edits, label evaluation, and
  validation feedback.

The library-specific packages own fields, tabs, dialogs, and other UI
primitives. Shared TypeScript owns selection, validation, layout rules, and
focus intent. Shared Vue components can supply a renderer context or arrange
authored content. When they need interactive UI, take the corresponding
components or slots from the renderer family.
`jsonforms-vue-extended-renderers` provides the shared Vue renderer shells and
advanced features such as templates, Monaco, data providers, and file inputs.

The Ant Design Vue UMD build expects the common package’s `lib/index.umd.cjs`
as the `JsonFormsVueRendererCommon` global. ESM and CommonJS resolve the
workspace dependency through their normal package loader.
