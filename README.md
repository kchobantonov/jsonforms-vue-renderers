# JSON Forms Vue Renderers

A Vue 3 monorepo providing renderer sets, advanced renderers, web components,
and demo applications for [JSON Forms](https://jsonforms.io/).

The project supports JSON Forms `^3.9.0` and three Vue UI libraries:

- [Ant Design Vue](https://antdv.com/) 4
- [shadcn-vue](https://www.shadcn-vue.com/)
- [Vuetify](https://vuetifyjs.com/) 4

Ant Design Vue and shadcn-vue have complete renderer sets in this
repository. The Vuetify packages build on the official
[`@jsonforms/vue-vuetify`](https://www.npmjs.com/package/@jsonforms/vue-vuetify)
renderer set.

## Packages

### Renderer packages

| UI library     | Standard renderers                                                                       | Advanced renderers                                                                                           |
| -------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Ant Design Vue | [`@chobantonov/jsonforms-vue-antdv-renderers`](packages/jsonforms-vue-antdv-renderers)   | [`@chobantonov/jsonforms-vue-antdv-extended-renderers`](packages/jsonforms-vue-antdv-extended-renderers)     |
| shadcn-vue     | [`@chobantonov/jsonforms-vue-shadcn-renderers`](packages/jsonforms-vue-shadcn-renderers) | [`@chobantonov/jsonforms-vue-shadcn-extended-renderers`](packages/jsonforms-vue-shadcn-extended-renderers)   |
| Vuetify        | [`@jsonforms/vue-vuetify`](https://www.npmjs.com/package/@jsonforms/vue-vuetify)         | [`@chobantonov/jsonforms-vue-vuetify-extended-renderers`](packages/jsonforms-vue-vuetify-extended-renderers) |

The advanced packages add renderer support for actions, data providers, file
and duration values, Monaco editors, null values, split layouts, templates,
and slots. The Vuetify package also includes an AG Grid array renderer.
For direct Vue JSON Forms integration with Vuetify, import
`vuetifyRenderersWithExtensions` from the advanced package. This registry
includes the upstream renderers and replaces the mixed control tester with the
local implementation for nullable and other union schemas.

[`@chobantonov/jsonforms-vue-extended-renderers`](packages/jsonforms-vue-extended-renderers)
contains the shared components, composition utilities, localization helpers,
and web-component utilities used by the UI-library-specific advanced packages.

[`@chobantonov/jsonforms-vue-renderer-common`](packages/jsonforms-vue-renderer-common)
contains headless behavior used by standard and advanced renderers. Styled
renderer packages own the UI-library controls and their presentation.

### Web components

Each UI library has a standalone package that bundles its standard and
advanced renderers into a custom element.

| Package                                                                                          | Custom element            |
| ------------------------------------------------------------------------------------------------ | ------------------------- |
| [`@chobantonov/jsonforms-vue-antdv-webcomponent`](packages/jsonforms-vue-antdv-webcomponent)     | `<jsonforms-vue-antdv>`   |
| [`@chobantonov/jsonforms-vue-shadcn-webcomponent`](packages/jsonforms-vue-shadcn-webcomponent)   | `<jsonforms-vue-shadcn>`  |
| [`@chobantonov/jsonforms-vue-vuetify-webcomponent`](packages/jsonforms-vue-vuetify-webcomponent) | `<jsonforms-vue-vuetify>` |

The package READMEs document their attributes, JavaScript properties, events,
slots, and styling hooks.

Import a package's main browser entry to register its default tag. For a
custom tag or shared defaults, use its `/define` entry, which defines no tags
until you call the registration function.

```ts
import { registerJsonFormsVuetify } from '@chobantonov/jsonforms-vue-vuetify-webcomponent/define';

registerJsonFormsVuetify('checkout-form', {
  defaults: { locale: 'en', readonly: false },
});
```

Ant Design Vue and shadcn-vue expose `registerJsonFormsAntdv` and
`registerJsonFormsShadcn` through their own `/define` entries. Each tag keeps
its first registration. Instance properties and attributes override the defaults
as whole values. Assigning `undefined` to a property or removing its attribute
restores the default. Plain objects and arrays are copied per instance, and
functions and service instances keep their identity.

Listen for `validity-change` to gate submission on schema errors, additional
errors, pending edits, and participating asynchronous validation. Attach the
listener before adding the custom element to receive its initial state. It provides
one `JsonFormsValidityEvent` in `event.detail[0]`, with `current`, `pending`,
`valid`, `errors` (schema errors), and `additionalErrors` (host and renderer
errors). The event also fires when a draft or extra error changes without a
data edit. `NoValidation` reports `current: false` and `valid: false`.
Direct Vue hosts using `ResolvedJsonForms` receive the object through
`@validity-change`. Keep listening to `change` for committed data.

Ordinary text and multiline fields support `separateReadonlyFromDisabled`
in all three families. They stay focusable when readonly and reject queued
edits if permissions change before the edit commits. Separate readonly
presentation is unsupported as a family-wide capability.

### Demos

The three applications under [`apps`](apps) exercise the standard renderers,
advanced renderers, and web components against the same collection of schemas
and UI schemas:

- [`jsonforms-vue-antdv-demo`](apps/jsonforms-vue-antdv-demo)
- [`jsonforms-vue-shadcn-demo`](apps/jsonforms-vue-shadcn-demo)
- [`jsonforms-vue-vuetify-demo`](apps/jsonforms-vue-vuetify-demo)

The [Vue Pages shell](apps/jsonforms-vue-pages-shell) lets you choose among
these renderers from one landing page.

They share examples, localization, Monaco setup, and demo components through
[`@chobantonov/jsonforms-vue-demo-common`](packages/jsonforms-vue-demo-common).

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

## Using a renderer set

Install the standard package for the chosen UI library, along with the peer
dependencies declared in its `package.json`. Install the corresponding
advanced package only when those renderers are needed. For direct Vue hosts,
install `@chobantonov/jsonforms-vue-extended-renderers` to import the shared
layout and presentation stylesheet.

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
import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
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

The workspace uses [Vite+](https://viteplus.dev/) and pnpm. Use the Node version
in [`.node-version`](.node-version) and the pnpm version in `package.json`.

```sh
pnpm install
pnpm build
```

Run `pnpm pages:preview` to build and serve the combined renderer selector.
Use `pnpm build:pages` to build the site into
`apps/jsonforms-vue-pages-shell/dist/`.

Run an individual demo with:

```sh
pnpm example:antdv:dev
pnpm example:shadcn:dev
pnpm example:vuetify:dev
```

To rebuild one renderer family while developing, run its library watcher in
one terminal and its demo in another:

```sh
pnpm watch:antdv:libs
pnpm example:antdv:dev
```

Use `shadcn` or `vuetify` in place of `antdv` to run the corresponding watcher and demo.

Web-component development servers use the `wc:<library>:dev` scripts:

```sh
pnpm wc:antdv:dev
pnpm wc:shadcn:dev
pnpm wc:vuetify:dev
```

### Workspace commands

| Command                      | Purpose                                                                   |
| ---------------------------- | ------------------------------------------------------------------------- |
| `pnpm build`                 | Build every workspace package and application that defines a build script |
| `pnpm build:libs`            | Build the publishable renderer and web-component packages                 |
| `pnpm test`                  | Run tests in every workspace package that defines them                    |
| `pnpm type-check`            | Check TypeScript and Vue SFC types                                        |
| `pnpm format`                | Format workspace sources with Vite+                                       |
| `pnpm check`                 | Check formatting, lint, and Vue types                                     |
| `pnpm test:coverage`         | Collect coverage from the renderer package tests                          |
| `pnpm test:demos`            | Exercise the built demos in direct Vue and web-component modes            |
| `pnpm test:coverage:browser` | Run demo and standalone Chromium checks and add browser line hits         |
| `pnpm fallow:report`         | Write the Fallow workspace report                                         |
| `pnpm fallow:audit`          | Audit findings introduced since the base revision                         |
| `pnpm test:release`          | Check public package membership and the release configuration             |
| `pnpm test:consumer`         | Check packed declarations and ESM and CJS browser apps                    |
| `pnpm release:pack`          | Build and validate local npm tarballs                                     |
| `pnpm clean`                 | Remove generated output across the workspace                              |
| `pnpm demo-common:watch`     | Watch the shared demo package                                             |

Each demo also has `example:<library>:build` and
`example:<library>:preview` commands. Each web component has corresponding
`wc:<library>:build` and `wc:<library>:preview` commands.

Run `pnpm release:pack` before `pnpm test:consumer`. The consumer check uses
an isolated directory with packages extracted from their tarballs. It checks
TypeScript declarations for all public packages and uses the Vite browser
bundler to test both module formats for the renderer packages. The shadcn-vue
fixture uses the generated UI alias documented above. The release workflow
runs the declaration check before publishing.

## Releases

Add a Changeset for public package changes using `pnpm changeset`. The public
packages release together through a GitHub release pull request. See the
[release guide](.changeset/README.md) for the local rehearsal workflow and
[TODO.md](TODO.md) for the migration and verification status.

## Specification and coverage

The workspace uses the published JSON Forms Extended Spec 1.2.0 as its
conformance target. The shared demo catalog includes the spec's original
**Numeric Controls**, **String Controls**, **Password Control**, **File Control**, **Temporal Controls**, **Mixed Control**,
**Additional Properties**, **Property Pagination**, **Tuple Control**, **Layout Sizing**,
**Conditional Fields**, and **Recursive tree** fixtures. All three renderer families use the
same schemas, UI schemas, data, and translations. `pnpm test:coverage` reports package
coverage under `coverage/`. To collect combined line coverage locally, run
`pnpm build`, `pnpm test:coverage`, and `pnpm test:coverage:browser` with
Playwright Chromium installed. The browser suite exercises JSON Inference,
Monaco Editor, Table Row Details, Combinators, Mixed Control, Recursive
tree, Recursive object, and Split Layout in both host modes and includes demo line hits. Mixed Control compares branch feedback in
two editors bound to the same value. Set `validateActiveBranch: false` in a
control’s options to use document validation alone for that editor.
The combined LCOV and browser line hits are under `coverage/combined/`.
Function and branch figures come from the package
suite. See [TODO.md](TODO.md) for the per-family spec audit and coverage.

Translation catalogs can use named placeholders such as `{limit}` in validation
messages. The shared translator reads the value from the JSON Forms AJV error
context and resolves missing catalog keys through the language and English
catalogs. Direct Vue integrations can import `createTranslator` from
`@chobantonov/jsonforms-vue-extended-renderers/i18n`. Catalogs support scalar
values and dotted paths, including the `${name}` placeholder spelling.
With the built-in validator, changing the locale refreshes existing validation
messages without revalidating the form. Authored `errorMessage` text uses the
`error.errorMessage.<message>` catalog key and falls back to the authored text.

Embedded Monaco editors follow their own form's light or dark mode. Vuetify
also applies the selected theme's editor, gutter, and widget colors. The
low-level Vuetify editor can opt into Monaco's global mode with `useGlobalTheme`.
The Vuetify web component accepts live palette changes through the
`vuetifyOptions` property or the JSON `vuetify-options` attribute. `mode="system"`
follows the browser's color preference. When `mode` is omitted, Vuetify uses
the options' `color-schema` setting. The deprecated `dark` attribute still takes
precedence when supplied.
An unavailable theme name falls back to the built-in light or dark palette
for the active mode. Set `vuetifyOptions.date.adapter` before mounting to use a
custom adapter constructor, an adapter instance, or the built-in `"dayjs"` option.
When the host provides a Monaco worker, the form uses that configuration.
The editor uses the field label for its accessible name. When the label is
hidden, it uses `editor.ariaLabel` from the form's translation catalog.
Vuetify maximizes the existing editor and restores it with Escape, preserving
the model and any uncommitted draft.
Use `options.format: "code"` for a string field to open Monaco. A language can
come from a root-data path in `:language` or a fixed `language` option, with
plaintext as the default. Language changes keep the editor model and the
field's schema validation.
All three renderer families accept `options.monaco` for fixed `rows`,
`autoGrow` with `minRows` and `maxRows`, standalone editor `options`, and
`initActions`. Vuetify also accepts its existing `vuetify.v-monaco-editor`
options. The portable settings take precedence when both bags set the same
option.
Set `options.propagateErrors` on a code control or
`config.jsonformsExtended.propagateErrors` on the form to publish a single
summary of Monaco language errors per editor. A control can override the form
setting with `false`. Warnings stay in the editor. The web components already
provide the form-owned error store. Direct Vue hosts can use
`provideAdditionalErrors` in the parent of `<JsonForms>`. Bind the returned
`additionalErrors` and wrapped middleware to the form, and use
`withAdditionalErrors` when forwarding the change event.

The Vue `DataProvider` extension loads remote options for child controls with
`options.variant: "data-provider-select"`. The provider URL can reference
`data`, `context`, and `config`. `item-value` and `item-text` templates can map
response rows to stored strings and display labels. The provider refreshes
when its URL changes and preserves the current form value. An enum on the
field continues to validate the selected value. External choice
providers are outside the portable JSON Forms Extended Spec 1.2.0 contract.

The **Spec · Categorization** demo includes tabs, steppers, and accordions in
all three renderer families. Use `options.initial` to select a named Category.
Accordion headers toggle one section at a time and allow every section to be
closed. Stepper navigation follows visible categories. Conditional field changes
update the active category while preserving retained editors.

The **Spec · Color Control** demo shows the shared Vue color profile. Select
it with schema `format: "color"` or UI `options.format: "color"`. Set
`colorSaveFormat` to `hex`, `hex3`, `rgb`, or `hsb`. The picker and textbox use
that format for edits, and incoming values remain unchanged until edited.
Three-digit hex refuses transparent edits. Set `colorTextEntry: false` to
show the picker on its own. The same options apply to color table cells.

Ordinary text fields and text table cells measure `maxLength` in Unicode code
points when restriction is enabled. Existing overlength values remain editable
so users can shorten them. An active input-method composition blocks actions
that read form data.
An `anyOf` with a free string branch and string enum choices offers the enum
values as suggestions. Clearing uses the ordinary text editor's behavior and
discards queued input and unfinished composition.

String controls accept a mask pattern or an array of alternative patterns. The
default tokens are `#` for an ASCII digit, `@` for an ASCII letter, and `*` for
either. Custom token patterns use JavaScript regular expressions in Unicode
mode. Falsy entries remove tokens from the renderer token map.
`tokensReplace: false` also enables Maska's default token definitions.

A mask formats the field's display. It stores the value without the literals
unless `returnMaskedValue: true` is set. Completed edits can store partial
values and validation still applies to the stored string. The input caret
crosses a separator when deleting through it. A single pattern supplies the
fallback placeholder. Clearing follows the ordinary string control's policy.
Imported values the mask cannot represent stay visible until edited.

Password controls accept schema `format: "password"` or UI
`options.format: "password"`. The reveal and clear buttons are separate.
One-time codes use character boxes when `variant: "otp"` is set and the schema
supplies both length bounds. Partial codes stay strings and validate as entered.
Table cells use a compact masked input.

Dropdowns, radios, and table cells compare enum and constant choices by JSON
content. Reloading an object with its keys in a different order keeps the
choice selected. Selecting a choice stores its original JSON value. Radio
groups wrap horizontally by default and stack with `options.vertical: true`.
When a radio group has no local setting, it uses
`config.jsonformsExtended.radio.vertical`. Checkbox groups use the local
setting and ignore the form-wide radio default. Arrays of unique finite choices
use checkboxes by default and enforce `minItems` and `maxItems` while
`restrict` is enabled. Set `options.variant: "multi-select"` to show the
same choices in a compact dropdown. Its edits keep the order and JSON types
of the existing selections, including imported values the schema no longer
offers, until an occurrence is removed.
Choice dropdowns and table cells are non-searchable by default in all three
families. Set `options.autocomplete: true` to search displayed labels. An explicit
`false` takes precedence over form config. Searching keeps the stored choice
until another option is selected. The **Spec · Choice Controls** demo shows both
radio layouts, searchable dropdowns, and composite choices. Finite-choice
dropdowns, radio groups, and choice cells expose a localized clear action on
hover or keyboard focus. The action returns focus to the editor and is
available for selections such as zero, false, and a permitted empty string.
Set `options.clearable: false` to hide it. Use
`options.format: "cards"` to render an enum, constant choice, or schema branch
as a card. Cards keep their radio keyboard behavior and can display translated
text and permitted images. Selected cards expose a localized clear action on
hover or keyboard focus. Branch details appear below the cards. Clearing a
branch follows the same confirmation policy as switching and keeps enclosing
properties available for editing.

**Spec · Array
Choices** shows multi-selects, checkboxes, and `options.variant: "chips"`. Chips
take strings from a finite choice list or accept text that the user commits
with Enter or Add. Repeated tokens remain separate where the schema permits
them, and each token can show its own validation message. In checkbox groups
and multi-selects, item errors identify the affected selection. An imported
value remains visible until the user removes it.
Checkbox groups, compact multi-selects, and chips can clear the whole array in
one action. The localized button appears on hover or keyboard focus and clears
to `[]`. A positive `minItems` hides the button while `restrict` is enabled.
With `restrict: false`, clearing remains available and the form reports the
`minItems` error. Set `options.clearable: false` to hide the clear-all button
while retaining individual removal.

Use `options.markup: "markdown"` on a Label to render formatted text.
The basic profile includes inline formatting, links, and lists. The extended
profile also includes headings, tables, blockquotes, and code blocks.
Markdown images and raw HTML each require host opt-in. Links and images use
the shared URL policy, and blocked links keep their labels visible.
The **Spec · Label Markup** and **Spec · Presentation** demos cover these
behaviors. Custom elements emit `ui-diagnostic` for unsupported or disabled
markup and blocked URLs. In a Vue app, provide a handler with `UIDiagnosticKey`.

The **Spec · Label Interpolation** demo uses CEL for translated Labels.
Set `options.interpolate` to evaluate placeholders from declared
`options.textParams`. Set `config.jsonformsExtended.dynamicValues.enabled`
to let parameter expressions read form, row, configuration, and host values.
Supply host values through the custom element's `interpolationContext` property
or through `LabelInterpolationContextKey` in a Vue app. The formatter uses the
active form locale. Set `options.textParamSpans` or its
`config.jsonformsExtended.markup.textParamSpans` default to add
`data-text-param` attributes for named substitutions.
`dateTime(value)` formats an RFC 3339 string or CEL timestamp in the
viewer's time zone. Invalid date-time expressions emit a Label diagnostic.

Use `options.part: "summary prominent"` to expose a layout slot as
`[data-part~="summary"]` or `[data-part~="prominent"]` to host styles. The
attribute belongs to the existing parent slot, including for a nested
layout or a registered custom renderer. This includes the item slots in
Ant Design Vue and shadcn-vue Groups and in Vuetify Group cards. In a custom
element, style these attributes inside the shadow root.

The **Spec · Container Validation Indicator** demo shows localized error markers
on Groups, tabs, steps, and collection toolbars. Opt in with
`options.showValidationIndicator` or `config.jsonformsExtended.showValidationIndicator`.
Use `showValidationIndicatorCount` to display a count. Markers include errors in
hidden descendants and inactive panels. They follow the schema validation mode
and continue to show host-supplied errors. Expandable arrays and ListWithDetail
use each item's detail layout for local indicator options. Hiding the collection
toolbar marker leaves item feedback and the collection's own error messages
available.

The **Spec · Templates and Slots** demo uses the same named UI-schema
registry in all three renderer families. A Template uses the first exact
registry name match. Named caller children fill matching slots, and an
unfilled slot uses its first fallback child. Nested templates reuse the
caller's data path. The form emits UI diagnostics for missing names,
duplicate names, and cycles. The shared Ractive layout keeps existing
controls mounted when form data changes or another occurrence of a slot appears.

The **Spec · Conditional Fields** demo shows active fields in generated object
details, authored details, and direct layouts. Set `options.conditionalFields`
on the owning layout or object control to override the form default at
`config.jsonformsExtended.conditionalFields`. Inactive fields keep their data
and their names remain reserved in the additional-properties editor. Validation
continues to use the authored schema. The **Spec · Conditional Template Slots**
demo shows how an inactive field leaves its authored slot empty, including when
the slot declares fallback content.

When embedding `JsonForms` directly, pass your renderer registry through
`withConditionalFields` from
`@chobantonov/jsonforms-vue-extended-renderers` to enable ownership on ordinary
layout renderers and isolate UI schema rule predicates from the live model.
Rules can evaluate defaults or transformations on their copy of the data.
Ordinary form validation still applies these keywords to the form data.
In schema-based rules, `/#` refers to the current form schema. A pointer such
as `/#/$defs/status` selects a schema fragment. Each form resolves this alias
independently, including forms that use the same Ajv instance.

A rule authored as a serialized `condition.validate` function expression
requires `config.jsonformsExtended.security.allowScriptEvaluation: true`.
Use this setting for trusted UI schemas. The predicate must return a boolean
synchronously. Blocked or failed predicates emit a `ui-diagnostic` event from
the web component and keep guarded actions disabled for either rule effect.
Functions supplied directly by application code run without the opt-in.

The same opt-in enables inline Button scripts. A configured `action` takes
precedence over `script` and emits `button.actionAndScript` when both are
declared. A blocked script disables its button and emits
`script.evaluationDisabled`. Set `options.fullWidth: true` to fill the
button's layout cell.

The same opt-in applies to `dynamicDefaults` entries that use the `dynamic`
function provider. Date, time, and browser query defaults remain available
without script permission. For direct `<JsonForms>` hosts using the shared
validator, pass `withValidatorPolicy(() => config.value)` as middleware so
permission follows the current form. Pass an existing middleware as its second
argument when needed.

The **Spec · Group Layout** demo shows cover, header, and footer placement.
Assign a region with a direct Group child's `slot` property. The first
assignment owns the region, and later assignments stay in the body. In a
collapsible Group, the cover and heading stay visible while the body and footer
collapse. The footer language buttons demonstrate how authored content can
handle actions independently of the disclosure control.

A collapsible Group takes the first boolean from `options.collapsed`,
`config.jsonformsExtended.group.collapsed`, and
`config.jsonformsExtended.collapsed`, in that order. A change to the resolved
boolean updates the open state. Other edits preserve a manual toggle.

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

The **Spec · Template Languages** demo shows the portable Ractive profile,
host defaults, and unsupported-language diagnostics. A `TemplateLayout`
uses its explicit `lang`, then `config.jsonformsExtended.defaultTemplateLang`,
then Ractive. The legacy top-level `defaultTemplateLang` remains a fallback
for hosts that omit the namespaced setting.

The Ractive and Vue profiles execute trusted template source. Enable them
with `config.jsonformsExtended.security.allowScriptEvaluation: true`.
Ractive provides partials and template expressions. Vue adds native Vue
directives, event expressions, and registered components. Both profiles
can render raw markup and call host functions. Delegate form edits to JSON
Forms slots and controls so validation, restrictions, and readonly state
apply. Ractive disables automatic two-way binding. The Vue `data` binding
is read-only.

Template child names are literal, including `__proto__`, `constructor`, and
names containing dots, brackets, or template delimiters. Vue exposes those
names through `$slots`. Known inactive children render no content and keep
their addresses until their branch becomes active again.

Both engines apply `config.jsonformsExtended.security.urlPolicy` to rendered
URL attributes. A blocked attribute is removed while its text, delegated
controls, and draft state stay in place. The check runs after the engine writes
the DOM, so a resource request can start at insertion. Template source still
requires the host's trust. Relaxing the policy restores an attribute it now
allows when the template and form data are unchanged. Form data changes discard
saved URL values, so a removed binding cannot come back from an earlier edit.

The **Spec · Table Summaries** demo shows Label summaries in Vue tables.
Author a Label in `options.cells[field].summary` and use `item` to read the
source row and `data` to read the form root, subject to the same Label access
gate. A column with `scope: "#"` in `options.columnDefs` binds to the source
row. An explicit `detail` adds a separate edit button. AG Grid uses the
resolved summary text for its default sorting and text filtering.

The **Spec · Table Columns** demo shows portable column order and sizing.
Use `options.columnDefs` to select fields and set initial `width`, `minWidth`,
and `maxWidth` in CSS pixels. Drag the header handle or use the arrow keys,
Home, and End to resize. Widths persist while editing or paging through the
mounted table. An explicit empty list leaves the row actions available.
The Vuetify demo also shows how `options.agGridOptions.columnDefs` replaces
the portable list and defines grouped headers, computed values, or native
cell renderers. Matching fields retain their JSON Forms editor by default.

The **Spec · Table Row Details** demo opens an item-relative form with
`options.rowDetail.detail`. Dialogs stage the whole row until Apply and
discard drafts on Cancel. If the host moves the same row, the draft follows it
and focus returns to that row’s Edit details action. If a replacement leaves the
target ambiguous, Apply is disabled and closing returns focus to the table.
Side and bottom panels edit immediately and can start collapsed. Panel
selection follows the source row and is independent of AG Grid's deletion
checkboxes. On narrow screens, side panels stack below the table. Shadcn-vue
uses Reka UI for the resizable panes and restores their size when reopened.
A row editor uses its own `rowDetail.dialog` geometry, and a composite cell
uses `cells[field].dialog`. When dragging is enabled, focus the dialog title
and use the arrow keys to move it. The resize handle also accepts arrow keys.
The dialog and its action tooltips follow the active theme.

Composite table cells keep preview text selectable and give Edit its own button.
The separate Remove button follows `clearable` and the deletion confirmation
policy. Set `showTypeIndicator` in `cells[field]` or top-level `config` to show
the object or array marker. Generated descriptions such as “Empty object”
and “City not specified” are localized and use italic text.

Composite cell dialogs support `showEmptyButton` and `showRemoveButton` in
`cells[field]` or top-level `config`. Clear keeps an empty object or array.
Remove unsets a property where the collection allows it. Both actions use
the deletion confirmation policy and take effect on Apply. Use
`emptyLabel`, `removeLabel`, `okLabel` and `cancelLabel` for custom labels or
translation keys.
Nested Apply updates the enclosing draft. Apply in the outer dialog commits
the result. If the root schema changes during editing, reopen the dialog to
edit against the new schema.

The **Spec · Array Controls** demo shows the same collapse toggle in tables,
expandable arrays, ListWithDetail, and Vuetify AG Grid. Set
`options.collapsible` to enable the toggle and `options.collapsed` to start
closed. Collapse leaves the actions and validation visible and preserves the
mounted body. In expandable arrays, the same initial setting applies
independently to item expansion. Tables and AG Grid can open the panel and
navigate to the first invalid item from the validation notice.
In Vuetify, `options.variant: "ag-grid"` also selects the grid for finite
choices and unrestricted items. Unrestricted values open the mixed editor
from the row's edit action.

The **Spec · Collection Pagination** demo uses the shared table footer.
Set `options.pagination` to `false`, `true`, or an object with `pageSize`
and `pageSizeOptions`. The whole element setting overrides
`config.jsonformsExtended.array.pagination`. Tables and AG Grid default to
five rows per page. AG Grid can override enablement, size and choices
independently through `agGridOptions` and uses the same footer.
When an AG Grid column filter or quick filter would hide a newly added
row, Add clears those filters to reveal it.

Number and integer controls and ordinary table cells keep incomplete input in the editor and commit
finite numbers whose decimal digits survive conversion to JavaScript `Number`.
Integral entries are limited to `Number.MIN_SAFE_INTEGER` through
`Number.MAX_SAFE_INTEGER`. The demos and web components apply schema bounds by
default. When using the renderers with upstream `<JsonForms>` directly, pass
`:config="{ restrict: true }"` to use the same default. Setting `restrict: false`
allows out-of-range numbers to reach JSON Forms validation.

When a mixed field offers Integer and Number, changing the editor preserves an
existing numeric value. Selecting Integer for a fractional value shows a local
error while the Number branch can still validate the stored value. Mixed-type
confirmation uses `options.confirmation.typeChange`, then the mixed renderer
policy and the default in `config.jsonformsExtended.confirmation`. The default
behavior asks for confirmation before discarding a nonempty object or array.
Selecting Null stores JSON null. The Clear action removes an object property
and is unavailable for array positions.

Text, multiline, masked text, number and integer, password, single-select, date,
time, date-time, duration, and text-entry color fields support
`options.startAdornment` and `options.endAdornment`. Use a string for literal
text or use `kind: "text"` and `kind: "icon"` objects, individually or in an
ordered array. Localize an object through its `i18n` prefix. A tooltip opens on
focus or hover and closes with Escape. The **Spec · Input Adornments** demo
shows how these options compose with each library's native picker and clear
actions. Cron fields also support both adornment edges.

The cron control accepts six fields with seconds first. Select it with a string
schema using `format: "cron"` or a UI schema using `options.format: "cron"`.
The picker starts with a repeat period and stages changes until Apply unless
`options.showActions` is false. Its raw expression field preserves aliases
and advanced day selectors. The Vue validator factories register `cron`. When
supplying your own Ajv instance, register it with `ajv.addFormat('cron', isCron)`
using `isCron` from the shared extended renderer package. The **Spec · Cron
Control** demo shows both selection routes and invalid dialect examples.

Boolean checkboxes and switches preserve unanswered, false, and invalid
values. The switch reads as off for an unanswered or invalid value and has
a description for that state. Clearing a boolean property removes it.
Dynamic keys and primitive array positions retain a boolean value when
cleared. Null-only controls and cells distinguish a stored `null` from an
absent property and an invalid value. The **Spec · Boolean Controls** and
**Spec · Null Control** demos show these states with their local feedback.

Ant Design Vue, shadcn-vue, and Vuetify use the shared mixed tree. The detail
editor stays open while search or primitive visibility hides the selected row. Removing
an earlier array item adjusts the selected descendant's path. Mixed-tree Rename
uses the same name rules as the additional-properties editor and refreshes the
value control for the new name. The tree uses the owning object's declared
properties, matching patterns, and referenced `allOf` constraints for the
selected editor and property actions. An isolated editor handles exact
property names such as `"a.b"` and empty keys, with the same configuration
and validation context for local references. It honors required properties,
minimum property counts, and inherited read-only settings.
Clearing a selected dynamic string keeps its key and stores an empty string.
Clearing a selected number with a retained key or array position leaves an
empty draft while the last committed number stays in the data. Delete is the
action that removes a dynamic key or array item.
When the host replaces the item at the selected array position, the tree
discards queued edits for that item. A retained item and editors outside that
detail keep their pending edits.
In narrow form containers, shadcn-vue and Vuetify stack the tree above the
detail editor. The splitter is available when the panes fit side by side.
Set `options.structuredLayout: "nested"` to edit the selected type through
the regular renderers. The same mode can be set globally through
`config.jsonformsExtended.mixed.structuredLayout`. Type-specific detail
layouts apply in the nested editor and in the tree's root detail pane.

Set `options.structuredLayout: "code"` to edit a mixed value in Monaco,
including scalars and JSON null. The same mode can be set through the global
mixed layout option. The extended renderer registry enables this mode. Each editor validates against its section schema with access to local
references from the form. Invalid JSON stays in the editor and preserves the
last parsed value. Custom elements report the syntax error and block form
buttons while the draft is invalid. Direct integrations should connect the
additional-error store to their host and use those errors when submitting.

Additional-property editors preserve property names exactly. Enable
`allowEmptyPropertyNames` to add or rename to a blank name when the schema permits
it. Dotted and empty names are edited at the root of their own value editor.
Rename preserves the value and reevaluates the applicable patterns. When
multiple patterns match, the editor applies their constraints together. Add and
remove count declared and dynamic keys together for `minProperties` and
`maxProperties`. Removal uses the `additionalProperties` confirmation policy
in `config.jsonformsExtended.confirmation`. The additional-property footer opens
pages with validation errors and focuses the first affected row. Rename moves
focus to the renamed row. Use `options.additionalProperties.pagination` per
control or `config.jsonformsExtended.additionalProperties.pagination` for the
form. Pager labels use the same `collection.*` translation keys as React and
Svelte.

Positional arrays use the tuple renderer. Uniform fixed-length arrays opt in
with `options.variant: "tuple"`. Each position uses its own schema, and an edit
to a later position can initialize preceding positions from supported defaults.
Trailing items can be paginated and removed independently of the fixed prefix.
An inline `options.detail` layout can group or reorder positions using scopes
like `#/items/0` or `#/prefixItems/0`. A position omitted from the layout
stays in the data and its validation errors appear at the tuple boundary.
Complex positions show a summary and open a private draft through their Edit
button. The position's UI-schema registry supplies detail and summary where
configured. Each renderer family uses its own dialog and action buttons.
Apply commits the draft once and Cancel discards it. Direct registrations of
the shared tuple renderer use a native dialog.
The web components and demos select draft 2020-12 when the root schema declares
`"$schema": "https://json-schema.org/draft/2020-12/schema"`. Schemas without
that declaration use draft-07. The elements accept a caller-supplied validator
through their JavaScript `ajv` property. For direct `<JsonForms>` integrations,
use `createAjv(undefined, undefined, 'draft-2020-12')` or supply your own
2020-12-compatible validator.

The web components and demos render recursive references through nested `$id`
resources and `$anchor` fragments. Register referenced external schemas with
`ajv.addSchema()` and pass that Ajv instance to the element before setting its
schema. The element resolves references from the supplied validator and reports
missing resources without making network requests. Set the JavaScript `schemaUrl`
property to an absolute URL when the root schema needs a base URI for relative
references. The **Nested schema resources** demo shows editing and validating a
finite recursive branch.

A Button action or script flushes registered text edits before reading the form.
An unresolved numeric draft keeps the action from running until the value is
corrected or cleared. The pending-edit state belongs to the JSON Forms instance,
so a separate form can still run its own actions. To implement a custom command
inside a form, call `usePendingEdits()` during component setup and await its
`resolve()` method in the command handler. It returns whether the edits settled.

Duration fields accept ISO strings through text and picker editing. Picker
quantities can exceed clock bounds, so 90 minutes can be stored as `PT90M`.
Incomplete text stays local and blocks form actions until corrected or cleared.
An unchanged picker preserves values such as `P0W` and `PT0090M`.
Use `showActions: false` to commit picker edits immediately. The **Duration**
demo includes staged, immediate, and table-cell editors. The localized clear
button appears on hover or keyboard focus. Clearing discards incomplete text,
closes an open picker with its staged edits, and returns focus to the input.

Date pickers apply inclusive and exclusive schema bounds at calendar-day
precision. Literal date bounds and absolute or relative `$data` pointers
are supported in Ant Design Vue, shadcn-vue, and Vuetify. With `restrict: false`,
calendar selections go through normal schema validation. Date, time, and
date-time fields and table cells keep impossible typed entries as local
drafts until corrected or cleared. Their text editors keep input-method
composition local and block actions that read form data while composition is
active. Replacing the containing row discards the previous row's draft.
Vuetify applies its temporal masks to completed edits. Incomplete masked
text stays in the editor and blocks actions until corrected or cleared.
Date, time, and date-time controls and table cells expose a localized clear
button on hover or keyboard focus. Clearing returns focus to the input and
preserves required-field validation. Set `options.clearable: false` to hide
the button on an editable field.

Time picker bounds use wall-clock values. Explicit clock columns retain
second precision, and the default picker follows the display format.
Date-time picker bounds compare
complete instants when the bounds include offsets. Both intersect all
applicable limits and resolve date and time values referenced by `$data`.
Use `options.views` to select clock columns for time and date-time pickers.
For example, `["minutes"]` exposes minutes and retains the stored hours and
seconds. For date and date-time pickers, `options.views` also accepts
`year`, `month`, and `day`. The picker opens at the finest calendar view
requested, and a date-time selection preserves the stored clock. The save
format still determines the serialized value.
Vuetify year and month views honor `allowedDates` and schema bounds. If the
current day is unavailable in the selected period, the picker chooses the
nearest allowed day and uses the earlier date when two days are equally close.
All three date-time pickers keep an ineligible selection local, explain the
range restriction, and disable confirmation until the user corrects it.
In Ant Design Vue date, time, and date-time pickers, `showActions: true`
stages selections for confirmation or cancellation. With `showActions: false`
or when the option is omitted, eligible selections commit immediately.
Vuetify date-time fields and cells in immediate mode retain an out-of-range
selection in the picker, apply the selected day’s clock bounds, and commit
after the time is corrected.

Single-file controls participate in that same check while the browser reads a
file. Clear or picker cancellation removes the attachment and prevents an old
read from restoring it. An explicit UI Schema option `format: "file"` selects
the picker for string schemas, including `format: "uri"` fields that store the
complete data URI. File size checks use the original byte count.
Homogeneous arrays of file strings use the same picker. A batch appends in
selection order after every file is read. The picker shows each attachment with
a Remove action and offers Clear all when the configured minimum allows it.
Item schemas can use `$ref`. For table cells with URI-formatted items, set
`options.cells.<property>.format: "file"` on the array control.
The **File Control** demo includes single and multiple attachment examples.
Vuetify AG Grid can search embedded filenames in file columns. Encodings
that omit the filename contribute empty search text.

With `restrict: false`, a committed file-size error joins the demo or web
component's validation results. Clearing or replacing that file retracts its
error and preserves any host-supplied errors. Direct Vue hosts can use
`provideAdditionalErrors()` in setup and pass its `additionalErrors` and wrapped
middleware to upstream `<JsonForms>`. Use its `withAdditionalErrors()` method
when forwarding the change event to include the merged validation results.

## Presentation and layout extensions

All Vue demos include **Presentation Renderers**, **Horizontal Layout Sizing**,
**Collapsible Groups**, and **Split Layout**. **Spec · Layout Sizing** loads the
published fixture shared with Svelte and React.
The shared extended renderer package exports `SpacerRenderer`, `ImageViewRenderer`,
and `SeparatorRenderer`; every themed extended registry includes them.

- `Spacer`: top-level `size` accepts CSS lengths or numeric pixels and defaults
  to 32 px. It sets the width in a portable row and the height in a portable
  column or when used on its own.
- `ImageView`: `options.src` and `options.alt`; responsive image sizing, no image for a missing source.
- `Separator`: a horizontal rule. All presentation elements honor visibility rules.
- `Group` opts into collapse with `options.collapsible: true`. The collapse default
  follows the precedence described in the Group Layout demo. Set
  `showDataIndicator: true` to mark meaningful bound descendant data, including false and
  zero. Collapsing preserves mounted controls.
  Ant Design Vue uses Collapse, and Vuetify uses expansion panels.
- `HorizontalLayout`: set `options.layout.span`, `weight`, `width`, or min/max
  constraints on each child. Fixed width takes precedence over span and weight.
  Auto children share the remaining width, and hidden children release their
  space. Set `gridColumns`, `gap`, `wrap`, and `minItemWidth` on the row or in
  `config.jsonformsExtended.layoutDefaults`. Rows default to 16 columns, a 16 px
  gap, and wrapping disabled. Migrate numeric child `options.columns` to
  `options.layout.span`, and set `wrap: true` to opt into wrapping. Native
  family layout options apply to rows that use those options alone. Vuetify
  requires its extended registry.
- `VerticalLayout`: use child `options.layout.height` for a fixed height and
  `options.layout.weight` to distribute space above each child's natural
  height when the column has a definite height. Columns use a 16 px default
  gap, honor explicit zero, and support child widths and min/max constraints.
  A span in a column produces an authoring diagnostic. Vuetify preserves its
  native grid when only native layout options apply.
- For split panes, set `options.variant: "splitter"` on a horizontal or vertical
  layout. Panes start at their authored dimensions or share the remaining
  space by weight. A span falls back to Auto, and wrapping produces an
  authoring diagnostic. Vertical splitters default to `20rem` and accept
  `height` and `minHeight` overrides. Pointer and keyboard resizing update local pane sizes.
  Set `resizable: false` for stationary dividers. Vuetify retains its native
  renderer for the legacy `SplitLayout` element.

UI-schema options override form configuration defaults. The Ant Design Vue month/year
picker also selects the appropriate picker mode from `dateSaveFormat`, so a selection
commits without requiring a day selection.

## License

[MIT](LICENSE)
