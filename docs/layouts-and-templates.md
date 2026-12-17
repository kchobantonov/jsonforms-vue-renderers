# Layouts and templates

The extended registries include shared layout and presentation renderers. The demos show how each Vue UI library presents the same UI schema.

## Presentation and layout sizing

All Vue demos include **Presentation Renderers**, **Horizontal Layout Sizing**,
**Collapsible Groups**, and **Split Layout**. **Spec: Layout sizing** loads the
published fixture shared with Svelte and React.
The shared extended renderer package exports `SpacerRenderer`, `ImageViewRenderer`,
and `SeparatorRenderer`. Every themed extended registry includes them.
UI Schema options override form configuration defaults.

- Set the top-level `size` on a `Spacer`. It accepts CSS lengths or numeric pixels and defaults
  to 32 px. It sets the width in a portable row and the height in a portable
  column or when used on its own. Use `size: 0` for zero intrinsic space or pair
  it with `options.layout.weight` to fill a share of the remaining space. Surrounding
  layout gaps still apply.
- Set a top-level `src` or `scope` and provide `alt` on an `ImageView`. The image
  fits its container when its source passes the URL policy. A scoped schema must
  admit strings. Set `alt: ""` for a decorative image. A blocked or failed
  image shows an alert in place. Clearing the bound source removes the image quietly.
- A `Link` with an empty or blocked `href` renders its label as plain text.
  Use an explicit `i18n` prefix to translate the label. Links with `target: "_blank"`
  preserve authored `rel` tokens except `opener` and ensure `noopener noreferrer`.
- `Separator` is horizontal by default. Use `options.vertical: true` to divide
  a row with a usable height. All presentation elements honor visibility rules.
- `Group` opts into collapse with `options.collapsible: true`. The collapse default
  follows the precedence described in the Group Layout demo. Set
  `showDataIndicator: true` to mark meaningful bound descendant data, including false and
  zero. Collapsing preserves mounted controls.
  Ant Design Vue uses Collapse, and Vuetify uses expansion panels.
- In `HorizontalLayout`, set `options.layout.span`, `weight`, `width`, or min/max
  constraints on each child. Fixed width takes precedence over span and weight.
  Auto children share the remaining width, and hidden children release their
  space. Set `gridColumns`, `gap`, `wrap`, and `minItemWidth` on the row or in
  `config.jsonformsExtended.layoutDefaults`. Rows default to 16 columns, a 16 px
  gap, and wrapping disabled. Migrate numeric child `options.columns` to
  `options.layout.span`, and set `wrap: true` to opt into wrapping. Native
  family layout options apply to rows that use those options alone. Vuetify
  requires its extended registry.
- In `VerticalLayout`, use child `options.layout.height` for a fixed height and
  `options.layout.weight` to distribute space above each child's natural
  height when the column has a definite height. Columns use a 16 px default
  gap, honor explicit zero, and support child widths and min/max constraints.
  A span in a column produces an authoring diagnostic. Vuetify preserves its
  native grid when only native layout options apply.
- For split panes, set `options.variant: "splitter"` on a horizontal or vertical
  layout. Panes start at their authored dimensions or share the remaining
  space by weight. A span falls back to Auto, and wrapping produces an
  authoring diagnostic. Vertical splitters default to `20rem` and accept
  `height` and `minHeight` overrides. Vertical Auto panes keep their natural
  height, and weighted panes divide the height left over after content and gaps.
  shadcn-vue uses Reka UI for horizontal percentage panes and the shared
  splitter where sizing depends on content, fixed lengths, or constraints.
  The choice follows authored pane sizes, so hiding a conditional pane keeps
  the splitter and its remaining editors mounted.
  Pointer and keyboard resizing update local pane sizes. The shared splitter
  keeps a resized pair while its panes stay adjacent, including through label
  updates. Changing authored sizing resets the local override.
  Set `resizable: false` for stationary dividers. Vuetify retains its native
  renderer for the legacy `SplitLayout` element.

## Groups and categories

The **Spec: Categorization: tabs, stepper, accordion** demo includes tabs, steppers, and accordions in
all three renderer families. Use `options.initial` to select a named Category.
Accordion headers toggle one section at a time and allow every section to be
closed. Stepper navigation follows visible categories. Conditional field changes
update the active category while preserving retained editors.

The **Spec: Group layout** demo shows cover, header, and footer placement.
Assign a region with a direct Group child's `slot` property. The first
assignment owns the region, and later assignments stay in the body. In a
collapsible Group, the cover and heading stay visible while the body and footer
collapse. The footer language buttons demonstrate how authored content can
handle actions independently of the disclosure control.

A collapsible Group takes the first boolean from `options.collapsed`,
`config.jsonformsExtended.group.collapsed`, and
`config.jsonformsExtended.collapsed`, in that order. A change to the resolved
boolean updates the open state. Other edits preserve a manual toggle.

