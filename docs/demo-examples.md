# Vue demo examples

The Ant Design Vue, shadcn-vue, and Vuetify demos share fixtures, localization, and Monaco setup through [`jsonforms-vue-demo-common`](../packages/jsonforms-vue-demo-common/README.md). Each demo can display a form through direct Vue rendering or its Web Component.

## Open a demo

Run the relevant `pnpm example:<family>:dev` command after building the libraries. The family names are `antdv`, `shadcn`, and `vuetify`. Run `pnpm pages:preview` to build and serve all three behind the [Pages selector](../apps/jsonforms-vue-pages-shell/README.md).

The catalog combines imported spec fixtures and Vue examples. Look in [the shared catalog](../packages/jsonforms-vue-demo-common/src/examples/index.ts) for cross-family examples and in each demo under [`apps/`](../apps) for its local fixtures.

## Share a demo URL

Use `#/examples/<name>` with a percent-encoded example name. Parameters can
appear in the main query or after the example hash. The hash query takes
precedence. For example, `#/examples/spec-signature-capture?use-webcomponent=true`
opens Signature Capture in Web Component mode. Use `active-tab=uiSchema` to
open the UI Schema tab.

## Import and export forms

In the JSON Forms editor, use **Save As** to create an embedded `.form.json`
file. Open it with **Import form** in any Vue demo to compare renderers. The
form and its Schema, UI Schema, UI Schemas, Data, Config, and
Internationalization tabs switch to the imported example. **Export form**
downloads the JSON currently in those tabs, including any edits you have
yet to apply.

The file uses `schema`, `uischema`, `uischemas`, `data`, `config`, and `i18n`
as top-level keys. `i18n` is the on-disk translation dictionary. Web components
accept that dictionary through their `translations` property. Demo imports
support embedded parts and named UI schemas. Files with external resources,
executable UI schema testers, or script evaluation enabled require editing
before import.

## Infer a form from JSON

The **Spec · JSON Inference** demo starts with an empty Data editor and an
omitted schema. Apply any JSON root value in the Data tab to infer its editor.
Replacing the value can change the root type. The Schema tab stays blank until
you apply an authored schema. An explicit empty or boolean schema retains its
own validation behavior across data replacements.
When a web-component host sends back a serialized copy of the latest edit,
inferred fields and their validation stay in place. Sending a different data
sample refreshes the inferred schema.
Arrays with `items: true` use the mixed editor for their generated item
details. Open the item to select a type or inspect its nested values. Inline
and registered item details keep their authored presentation.
