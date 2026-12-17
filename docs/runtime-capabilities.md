# Runtime capabilities

Ant Design Vue, shadcn-vue, and Vuetify consume JSON Forms Extended Spec
1.3.0. The tables below cover the base and extended registries together. The
Web Components and demos use those registries. The capability evidence records
individual interactions and outstanding checks. [Registry setup](vue-integration.md) ·
[Capability evidence](../TODO.md#renderer-capability-evidence)

| Area                    | Available in all three families                                                                                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout and presentation | Horizontal and vertical layouts, Group, tabbed and stepper Categorization, accordion, split panes, Label, Link, ImageView, Spacer, and Separator.                                                         |
| Composition             | Named Templates and Slots, conditional fields, mixed values, recursive trees, and additional-property editing. Ractive is the default template profile. Vue templates are an additional host integration. |
| Controls and formats    | Text, multiline, masks, password and OTP, numbers, sliders, boolean and null, finite choices, chips, date and time, color, duration, cron, files, PNG signature capture, and Monaco code editing.         |
| Collections             | Ordinary tables, AG Grid, expandable arrays, ListWithDetail, fixed tuple positions, trailing tuple items, and row details.                                                                                |
| Form runtime            | Localized validation, pending edits and validity, readonly and disabled permissions, Button actions, opt-in script evaluation, and URL policy.                                                            |

See the feature guides for portable options, defaults, and the handling of
values that fall outside each control's domain. [Controls and collections](renderer-features.md) ·
[Layouts and templates](layouts-and-templates.md)

## UI schema capabilities

The combined registries recognize these element types across all three families.

| Use                   | Element types                                                                |
| --------------------- | ---------------------------------------------------------------------------- |
| Data and collections  | `Control`, `ListWithDetail`                                                  |
| Layout and navigation | `HorizontalLayout`, `VerticalLayout`, `Group`, `Categorization`, `Category`  |
| Content and actions   | `Label`, `Link`, `ImageView`, `Spacer`, `Separator`, `Button`                |
| Reusable presentation | `TemplateLayout`, `Template`, `Slot`                                         |
| Host-provided choices | `DataProvider`, with `Control` and `options.variant: "data-provider-select"` |

Use `options.variant: "chips"` or `"multi-select"` on eligible array Controls,
and `"stepper"` or `"accordion"` on a Categorization. The default
Categorization uses tabs. The layout extensions provide `"splitter"` for
horizontal and vertical layouts. Collection extensions include `"ag-grid"`
for eligible arrays and `"tuple"` for positional arrays. Choice search is off
by default and can be enabled with `options.autocomplete: true`.

## Renderer selection

An applicable renderer with a higher tester rank wins. Rank matters when more
than one tester matches. The table lists common competing entries. The linked
registries contain the predicates and ranks for the remaining entries.

| Entry                 | Ant Design Vue                                                        | shadcn-vue                                | Vuetify with extensions                                                            |
| --------------------- | --------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| Group                 | 2                                                                     | 2                                         | 3                                                                                  |
| Eligible slider       | 4                                                                     | 4                                         | 5                                                                                  |
| Ordinary array table  | 3 by default, 5 when explicitly requested                             | 3 by default, 5 when explicitly requested | 4 for applicable flat arrays, 6 when explicitly requested or configured with cells |
| Explicit AG Grid      | 7 for eligible arrays                                                 | 7 for eligible arrays                     | 7 for eligible arrays                                                              |
| File control          | 4 for a single file, 7 for file arrays                                | 4 for a single file, 7 for file arrays    | 4 for a single file, 7 for file arrays                                             |
| Signature             | 8 for an eligible string with `format: "signature"` in its UI options | 8                                         | 8                                                                                  |
| Date, date-time, time | 2                                                                     | 2                                         | 3                                                                                  |
| Password              | 4                                                                     | 4                                         | 4                                                                                  |
| Color                 | 2                                                                     | 2                                         | 2                                                                                  |

For ordinary string controls, `date`, `date-time`, `time`, `password`, and
`color` can be selected through the schema's `format` or the UI schema's
`options.format`. When those five formats compete, the full default registry
selects password first, then date, date-time, time, and color. Equal ranks
follow registry order. The selected editor leaves schema validation in place.
Date, date-time, and time require a resolved string schema in controls and
table cells. An incompatible UI format leaves selection to the field's other
applicable testers, such as the numeric editor for an integer.

The base and extended entry points define the registry order. Vuetify also
combines its local entries with the upstream JSON Forms registry. [Ant Design Vue base](../packages/jsonforms-vue-antdv-renderers/src/index.ts) ·
[Ant Design Vue extensions](../packages/jsonforms-vue-antdv-extended-renderers/src/index.ts) ·
[shadcn-vue base](../packages/jsonforms-vue-shadcn-renderers/src/index.ts) ·
[shadcn-vue extensions](../packages/jsonforms-vue-shadcn-extended-renderers/src/index.ts) ·
[Vuetify registry](../packages/jsonforms-vue-vuetify-extended-renderers/src/index.ts)

## Library options

Use portable options for cross-family forms. The component-specific options
live under `options.antdv` (alias `antd`), `options.shadcn` (alias
`shadcnVue`), and `options.vuetify`. Component names and prop values come
from the selected adapter. Form permissions still govern mutations. See the
component examples in the [feature guide](renderer-features.md).

## Validation, references, and limits

- The demos and Web Components select the built-in Ajv validator for draft-07 or
  for a root that explicitly declares draft 2020-12. A direct Vue app can
  configure the validator itself.
- Lexical reference resolution supports local pointers, nested identifiers,
  anchors, and resources registered with the supplied validator. The Web
  Components report missing resources and leave network loading to the host.
- `unevaluatedProperties` and `unevaluatedItems` contribute validator feedback.
  Control selection and collection mutations follow the renderer's supported
  schema and UI options.
- Dynamically scoped `$dynamicRef` and `$recursiveRef` have an in-form
  unsupported-reference presentation. Experimental UI-schema `$dynamic` overlays
  are outside the static 1.3.0 contract and are currently unsupported.
- Separate readonly presentation is verified for the controls named in the
  integration guide. The library may use its disabled presentation elsewhere.
- This repository provides examples and JSON editors. Graphical schema
  authoring is a separate capability.

[Validator setup, reference behavior, and readonly controls](vue-integration.md) ·
[Demo workspace](demo-examples.md)

## Verify behavior

Use the full registry in the demo or Web Component that will host the form.
The Chromium harness uses the published spec fixtures and can run only the
affected feature. The collection-removal check replays `pending-delete` and
flushes registered edits after the host shifts the surviving item into the
same path. [Focused checks](linting-and-formatting.md) ·
[Collection removal browser cases](../scripts/test/array-panel.mjs)
