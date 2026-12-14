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

## Observe form validity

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

The same opt-in applies to `dynamicDefaults` entries that use the `dynamic`
function provider. Date, time, and browser query defaults remain available
without script permission. For direct `<JsonForms>` hosts using the shared
validator, pass `withValidatorPolicy(() => config.value)` as middleware so
permission follows the current form. Pass an existing middleware as its second
argument when needed.

### Computed default timing

The Vue validator registers providers per Ajv instance. `date`, `time`, and
`datetime` accept an ISO duration offset, `op: "subtract"` or `"substract"`,
and a Day.js `format`. Date and time providers, including `dateUnit`, capture
their clock value when Ajv compiles the schema. `searchParams` reads the current
browser URL when validation initializes a missing field. It checks the query
before the hash query and preserves explicitly empty parameters. A missing
parameter leaves the field absent. Existing values survive URL changes.
