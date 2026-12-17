# @chobantonov/jsonforms-vue-renderer-common

## 2.0.0

### Major Changes

- 9732878: Use the shared `MarkupLabelRenderer` across the Vue renderer families. Migrate legacy Lodash labels from `options.template` to `options.interpolate` with CEL `textParams`. Use the top-level `i18n` key for translated labels.

### Patch Changes

- 6607d40: Apply the shared delete policy to ordinary array tables. Use each UI library's
  dialog and recheck the row, edit permissions, and minimum item count before
  removing data.
- d65ad34: Open a native validation summary with a localized error count when a compact
  object or array cell has multiple eligible errors. Use compact composite cells
  in Vuetify tables when a detail layout is generated.
- 1a6540f: Render compatible temporal compositions with one native picker. Intersect allOf date and clock bounds, including live data references, while retaining the full original schema for validation.
- c3322d2: Preserve satisfied `contains` minimums when unchecking, removing, or clearing
  array choices. Keep individual nonmatching choices removable.
- fa7e42c: Protect a satisfied `contains` minimum from restricted tuple and array
  deletion. Preserve deletion of nonmatching values and use the active
  validator's dialect for `minContains`.
- 5e8c434: Report unsupported portable sizing hints on visible Group children, including
  a grid span in a vertical Group.
- c12eb55: Keep the current row detail open if its draft editor is replaced while Apply is
  waiting for pending edits. Reject invalid row indices before selecting or changing
  a row.
- 44607b2: Warn when a mixed-tree deletion will also remove nested content. The warning
  uses the translatable `mixed.deleteNested` message in all three renderer families.
- f9514f9: Keep the mixed field's label above its type and value controls and its feedback
  below them. The empty selector uses the full field width, and checked and
  unchecked booleans align with the selector using their native checkbox size.
- b16fdf5: Show breadcrumbs above mixed-value editors and use native library links to select ancestors in the existing tree. Keep literal property names and array item labels intact. shadcn-vue consumers should add the Breadcrumb UI component to their aliases.
- 3a2400d: Resolve registered mixed-tree detail UI schemas against the selected node's schema
  and instance path, including recursive references and keys containing dots.
- 2bc47e0: Put the Show and Hide primitive values action on the mixed-value tree root in all three Vue families. Keep the root and its keyboard-accessible action available when search filters out every descendant.
- f49c347: Give unlabeled mixed type selectors a localized accessible name. Preserve the
  required state when hiding the asterisk and associate structured validation
  messages with the selector.
- 63801ad: Respect `showUnfocusedDescription` in mixed fields. Keep help text visible
  while focus moves between the type selector and its value editor or tree actions.
- 7ee1768: Share collection panel state and diagnostics through the headless Vue renderer package. Render the array panel toggle and error-reveal action with the selected UI library's buttons. Use library buttons for attachment removal and compact file feedback.
  
  Move shared standard-renderer behavior into the common package, including
  password options, mixed values, groups, collections, and choice cards. Keep
  the existing exports available from the extended package. Use UI-library
  surfaces and actions for choice cards.
  
  Move one-of branch selection into renderer common and use each renderer
  family’s own field, select, tabs, and dialog. Let portable layouts and group
  regions receive layout primitives and disclosure buttons from the renderer
  family.
- e221568: Use native Edit and Remove buttons for compact composite cells. Include
  descendant errors even when the collection indicator is hidden. Match Label
  summary validation to whole property names and keep host errors visible in
  NoValidation mode.
- 8eb32f0: Use native library confirmation dialogs for deleting trailing tuple items.
  Localize the message, restore focus on dismissal, and invalidate requests
  when the tuple changes. Use the browser dialog for nested browser modals.
- 641c161: Use the Ant Design Vue and shadcn-vue Select components for mixed values. Preserve selection during confirmation, keep the Clear action keyboard accessible, and restore focus when clearing a structured value.
- 52b612f: Use Vuetify expansion panels for structured mixed values. Keep the type selector and disclosure independent, preserve the tree while collapsed, and restore focus to the input when clearing the value.
- 5b24b78: Show a library-native View icon beside nested mixed-value selectors. Open the selected object's or array's regular editor in the existing detail pane and keep its type selector available.
- 7751059: Reset a remembered oneOf selection when the host replaces its value with an empty object that fits no branch. Share the oneOf content and focus behavior across the native Vue selectors.
- 19d39d1: Report conflicting portable sizing modes and unsupported resizable hints.
  A splitter Spacer with an unsupported span uses Auto sizing unless an
  explicit fixed dimension takes precedence.
- e93dc6b: Align slider stepping with schema bounds and show the committed value
  separately from provisional thumb positions. Expose range labels, accessible
  value text, a clear action, and a precision diagnostic across the three Vue
  renderer families.
- b11439d: Apply exact numeric bounds and common decimal increments from allOf constraints to native numeric editors. Continue to validate anyOf and oneOf alternatives against the original schema.
- 7ee1768: Anchor fallback number slider steps at the lower bound, explain and disable grids that lose precision, and allow explicit commits when only one value is selectable. Allow users to confirm provisional values without moving the thumb, and account for native widget rounding.
