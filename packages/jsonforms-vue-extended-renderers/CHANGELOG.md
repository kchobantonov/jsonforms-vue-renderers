# @chobantonov/jsonforms-vue-extended-renderers

## 2.0.0

### Major Changes

- 7ee1768: Require the form's `config.jsonformsExtended.security.allowScriptEvaluation` opt-in for the `dynamicDefaults` function provider. Check permission before compiling and before each use of a cached provider. Direct Vue hosts can pass `withValidatorPolicy` as middleware. Date, time, query, and other non-script defaults remain available without the opt-in.
- 9732878: Use the shared `MarkupLabelRenderer` across the Vue renderer families. Migrate legacy Lodash labels from `options.template` to `options.interpolate` with CEL `textParams`. Use the top-level `i18n` key for translated labels.
- 7ee1768: Require `config.jsonformsExtended.security.allowScriptEvaluation: true` for trusted serialized `condition.validate` predicates. Support them in composed rules and registered or inline details, and keep guarded actions disabled when permission is absent or evaluation fails. Application-provided function predicates retain their existing behavior.
- 7ee1768: Resolve the current-form `/#` rule reference in a private context that preserves authored schema IDs and host formats, keywords, and external references. Forms sharing Ajv keep independent rule caches and do not change the host's `/` registration. Direct hosts using `withConditionalFields` no longer need to register a global form alias.
- 7ee1768: Resolve TemplateLayout languages from the authored language, the form default, and the portable Ractive fallback. Report unsupported languages, disabled evaluation, and Vue compiler failures separately. Executable Ractive and Vue layouts require the host to set `config.jsonformsExtended.security.allowScriptEvaluation` to true for trusted templates.

### Minor Changes

- 7ee1768: Add optional outer array collapse while keeping editors mounted. Present direct array errors above the descendant notice and let tables and AG Grid reveal the first invalid row.
- 7ee1768: Paginate ordinary array tables and Vuetify AG Grid using the portable collection settings. Keep edits bound to source rows, expose off-page errors, and reveal newly added rows. Honor native AG Grid pagination overrides in the shared footer.
- 7ee1768: Resolve radio orientation from the field and the scoped radio default. Use checkbox groups for automatic finite unique arrays and preserve JSON value identity when checking or unchecking options. Apply the array size limits while restrict is enabled.
- 7ee1768: Separate selectable composite cell summaries from the Edit and Remove buttons. Localize generated descriptions, honor opt-in type indicators, and apply the shared removal rules in tables and AG Grid. Keep wide shadcn-vue tables inside their scroll region on touch screens.
- 7ee1768: Add opt-in Clear and Remove actions to composite table and AG Grid cell dialogs. Keep both actions in the draft until Apply, honor schema restrictions and confirmation policy, and allow local labels and top-level defaults.
- 7ee1768: Support conditional field presentation in Vue and Ractive template layouts. Preserve authored slot addresses, omit inactive controls and their fallbacks, and keep validation on the original schema.
  
  Discover active fields in generated object details and reserve conditional names in the additional-properties editor. Keep the original schema available to whole-value editors. Preserve retained editor focus and selection in Vuetify vertical layouts and groups when a conditional sibling disappears.
