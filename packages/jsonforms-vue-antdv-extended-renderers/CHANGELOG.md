# @chobantonov/jsonforms-vue-antdv-extended-renderers

## 2.0.0

### Major Changes

- 9732878: Use the shared `MarkupLabelRenderer` across the Vue renderer families. Migrate legacy Lodash labels from `options.template` to `options.interpolate` with CEL `textParams`. Use the top-level `i18n` key for translated labels.
- 7ee1768: Resolve TemplateLayout languages from the authored language, the form default, and the portable Ractive fallback. Report unsupported languages, disabled evaluation, and Vue compiler failures separately. Executable Ractive and Vue layouts require the host to set `config.jsonformsExtended.security.allowScriptEvaluation` to true for trusted templates.

### Minor Changes

- 7ee1768: Support conditional field presentation in Vue and Ractive template layouts. Preserve authored slot addresses, omit inactive controls and their fallbacks, and keep validation on the original schema.
  
  Discover active fields in generated object details and reserve conditional names in the additional-properties editor. Keep the original schema available to whole-value editors. Preserve retained editor focus and selection in Vuetify vertical layouts and groups when a conditional sibling disappears.
- 7ee1768: Add input adornments to date, time, date-time, duration, and text-entry color controls while preserving native picker and clear actions.
- 7ee1768: Size portable splitter panes from their authored fixed dimensions, weights, and constraints. Apply the layout gap around separators, remove hidden panes before sizing, and support constrained pointer and keyboard resizing. A splitter with `resizable: false` keeps its visual dividers without interactive handles. The Vuetify-specific `SplitLayout` still uses its native renderer.
- 7ee1768: Distinguish absent, null, false, and invalid values in boolean and null-only controls and cells. Add null-only cell renderers and localized presence feedback.
- 2468119: Support `options.variant: "ag-grid"` in Ant Design Vue and shadcn-vue with their own pagination, toolbar actions, dialogs, and theme colors. All three Vue families share AG Grid loading, cell editing, row details, and collection rules.
  
  Keep the Clear value action keyboard-reachable from text, numeric, checkbox, and switch editors inside a grid cell.
- 7ee1768: Add the six-field cron control and validator, including staged picker edits, literal expression editing, and input adornments.
- 3a0d9c6: Add signature capture and schema-aware editing of unencoded JSON strings to the
  Ant Design Vue, shadcn-vue, and Vuetify extended renderer sets. Honor child
  layout sizing within Groups.

### Patch Changes

- 7ee1768: Require explicit permission for inline Button scripts. Buttons without an action or script dispatch their stable name, or an empty action name for unnamed buttons. Report denied scripts as `script.evaluationDisabled` and report conflicting declarations as `button.actionAndScript`. Apply `options.fullWidth` within the Button's existing layout cell. Vuetify AG Grid bulk deletion uses the configured confirmation policy.
- 7ee1768: Use a shared single-file read lifecycle. Clear and picker cancellation
  invalidate pending reads, and Button actions cannot consume the form while an
  attachment is being read. Support explicitly selected URI file pickers, explicit accept filters,
  and size limits measured in file bytes before encoding.
- 7ee1768: Resolve queued text edits before running a Button action and keep unresolved
  numeric input local until it is corrected. Cancel queued writes when the
  editor is disposed, changes target, or loses permission to edit.
- 7ee1768: Select the draft 2020-12 validator when the root schema declares it, including
  for positional tuples with `prefixItems`. Allow hosts to install and replace
  a caller-supplied Ajv instance through the web component's JavaScript property.
- 7ee1768: Support file arrays and file editors in tables. Append successful batches in
  chooser order, apply per-file encoding and byte limits, and enforce attachment
  counts and uniqueness. Register the spec File Control example in all demos.
- 7ee1768: Support whole-value Monaco editing for mixed controls in code layout. Keep
  invalid JSON drafts local, publish a scoped syntax error, and block form
  actions until the JSON parses. Associate each model with its own section
  schema and retain references to the original form.