## Labels and styling hooks

Use `options.markup: "markdown"` on a Label to render formatted text.
The basic profile includes inline formatting, links, and lists. The extended
profile also includes headings, tables, blockquotes, and code blocks.
Markdown images and raw HTML each require host opt-in. Links and images use
the shared URL policy, and blocked links keep their labels visible.
The **Spec: Markup labels** and **Spec: Presentation elements** demos cover these
behaviors. Custom elements emit `ui-diagnostic` for unsupported or disabled
markup and blocked URLs. In a Vue app, provide a handler with `UIDiagnosticKey`.

The **Spec: Label interpolation** demo uses `MarkupLabelRenderer` for
translated Labels, following the same CEL interpolation contract as React
and Svelte.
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

To migrate a legacy `TemplateLabelRenderer` label, replace
`options.template: true` with `options.interpolate: true`. Replace
`{{ data.name }}` with `{name}` and set `options.textParams.name` to `"{data.name}"`.
For translated labels, use the top-level `i18n` key and update translated
messages to use the same placeholders.

Use `options.part: "summary prominent"` to expose a layout slot as
`[data-part~="summary"]` or `[data-part~="prominent"]` to host styles. The
attribute belongs to the existing parent slot, including for a nested
layout or a registered custom renderer. This includes the item slots in
Ant Design Vue and shadcn-vue Groups and in Vuetify Group cards. In a custom
element, style these attributes inside the shadow root.

## Container validation

The **Spec: Container validation indicator** demo shows localized error markers
on Groups, tabs, steps, and collection toolbars. Opt in with
`options.showValidationIndicator` or `config.jsonformsExtended.showValidationIndicator`.
Use `showValidationIndicatorCount` to display a count. Markers include errors in
hidden descendants and inactive panels. They follow the schema validation mode
and continue to show host-supplied errors. **Show error details** is available
for Groups and in the selected tab, accordion panel, or step. It lists
separate errors with translated field labels and one-based array row numbers.
Tree actions honor child collection and label constraints declared on the
enclosing schema as well as on the selected branch. Configured child and label
property names are literal members, including names that contain dots. A required discriminator
can identify the branch while a descendant is still invalid.
The recursive Tree editor shows error details for the selected node, including
its descendants. Changing the selected node updates the scope of the summary.
Use `recursiveTree.detail` for an inline layout relative to the selected node.
`GENERATE` bypasses registered layouts, while `REGISTERED` tries the registry
before using the normal editor. Detail mode names are case-insensitive.
Expandable arrays and ListWithDetail
use each item's detail layout for local indicator options. Hiding the collection
toolbar marker leaves item feedback and the collection's own error messages
available.

Errors owned by an object itself, such as `minProperties`, appear beside the
title of its Group detail or above the fields in other detail layouts.
Required-property errors stay with the missing field.

A bound object’s Group detail contains both its declared fields and Additional
Properties. Other nested object details use one frame with the resolved
object title, when shown. An empty static layout is omitted for dynamic-only
objects, and a standalone VerticalLayout stays unframed.

## Templates, slots, and conditional fields

The **Spec: Templates and slots: named UI schema reuse** demo uses the same named UI-schema
registry in all three renderer families. A Template uses the first exact
registry name match. Named caller children fill matching slots, and an
unfilled slot uses its first fallback child. Nested templates reuse the
caller's data path. The form emits UI diagnostics for missing names,
duplicate names, and cycles. The shared Ractive layout keeps existing
controls mounted when form data changes or another occurrence of a slot appears.

The **Spec: Conditional fields: generated and authored layouts** demo shows active fields in generated object
details, authored details, and direct layouts. Set `options.conditionalFields`
on the owning layout or object control to override the form default at
`config.jsonformsExtended.conditionalFields`. Inactive fields keep their data
and their names remain reserved in the additional-properties editor. Validation
continues to use the authored schema. The **Spec: Conditional template slots**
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

## Template languages and URL policy

The **Spec: Template layout: string and native profiles** demo shows the portable Ractive profile,
host defaults, and unsupported-language diagnostics. A `TemplateLayout`
uses its explicit `lang`, then `config.jsonformsExtended.defaultTemplateLang`,
then Ractive. The legacy top-level `defaultTemplateLang` remains a fallback
for hosts that omit the namespaced setting.

The Ractive and Vue profiles execute trusted template source. Enable them
with `config.jsonformsExtended.security.allowScriptEvaluation: true`.
The engines load when a permitted template needs them. An unavailable engine
reports `template.engineLoadFailed`. A parse or rendering error reports
`template.renderFailed`.
After a Vue render error, an edit or host data replacement retries the template
with the updated form data.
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