- 7ee1768: Add localized validation indicators for Groups, tabs, steps, and collection toolbars, including hidden descendants and host-supplied errors.
- 7ee1768: Support Group cover, header, and footer regions across Vue renderer families. Preserve authored slot assignments and body editor identity through conditional and rule visibility changes. Keep cover and header content visible during collapse, resolve the Group's accessible name from its visible authored header, and include all bound regions in Group indicators.
- 7ee1768: Support localized start and end adornments on ordinary text, numeric, password, and select fields. Keep adornment content separate from form values and preserve native field actions.
- 7ee1768: Expose authored `options.part` tokens on existing layout slots and split panes. Keep conditional children out of slot sizing until visible. Isolate reserved CEL parameter declarations so other substitutions keep rendering.
- 7ee1768: Add a `/define` browser entry for manual custom-element registration in all three Vue families. Each tag owns its constructor and defaults. Preserve pre-upgrade properties, native slots and events, and the default tag registered by the main entry.
- 7ee1768: Use compact multi-select dropdowns for finite unique arrays. Keep typed choices, existing value order, and imported occurrences while editing. Apply array size limits to selection and removal, including clear actions.
- 7ee1768: Add input adornments to date, time, date-time, duration, and text-entry color controls while preserving native picker and clear actions.
- 7ee1768: Use portable horizontal layout sizing across the Vue renderer families. Set child spans, weights, and fixed widths under `options.layout`, and configure grid columns, gaps, and wrapping on the layout. Migrate numeric child `options.columns` to `options.layout.span` and set `wrap: true` on rows that should wrap. Hidden children release their space while siblings keep their state.
- 7ee1768: Size portable splitter panes from their authored fixed dimensions, weights, and constraints. Apply the layout gap around separators, remove hidden panes before sizing, and support constrained pointer and keyboard resizing. A splitter with `resizable: false` keeps its visual dividers without interactive handles. The Vuetify-specific `SplitLayout` still uses its native renderer.
- 7ee1768: Share portable vertical layout sizing across the three Vue renderer families. Weighted children keep their natural height and share additional space when the column has a definite height. Vertical layouts honor layout gaps, child dimensions, and visibility rules. Vuetify preserves its native grid for explicit Vuetify layout options.
- 7ee1768: Distinguish absent, null, false, and invalid values in boolean and null-only controls and cells. Add null-only cell renderers and localized presence feedback.
- 7ee1768: Make enum and constant-choice dropdowns and cells searchable when autocomplete is enabled. Match translated labels, localize empty results, and preserve the original JSON value until a choice is selected.
- 2468119: Support `options.variant: "ag-grid"` in Ant Design Vue and shadcn-vue with their own pagination, toolbar actions, dialogs, and theme colors. All three Vue families share AG Grid loading, cell editing, row details, and collection rules.
  
  Keep the Clear value action keyboard-reachable from text, numeric, checkbox, and switch editors inside a grid cell.
- 7ee1768: Add the six-field cron control and validator, including staged picker edits, literal expression editing, and input adornments.
- 3a0d9c6: Add signature capture and schema-aware editing of unencoded JSON strings to the
  Ant Design Vue, shadcn-vue, and Vuetify extended renderer sets. Honor child
  layout sizing within Groups.
- 7ee1768: Support the chips variant for free text and finite string arrays. Keep uncommitted text local, remove individual repeated occurrences, preserve imported values, and display validation feedback on the affected token.
- 7ee1768: Add typed choice cards with native radio interaction, safe rich content, branch details, and guarded branch switching. Load the shared card styles inside the Vuetify custom element.
- 7ee1768: Evaluate localized Label text with CEL, support opt-in named substitution spans, and expose the gated host value context through the Vue provider and custom-element property.
- 7ee1768: Render policy-controlled Markdown Labels, Links, and ImageViews across all three families. Expose authoring diagnostics through a Vue injection key and the custom elements. Load the attachment-list styles in Vuetify and preserve grid row identity during immutable file edits.
- 7ee1768: Add accessible column resizing to array tables and preserve native AG Grid column groups, computed columns, and explicit empty column definitions.
- 7ee1768: Render selectable Label summaries for property-bound and row-bound table cells. Limit edit actions and validation feedback to explicit cell details. Use resolved Label text for default AG Grid sorting and filtering.
- 7ee1768: Add whole-row draft dialogs and resizable detail panels for array tables and Vuetify AG Grid. Give composite cell dialogs independent draft and geometry settings.

### Patch Changes

- 7ee1768: Give editable string controls a localized, keyboard-accessible clear button. Clear ordinary, multiline, suggested, and masked text through the same draft handling and return focus to the field.
- 7ee1768: Show validation for the active anyOf or oneOf branch in the editor without changing form validity.
  Honor the global and per-control validation options, keep enclosing fields visible, and support the same branch-change confirmation in oneOf tabs and dropdowns.
- 7ee1768: Require explicit permission for inline Button scripts. Buttons without an action or script dispatch their stable name, or an empty action name for unnamed buttons. Report denied scripts as `script.evaluationDisabled` and report conflicting declarations as `button.actionAndScript`. Apply `options.fullWidth` within the Button's existing layout cell. Vuetify AG Grid bulk deletion uses the configured confirmation policy.
- 7ee1768: Share additional-property editing rules across all three renderer families.
  Preserve literal property names, apply overlapping patterns together, and
  enforce name and count constraints during add, rename, and delete.
- 7ee1768: Show validation errors on other additional-property pages and focus the first
  affected row when opening a page from its error button. Preserve focus on the
  renamed row, and keep page and size controls consistent when an unresolved
  editor draft blocks navigation.
