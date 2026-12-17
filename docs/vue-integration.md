# Vue and Web Component integration

Choose a renderer family from the [package table](../README.md#packages). The package guides cover peer dependencies, styles, and Web Component APIs.

## Use a renderer set in Vue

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

The shadcn-vue renderer uses components owned by the consuming application.
Install the required UI components and configure the `@jsonforms-vue-shadcn-ui/*` alias.
[shadcn-vue setup](../packages/jsonforms-vue-shadcn-renderers/README.md)

## Vuetify registry

Install the extended package alongside the upstream Vuetify renderer set.
Use the extended registry for the local mixed control, advanced controls,
and AG Grid array renderer.

```ts
import {
  vuetifyExtendedCells,
  vuetifyRenderersWithExtensions,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import 'vuetify/styles';
import '@chobantonov/jsonforms-vue-vuetify-extended-renderers/lib/jsonforms-vue-vuetify-extended.css';
import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
```

Register Vuetify with the Vue app and pass `vuetifyRenderersWithExtensions`
and `vuetifyExtendedCells` to `<JsonForms>`.
[Vuetify demo plugin](../apps/jsonforms-vue-vuetify-demo/src/plugins/vuetify.ts)

## Register a Web Component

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

All three web components accept `mode="light"`, `mode="dark"`, and
`mode="system"`. System mode follows the document that contains the element,
including after the element moves to another document. The host's CSS
`color-scheme` follows the resolved theme. The legacy `dark`
property still overrides the selected mode. A bare `dark` attribute enables dark
mode, and `dark="false"` forces light mode. Use
`rtl` as a bare attribute or set the property to `true` to enable right-to-left
layout. Set `rtl` to `false` for left-to-right layout. Removing the attribute
restores the tag’s default.

Pass `uischemas` and `additionalErrors` as array properties or JSON array
attributes. Invalid JSON and non-array values are treated as empty arrays.
For string data that looks like JSON, use `JSON.stringify(value)` when assigning
the `data` property or setting the `data` attribute. For example,
`element.data = JSON.stringify('null')` keeps the text `null`, and
`element.data = null` supplies a JSON null value.

## Observe form validity

The `change`, `validity-change`, `handle-action`, and `ui-diagnostic` events
bubble from the form element and cross enclosing Shadow DOM boundaries. Listen
on the element or an ancestor. Each event supplies its payload in `event.detail[0]`.

Listen for `validity-change` to gate submission on schema errors, additional
errors, pending edits, and participating asynchronous validation. Attach the
listener before adding the custom element to receive its initial state. It provides
one `JsonFormsValidityEvent` in `event.detail[0]`, with `current`, `pending`,
`valid`, `errors` (schema errors), and `additionalErrors` (host and renderer
errors). The event also fires when a draft or extra error changes without a
data edit. `NoValidation` reports `current: false` and `valid: false`.
Direct Vue hosts using `ResolvedJsonForms` receive the object through
`@validity-change`. Keep listening to `change` for committed data.

When `enableFilterErrorsBeforeTouch` is on, inline controls suppress the
keywords in `filterErrorKeywordsBeforeTouch` until blur. An omitted or empty
list suppresses all inline error text until blur. Rebinding a control to a
different path resets touch state. Schema errors and additional errors still
contribute to validity and collection summaries.

Ordinary text and multiline fields support `separateReadonlyFromDisabled`
in all three families. They stay focusable when readonly and reject queued
edits if permissions change before the edit commits. Text and numeric table
cells likewise stay focusable for inspection and reject edits, including
keyboard stepping in numeric cells. Ant Design Vue and shadcn-vue render
read-only dropdown and autocomplete values in a focusable text input, including
in tables. Vuetify uses its native read-only choice fields. Multi-select fields
likewise stay focusable and show all stored selections in order, including
duplicates and imported values outside the available choices. Read-only chip
fields expose a focusable token list with validation messages. The field
discards uncommitted entry text when it becomes read-only. Read-only color
fields keep their literal stored value available for inspection. Picker-only
colors display it alongside the swatch, and an open picker closes when editing
permission is revoked. Date, time, and date-time fields stay focusable and
prevent both typed and picker edits. Read-only file controls expose focusable
filenames and keep the stored attachments if editing permission is revoked
during a file read. Cron and duration pickers close without applying their
draft when editing permission is revoked and return focus to the read-only
text field. Read-only code editors stay focusable for navigation and selection.
Vuetify discards queued code edits when editing permission is revoked.
Read-only sliders keep their current value and range available on the focusable
thumb. Checkboxes, radio groups, switches, and null controls stay focusable
while read-only and reject activation. Checkbox groups keep imported values
and their validation feedback visible. Separate readonly presentation is
unsupported as a family-wide capability.

A Button action or script flushes registered text edits before reading the form.
An unresolved numeric draft keeps the action from running until the value is
corrected or cleared. The pending-edit state belongs to the JSON Forms instance,
so a separate form can still run its own actions. To implement a custom command
inside a form, call `usePendingEdits()` during component setup and await its
`resolve()` method in the command handler. It returns whether the edits settled.

## Translations

Translation catalogs can use named placeholders such as `{limit}` in validation
messages. The shared translator reads the value from the JSON Forms AJV error
context and resolves missing catalog keys through the language and English
catalogs. Direct Vue integrations can import `createTranslator` from
`@chobantonov/jsonforms-vue-extended-renderers/i18n`. Catalogs support scalar
values and dotted paths, including the `${name}` placeholder spelling.
With the built-in validator, changing the locale refreshes existing validation
messages without revalidating the form. Authored `errorMessage` text uses the
`error.errorMessage.<message>` catalog key and falls back to the authored text.

## JSON Schema dialects and references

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

The renderer supports lexical `$ref` resolution. Dynamically scoped
`$dynamicRef` and `$recursiveRef` produce an alert in the demos and web
components and preserve the host data. A scoped reference inside a
`contentSchema` disables schema assistance for the embedded JSON editor while
leaving its source editable.

## Script permissions and form actions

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

Button colors use the renderer family's native variants and theme where available.
Native Button options may change its appearance or disable it. The renderer
ignores options that would make the command navigate, submit an enclosing form,
or change its element type.
An icon-only Button gets its accessible name and title from the action or element
name. Vuetify accepts its native icon identifiers and displays authored glyphs
such as `◐` as text.

Handle a Button command by assigning `callback` synchronously on the
`handle-action` payload. Web Component listeners receive that payload as
`event.detail[0]`. The form awaits the callback, which may return a promise.
The built-in host reports a command without a callback as
`action.unhandled` once per action name until a callback is supplied. This
diagnostic is separate from form validation.

The same opt-in applies to `dynamicDefaults` entries that use the `dynamic`
function provider. Date, time, and browser query defaults remain available
without script permission. For direct `<JsonForms>` hosts using the shared
validator, pass `withValidatorPolicy(() => config.value)` as middleware so
permission follows the current form. Pass an existing middleware as its second
argument when needed.

### Computed default timing

The Vue validator registers providers per Ajv instance. `date`, `time`, and
`datetime` accept an ISO duration offset, `op: "subtract"` or `"substract"`,
and a Day.js `format`. Date and time providers, including `dateUnit`, read the
clock when validation initializes a missing value, unless an explicit date was
supplied. `searchParams` reads the current browser URL at the same point. It
checks the query before the hash query and preserves explicitly empty parameters.
A missing parameter leaves the field absent. Existing values survive URL changes.

Computed defaults run before property counts, required keys, and property value
constraints on the same object schema. The first validation result therefore
describes the initialized object, including any constraint a default fails.

String transformations run in authored order. The same validation pass checks
the normalized property against its `const` or `enum` constraint.