- 7ee1768: Name Monaco’s focusable input from the field label, with a translated fallback. Preserve the Vuetify editor instance and its draft when maximizing and restoring with Escape. Announce load and initialization failures accessibly.
- 7ee1768: Open Monaco in plaintext mode for code fields without a language. Share fixed and data-driven language resolution across the Vue renderer families, and display a committed JSON null as `null`.
- 7ee1768: Support opt-in reporting of Monaco language errors in Vue forms. Publish one summary per editor and retract it when the editor is disabled for publication, changes its subject, or unmounts. Keep warnings within Monaco and preserve host-supplied errors.
- 7ee1768: Apply portable Monaco rows, auto-grow bounds, editor options, and initialization actions in Vuetify. Measure editor height from Monaco's line height and padding in all three Vue renderer families. Wait for language services to register initialization actions, and abandon pending actions when the user edits or the model changes.
- 7ee1768: Share named Template and Slot rendering across the Vue renderer families. Support named registry entries without ranked testers, resolve literal slot names through own keys, and report missing, duplicate, or recursive template references.
  
  Keep existing Ractive controls mounted and focused when unrelated form data changes or another occurrence of a slot is shown.
- 7ee1768: Share collection panel state and diagnostics through the headless Vue renderer package. Render the array panel toggle and error-reveal action with the selected UI library's buttons. Use library buttons for attachment removal and compact file feedback.
  
  Move shared standard-renderer behavior into the common package, including
  password options, mixed values, groups, collections, and choice cards. Keep
  the existing exports available from the extended package. Use UI-library
  surfaces and actions for choice cards.
  
  Move one-of branch selection into renderer common and use each renderer
  family’s own field, select, tabs, and dialog. Let portable layouts and group
  regions receive layout primitives and disclosure buttons from the renderer
  family.
- 7ee1768: Publish generated TypeScript declarations for Vue renderer packages and
  custom elements. Expose the Vuetify extended stylesheet through the package
  exports alongside its ESM and CommonJS entries.
- 7ee1768: Support the portable color profile in Vue controls and table cells. Select it through the schema or UI schema, save edits in the configured format, and preserve transparency where the format supports it. Keep incomplete text in a local draft and use the same parser for schema validation and the picker.
- 7ee1768: Use one `DataProvider` renderer across the Vue families. Refresh remote choices when the URL changes, cancel superseded requests, and show request failures without clearing the selected form value. Update the Vuetify select bindings so choosing and clearing a value updates the form.
- 7ee1768: Use the same duration editor rules in Ant Design Vue, shadcn-vue, and Vuetify
  controls and table cells. Preserve untouched values, accept exact duration
  quantities beyond clock bounds, and keep invalid drafts local. Support staged
  and immediate picker actions and explicit duration presentation in the UI schema.
- 7ee1768: Make clearing free-text `anyOf` suggestions cancel pending input and restore focus. Duration fields and cells now expose the clear action on hover or keyboard focus, and clearing discards staged picker edits.
- 7ee1768: Expose a validity-change event on all Vue web components and resolved Vue forms so hosts can observe pending edits, schema errors, and additional errors independently of data changes.
  
  Keep shadcn-vue text and multiline fields focusable when readonly if `separateReadonlyFromDisabled` is enabled.
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [549a689]
- Updated dependencies [bbaa73f]
- Updated dependencies [d82ab8e]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [13ec122]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [6607d40]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [667a7ba]
- Updated dependencies [7ee1768]
- Updated dependencies [d65ad34]
- Updated dependencies [f34b312]
- Updated dependencies [1a6540f]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [c3322d2]
- Updated dependencies [fa7e42c]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [c8fc705]
- Updated dependencies [7ee1768]
- Updated dependencies [334f14c]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [346e4cd]
- Updated dependencies [7ee1768]
- Updated dependencies [5e8c434]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [8619b78]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [44607b2]
- Updated dependencies [7ee1768]
- Updated dependencies [f9514f9]
- Updated dependencies [b16fdf5]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [3d3ece5]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [3a2400d]
- Updated dependencies [2bc47e0]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [f49c347]
- Updated dependencies [63801ad]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [115d9d0]
- Updated dependencies [cf8a1f7]
- Updated dependencies [7ee1768]
- Updated dependencies [b7367a4]
- Updated dependencies [a86706e]
- Updated dependencies [e221568]
- Updated dependencies [9029f8c]
- Updated dependencies [5274818]
- Updated dependencies [6add610]
- Updated dependencies [8eb32f0]
- Updated dependencies [cf9ccc4]
- Updated dependencies [641c161]
- Updated dependencies [5b24b78]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7751059]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [9732878]
- Updated dependencies [7ee1768]
- Updated dependencies [e93dc6b]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [2468119]
- Updated dependencies [a941f93]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [9965dee]
- Updated dependencies [b11439d]
- Updated dependencies [5e4ed8f]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [2468119]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [d8b99b3]
- Updated dependencies [382646e]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [3a0d9c6]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
  - @chobantonov/jsonforms-vue-antdv-renderers@2.0.0
  - @chobantonov/jsonforms-vue-extended-renderers@2.0.0