- 549a689: Render allOf enclosing fields and branch forms together across all three Vue adapters. Honor registered combined layouts and explicit detail options while validating the original conjunction.
- bbaa73f: Expose required fields and intersecting property constraints from allOf branches to combined layouts, including constraints contributed by local references.
- d82ab8e: Resolve object-level allOf read-only annotations before rendering child forms, including annotations contributed by local references. Apply the same permissions to generated and combined layouts.
- 7ee1768: Support anonymous root self-references in the default Ajv factories and the three Vue renderer families. An absent recursive child exposes a Create object action. Existing children retain their native fields and local validation.
- 7ee1768: Keep unfinished composition and invalid typed values in Ant Design Vue date,
  time, and date-time editors. Block actions that read form data until the edit
  is resolved, and keep the existing pickers and selection bounds.
- 13ec122: Leave multi-branch anyOf tabs unselected when the value is absent and display the field's validation messages. Prefer a matching branch when existing data is present, and preserve the data when navigating between native tabs.
- 7ee1768: Show localized item-level errors in checkbox groups and multi-selects. Keep imported checkbox values visible and allow removing the affected occurrence within the array's limits.
- 7ee1768: Honor Vuetify's allowedDates in year and month views. Select the nearest eligible date within the chosen period and the schema bounds.
- 7ee1768: Support year and month selection for date and date-time controls across the three renderer families. Coarse date-time selections preserve the stored clock and use the configured save format.
- 7ee1768: Resolve translation keys through regional, language, and English catalogs.
  Substitute validation parameters such as `{limit}` from JSON Forms' AJV error
  context. Catalog placeholders accept scalar values and dotted paths, including
  the existing `${name}` spelling.
  
  If a catalog used JavaScript expressions inside placeholders, supply the
  computed value in the translation context and reference it by name.
- 7ee1768: Treat hour 24 in RFC 3339 date-time expressions as an interpolation error instead of displaying the following day's midnight.
  
  Allow declared Label parameters such as `optional` to coexist with CEL built-ins so they no longer block the rest of the Label's substitutions.
- 7ee1768: Add localized keyboard and pointer clearing to choice cards. Clearing a branch uses the same confirmation and preservation rules as the oneOf dropdown, and branch detection leaves form data untouched.
- 7ee1768: Honor portable clock columns in time and date-time pickers while retaining the save format and hidden time parts. Ant Design Vue date pickers use the requested calendar granularity and save a full date when configured to do so.
- 7ee1768: Apply shared validation indicators to expandable array items and ListWithDetail. Keep collection toolbar suppression independent of item and collection error messages.
- d65ad34: Open a native validation summary with a localized error count when a compact
  object or array cell has multiple eligible errors. Use compact composite cells
  in Vuetify tables when a detail layout is generated.
- f34b312: Open compact cell validation messages by keyboard, click or touch, including
  cells with just one error. Keep an open summary visible when its error count
  changes.
- 1a6540f: Render compatible temporal compositions with one native picker. Intersect allOf date and clock bounds, including live data references, while retaining the full original schema for validation.
- 7ee1768: Preserve cell drafts when a drag starts inside the dialog, and invalidate an open draft when its root schema changes. Draggable details support arrow-key movement, and keyboard resize keeps the same trailing corner as pointer resize. Dialogs and action tooltips follow the active foreground and surface colors in light and dark modes.
- 7ee1768: Cache conditional field discovery by schema and reference-root identity. Data edits still evaluate active conditions and preserve the original schema for validation. Edits that keep the same active branches reuse the presentation schema and its field layout.
- c3322d2: Preserve satisfied `contains` minimums when unchecking, removing, or clearing
  array choices. Keep individual nonmatching choices removable.
- fa7e42c: Protect a satisfied `contains` minimum from restricted tuple and array
  deletion. Preserve deletion of nonmatching values and use the active
  validator's dialect for `minContains`.
- 7ee1768: Use a shared single-file read lifecycle. Clear and picker cancellation
  invalidate pending reads, and Button actions cannot consume the form while an
  attachment is being read. Support explicitly selected URI file pickers, explicit accept filters,
  and size limits measured in file bytes before encoding.
- 7ee1768: Resolve queued text edits before running a Button action and keep unresolved
  numeric input local until it is corrected. Cancel queued writes when the
  editor is disposed, changes target, or loses permission to edit.
- 7ee1768: Apply inclusive, exclusive, and data-dependent calendar bounds consistently
  in the date pickers. Keep impossible typed dates local in shadcn-vue temporal
  editors and in Vuetify date cells so they cannot replace committed values.
- c8fc705: Use the UI library's destructive styling for the Remove icon in composite
  table cells. Keep the cell actions visible on touch and hybrid-input devices.
- 7ee1768: Keep keyboard resizing within the viewport after a detail dialog has been moved. Resize from the bottom-left corner in right-to-left layouts and keep the dialog's right edge fixed during pointer resizing.
- 334f14c: Forward inherited read-only state through nested renderer dispatch while preserving explicit child overrides and form-wide read-only precedence.
- 7ee1768: Select the draft 2020-12 validator when the root schema declares it, including
  for positional tuples with `prefixItems`. Allow hosts to install and replace
  a caller-supplied Ajv instance through the web component's JavaScript property.
- 7ee1768: Support file arrays and file editors in tables. Append successful batches in
  chooser order, apply per-file encoding and byte limits, and enforce attachment
  counts and uniqueness. Register the spec File Control example in all demos.
- 346e4cd: Show the resolved type beside regular single-type editors in mixed-value tree details. Stack the selector and primitive editor in narrow panes and show only the selector for a fixed null value.
  
  Allow Escape to cancel Vuetify mixed-value confirmations while the selector menu is closing.
- 7ee1768: Honor component and form-wide collapse defaults for Groups. Share the option precedence and invalid-value diagnostic with accordion, array, and mixed-value renderers. Preserve manual expansion until the effective collapse option changes. Support Space on Ant Design Vue Group headers.
  
  Render one Vuetify disclosure button per Group. Use the Group title as its accessible name and keep the data indicator as a separate status.
- 5e8c434: Report unsupported portable sizing hints on visible Group children, including
  a grid span in a vertical Group.
- 7ee1768: Support recursive editors within nested schema IDs and anchors. Register external schemas with Ajv and pass it through the web component’s `ajv` property. Web components now report missing references without fetching schema URLs. Validation continues to use the authored schema and its original reference paths.
- 7ee1768: Evaluate UI schema rules on detached form data so defaults, transformations, and function predicates leave the live model intact. Keep Ajv keyword code generation on the same runtime in bundled web components.
- 7ee1768: Compare choice values by JSON content and preserve the original JSON value when an enum or constant choice is selected.
- 7ee1768: Infer schemas from replacement data when the host omits its schema. Keep explicit empty and boolean schemas in place. Infer mixed arrays with alternatives that accept the sample values even when item shapes overlap, and render unrestricted values with the mixed editor.
- 7ee1768: Add a localized clear-all action to checkbox groups, compact multi-selects, and chips. The action is keyboard reachable, restores focus, and keeps selection limits and readonly settings in effect.
- 7ee1768: Add a localized keyboard clear action for finite-choice dropdowns, searchable dropdowns, radio groups, and table cells. Clearing returns focus to the editor and preserves its storage and validation rules, including when zero, false, or an empty string is selected.
- 8619b78: Make the ListWithDetail panes resizable with a keyboard-accessible divider.
  Keep the selected editor mounted and restore the chosen pane proportions after
  the layout stacks in a narrow container.
- 7ee1768: Resolve case-insensitive enum transforms from declared strings and preserve unmatched values for validation.
- 7ee1768: Apply Vuetify's temporal masks after input-method composition. Keep
  unfinished composition and incomplete masked text in the editor and block
  form actions until the draft is corrected or cleared.
- 7ee1768: Support whole-value Monaco editing for mixed controls in code layout. Keep
  invalid JSON drafts local, publish a scoped syntax error, and block form
  actions until the JSON parses. Associate each model with its own section
  schema and retain references to the original form.
- f9514f9: Keep the mixed field's label above its type and value controls and its feedback
  below them. The empty selector uses the full field width, and checked and
  unchecked booleans align with the selector using their native checkbox size.
- 7ee1768: Keep dynamic property keys and array positions when their editors clear a selected mixed-tree value. Empty strings and false booleans are valid clear values. Empty numeric input remains a draft until it can be committed. Deleting a key or array item remains a separate tree action.
- 7ee1768: Resolve mixed-tree property and item editors against referenced `allOf` branches and matching property patterns. Respect declared and required keys, inherited read-only constraints, property names, and collection limits when editing the selected node. Guard isolated clear operations with the same rules as removing a node.
- 3d3ece5: Give mixed-value trees and detail editors their own bounded, keyboard-scrollable viewports. Keep horizontal tree scrolling available next to the visible tree when the detail editor is tall.
- 7ee1768: Keep mixed-tree detail selection while filtering or hiding rows. Rebase
  selection after array deletions, apply confirmation and collection
  restrictions, and edit literal keys through a separate JSON Forms instance.
- 7ee1768: Apply the additional-property name rules to mixed-tree Rename. Preserve the
  value and refresh the editor with all matching patterns when a key changes.
- 3a2400d: Resolve registered mixed-tree detail UI schemas against the selected node's schema
  and instance path, including recursive references and keys containing dots.
- 7ee1768: Cancel pending mixed-tree detail edits when a different array item occupies the selected position. Preserve edits for a retained item and keep unrelated draft fields active. Apply the same guard to literal-key details.
- 7ee1768: Preserve existing values when reselecting a mixed type. Apply the shared
  type-change confirmation policy and prevent clearing array positions. Keep
  numeric constraints and compatible defaults in the delegated schema. The
  Vuetify override now supports unions of primitive types.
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
- b7367a4: Use native Add, Remove, and Clear buttons for chips and native removal buttons
  for imported checkbox choices. Preserve localized names and removal guards.
- a86706e: Use native text and select controls for chip entry while retaining draft
  commits, validation feedback, and focus restoration.
- e221568: Use native Edit and Remove buttons for compact composite cells. Include
  descendant errors even when the collection indicator is hidden. Match Label
  summary validation to whole property names and keep host errors visible in
  NoValidation mode.
- 9029f8c: Use the UI library's Clear, Remove, Cancel, and Apply buttons in composite-cell
  dialogs. Show localized action hints on hover and keyboard focus and use the
  library's destructive style for Remove.
- 5274818: Use native icon buttons for Maximize, Restore, and Close in cell and whole-row
  detail dialogs. Keep the title available for dragging and keyboard movement.
- 6add610: Use the UI library's buttons for whole-row detail triggers, panel visibility
  and dialog actions, including Vuetify's AG Grid row actions.
- 8eb32f0: Use native library confirmation dialogs for deleting trailing tuple items.
  Localize the message, restore focus on dismissal, and invalidate requests
  when the tuple changes. Use the browser dialog for nested browser modals.
- cf9ccc4: Use native Add, Delete, and Edit icon buttons in tuple controls. Preserve
  localized names and keyboard focus when editing fixed and trailing positions.
- 5b24b78: Show a library-native View icon beside nested mixed-value selectors. Open the selected object's or array's regular editor in the existing detail pane and keep its type selector available.
- 7ee1768: Select the mixed editor from the control's bound schema inside a nullable object. Preserve ordinary field renderers and conditional presentation inside these objects. Export `vuetifyRenderersWithExtensions` for direct hosts to use the local mixed editor alongside the other upstream Vuetify renderers.
- 7ee1768: Keep incomplete numeric edits local, detect precision loss, and apply numeric
  bounds without clamping. Add consistent decimal stepping and focus-preserving
  clear actions for Ant Design Vue, shadcn-vue, and Vuetify, including editable
  table cells. Preserve the selected Integer or Number editor when switching
  between those two types, and show feedback for incompatible values. Keep the
  upstream Vuetify slider for eligible sliders.
- 7751059: Reset a remembered oneOf selection when the host replaces its value with an empty object that fits no branch. Share the oneOf content and focus behavior across the native Vue selectors.
- 7ee1768: Publish generated TypeScript declarations for Vue renderer packages and
  custom elements. Expose the Vuetify extended stylesheet through the package
  exports alongside its ESM and CommonJS entries.
- 7ee1768: Support the portable color profile in Vue controls and table cells. Select it through the schema or UI schema, save edits in the configured format, and preserve transparency where the format supports it. Keep incomplete text in a local draft and use the same parser for schema validation and the picker.
- 7ee1768: Use a shared dropdown for default oneOf branch selection. Confirm destructive branch changes and clears, preserve enclosing properties, and leave a cleared selector empty. Detect the fitting branch without writing defaults to form data.
- e93dc6b: Align slider stepping with schema bounds and show the committed value
  separately from provisional thumb positions. Expose range labels, accessible
  value text, a clear action, and a precision diagnostic across the three Vue
  renderer families.
- 7ee1768: Preserve inferred fields and their validation when hosts echo serialized edits. Apply external data replacements after native input updates finish.
- 7ee1768: Publish size validation for a file committed with restriction disabled alongside
  host-provided errors. Clear or replace the attachment to retract its size error.
  Keep errors scoped to the form and the editor that owns them.
- 7ee1768: Keep incomplete time and date-time edits local to Vuetify table cells, and cancel temporal drafts when the host replaces their row. Ant Design Vue date-time cells honor the configured placeholder and autofocus.
- 7ee1768: Add the Categorization accordion variant. Tabs, steppers, and accordions now update their category contents when conditional fields change. Selection supports named initial categories and follows category identity through reordering. Stepper navigation follows visible categories and uses the form locale.
- 7ee1768: Support the Recursive tree presentation for JSON Forms Extended Spec 1.2.0. Keep the native child collection controls and register each node's existing branch layout in the detail pane. Support subtree validation indicators, rename and confirmed node removal, and readonly navigation.
- 7ee1768: Refresh built-in validator errors when the locale changes without validating the form again. Preserve authored error messages, original error paths and keywords, and translation parameters. Correct the reported item limit in Bulgarian draft 2020-12 errors.
- a941f93: Reserve inline space for table-cell validation indicators so showing or
  clearing an error does not resize the active editor or compact summary.
- 7ee1768: Keep the displayed draft and text selection in Vuetify text controls and cells while a debounced edit is pending. Commit the stored value through the existing change pipeline after unrelated form updates.
- 7ee1768: Keep whole-row detail dialog titles and focus attached to the source row when the host reorders the array. Restore focus to the table when a replacement makes the original target ambiguous. Keep AG Grid detail actions available when its cells are refreshed or reused.
- 9965dee: Preserve defaults, descriptions, and read-only annotations in shared scalar and combined allOf layouts. Keep form-wide read-only settings, rules, and explicit options at their established precedence.
- b11439d: Apply exact numeric bounds and common decimal increments from allOf constraints to native numeric editors. Continue to validate anyOf and oneOf alternatives against the original schema.
- 5e4ed8f: Use one native numeric editor for compatible scalar compositions. An intersection of number and integer uses integer entry, while alternatives that allow fractions retain decimal entry and original oneOf or anyOf validation.
- 7ee1768: Apply Monaco palettes to individual editors so a form can change modes without retheming host-owned editors or neighboring forms. Preserve named Vuetify palettes and isolate theme settings per element. Use the shared mode when the deprecated dark attribute is absent.
- 7ee1768: Use Reka UI for shadcn-vue table and row-detail panes. Restore the pane size when details reopen and support keyboard resizing in right-to-left layouts.
- 7ee1768: Use one `DataProvider` renderer across the Vue families. Refresh remote choices when the URL changes, cancel superseded requests, and show request failures without clearing the selected form value. Update the Vuetify select bindings so choosing and clearing a value updates the form.
- 7ee1768: Use shared time and date-time picker bounds with minute and second precision.
  Intersect literal and data-dependent limits, and keep invalid confirmation
  drafts local when the selected date changes.
- 7ee1768: Use the same duration editor rules in Ant Design Vue, shadcn-vue, and Vuetify
  controls and table cells. Preserve untouched values, accept exact duration
  quantities beyond clock bounds, and keep invalid drafts local. Support staged
  and immediate picker actions and explicit duration presentation in the UI schema.
- d8b99b3: Share Group indicators and disclosure behavior across the Vue adapters.
  Use the same native chevron disclosure in ordinary and slotted shadcn-vue Groups.
- 382646e: Share Group child dispatch and preserve styling parts on the immediate child
  slots of collapsible Vuetify Groups.
- 7ee1768: Handle both schema-driven and UI-driven password presentation across all three
  renderer families. Use separate localized reveal and clear actions, mask
  password table cells, and present bounded one-time codes in character boxes.
- 7ee1768: Use a shared string mask adapter for Ant Design Vue, shadcn-vue, and Vuetify.
  Support masked and unmasked storage, alternative patterns, custom tokens, and
  eager and reversed processing. Preserve imported values the mask cannot
  represent until the user edits them.
- 7ee1768: Make clearing free-text `anyOf` suggestions cancel pending input and restore focus. Duration fields and cells now expose the clear action on hover or keyboard focus, and clearing discards staged picker edits.
- 7ee1768: Preserve literal child names in Ractive partials and Vue slots, including names that match JavaScript prototype properties. Keep inactive slots empty and retain draft state in neighboring editors.
- 7ee1768: Apply the live form URL policy to rendered Ractive and Vue template attributes. Tightening the policy removes blocked URLs while preserving the mounted template and delegated draft. Relaxing it restores eligible URLs when form data is unchanged.
- 7ee1768: Keep unfinished composition local in shadcn-vue temporal text inputs and
  Vuetify's unmasked date control and date cells. Finish parsing when composition
  ends. Preserve invalid unmasked drafts for correction and stop form actions
  from reading an unfinished edit.
- 7ee1768: Preserve the original temporal draft when the input mask would drop authored characters. Impossible dates stay available for correction and keep the existing committed value.
- 7ee1768: Apply ordinary text field and table cell length restrictions in Unicode code
  points. Keep text composition local until it finishes and defer form actions
  that read data while composition is in progress.
- 7ee1768: Show summaries for complex tuple positions and edit the selected value in a
  private draft. Apply flushes pending input, Cancel discards changes, and
  optional Clear retains the position. Use registered position details and
  fall back to generated controls when a registry entry refers back to itself.
- 7ee1768: Add tuple rendering for positional arrays and explicitly selected fixed-length
  arrays. Delegate each position to its own schema, initialize supported preceding
  gaps on explicit edits, and support paginated trailing items with guarded
  addition and removal.
- 7ee1768: Use each renderer family's dialog and buttons to edit complex tuple positions.
  Dismissal discards the private draft and returns focus to the edit trigger.
- 7ee1768: Render authored tuple layouts through the normal Vue layout registry. Preserve
  the data index, label, and rule of each positioned field, show diagnostics for
  invalid scopes, and report validation errors for omitted positions at the
  tuple boundary.
- 7ee1768: Initialize schema-formatted dates, times, and date-times when an edit fills a tuple position or appends a trailing item. This follows the same initialization as ordinary arrays.
- 7ee1768: Render unrestricted array items with a whole-value editor when item details are generated. Preserve inline and registered details and the native add, remove, and reorder actions.
- 7ee1768: Render validation-only scalar compositions through one native editor. Keep safe enclosing and intersection bounds, show localized alternative-match messages, and preserve document validation and change errors.
- 7ee1768: Expose a validity-change event on all Vue web components and resolved Vue forms so hosts can observe pending edits, schema errors, and additional errors independently of data changes.
  
  Keep shadcn-vue text and multiline fields focusable when readonly if `separateReadonlyFromDisabled` is enabled.
- 7ee1768: Use the shared mixed-value tree in Vuetify and retain the existing Vuetify
  controls for delegated editors. Honor nested presentation and outer frame
  collapse settings across all three families. Resolve type-specific detail
  layouts relative to the selected value.
- 7ee1768: Use the browser CSS parser to register custom Web Component fonts in the owning document. Preserve form-local selectors, handle supported stylesheet imports, and retain custom faces while another mounted form still uses them.
  
  Resolve nested font stylesheet imports with cycle protection and preserve custom font precedence when bundled fonts finish loading later.
- Updated dependencies [6607d40]
- Updated dependencies [d65ad34]
- Updated dependencies [1a6540f]
- Updated dependencies [c3322d2]
- Updated dependencies [fa7e42c]
- Updated dependencies [5e8c434]
- Updated dependencies [c12eb55]
- Updated dependencies [44607b2]
- Updated dependencies [f9514f9]
- Updated dependencies [b16fdf5]
- Updated dependencies [3a2400d]
- Updated dependencies [2bc47e0]
- Updated dependencies [f49c347]
- Updated dependencies [63801ad]
- Updated dependencies [7ee1768]
- Updated dependencies [e221568]
- Updated dependencies [8eb32f0]
- Updated dependencies [641c161]
- Updated dependencies [52b612f]
- Updated dependencies [5b24b78]
- Updated dependencies [7751059]
- Updated dependencies [19d39d1]
- Updated dependencies [9732878]
- Updated dependencies [e93dc6b]
- Updated dependencies [b11439d]
- Updated dependencies [7ee1768]
  - @chobantonov/jsonforms-vue-renderer-common@2.0.0
