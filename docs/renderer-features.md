# Vue renderer features

This guide describes Vue-specific behavior and configuration across Ant Design Vue, shadcn-vue, and Vuetify. See the [verification backlog](../TODO.md) for evidence by renderer family and open gaps.

## Text, masks, and passwords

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

## Numbers, adornments, and primitive values

Number and integer controls and ordinary table cells keep incomplete input in the editor and commit
finite numbers whose decimal digits survive conversion to JavaScript `Number`.
Integral entries are limited to `Number.MIN_SAFE_INTEGER` through
`Number.MAX_SAFE_INTEGER`. The demos and web components apply schema bounds by
default. When using the renderers with upstream `<JsonForms>` directly, pass
`:config="{ restrict: true }"` to use the same default. Setting `restrict: false`
allows out-of-range numbers to reach JSON Forms validation.

Text, multiline, masked text, number and integer, password, single-select, date,
time, date-time, duration, and text-entry color fields support
`options.startAdornment` and `options.endAdornment`. Use a string for literal
text or use `kind: "text"` and `kind: "icon"` objects, individually or in an
ordered array. Localize an object through its `i18n` prefix. A tooltip opens on
focus or hover and closes with Escape. The **Spec · Input Adornments** demo
shows how these options compose with each library's native picker and clear
actions. Cron fields also support both adornment edges.

Boolean checkboxes and switches preserve unanswered, false, and invalid
values. The switch reads as off for an unanswered or invalid value and has
a description for that state. Clearing a boolean property removes it.
Dynamic keys and primitive array positions retain a boolean value when
cleared. Null-only controls and cells distinguish a stored `null` from an
absent property and an invalid value. The **Spec · Boolean Controls** and
**Spec · Null Control** demos show these states with their local feedback.

## Color and finite choices

The **Spec · Color Control** demo shows the shared Vue color profile. Select
it with schema `format: "color"` or UI `options.format: "color"`. Set
`colorSaveFormat` to `hex`, `hex3`, `rgb`, or `hsb`. The picker and textbox use
that format for edits, and incoming values remain unchanged until edited.
Three-digit hex refuses transparent edits. Set `colorTextEntry: false` to
show the picker on its own. The same options apply to color table cells.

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

**Spec · Array Choices** shows multi-selects, checkboxes, and `options.variant: "chips"`. Chips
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

## Cron, duration, and calendar controls

The cron control accepts six fields with seconds first. Select it with a string
schema using `format: "cron"` or a UI schema using `options.format: "cron"`.
The picker starts with a repeat period and stages changes until Apply unless
`options.showActions` is false. Its raw expression field preserves aliases
and advanced day selectors. The Vue validator factories register `cron`. When
supplying your own Ajv instance, register it with `ajv.addFormat('cron', isCron)`
using `isCron` from the shared extended renderer package. The **Spec · Cron
Control** demo shows both selection routes and invalid dialect examples.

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
after the time is corrected. Ant Design Vue also selects its month or year
picker mode from `dateSaveFormat`, so users can commit a period directly.

## Numeric sliders

Use `options.slider: true` on an eligible number or integer Control with
schema bounds and a default. Number sliders without `multipleOf` step from
the effective minimum by one. Short or open intervals can use finer movement.
An authored `multipleOf` uses its zero-based grid within the bounds.

The readout shows the committed value, including an invalid incoming value,
and shows **Not set** when the thumb is provisional. Keyboard and pointer
actions can confirm the displayed position. An unavailable grid shows a
diagnostic. Clear follows the number control's context-aware policy. A
validator configured to assign schema defaults can restore a cleared value.

## File attachments

A pending single-file read blocks form actions until the read settles.
Clear or picker cancellation removes the attachment and prevents an old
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

## Signature capture

Set `options.format: "signature"` on a string Control to open a drawing pad.
The renderer stores a PNG data URL after the user accepts a nonempty draft.
Cancel or Escape restores the committed image, even while the PNG is being
encoded. An external value replacement or loss of edit permission also ends
the session. Clearing the pad affects the draft, and removing a saved image
follows the field's clear policy.

Set `signaturePenColor`, `signatureBackgroundColor`, or
`signatureStrokeWidth` in form config or the field's options. The drawing area
preserves its height when a layout changes width. Enable
`config.jsonformsExtended.security.urlPolicy.allowImageDataUrls` to permit
saved PNG previews. The pad accepts mouse, touch, and pen input. A form can
offer a separately authored PNG file picker as an alternative.

## Monaco editor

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
`options.focus: true` requests focus when the editor mounts while visible and
enabled. Showing a previously hidden editor or changing the option on an
existing editor leaves focus in place.
Vuetify maximizes the existing editor and restores it with Escape, preserving
the model and any uncommitted draft.
Use `options.format: "code"` for a string field to open Monaco. A language can
come from a root-data path in `:language` or a fixed `language` option, with
plaintext when no language can be inferred. Without a language option, an
unencoded string with `contentMediaType: "application/json"` uses JSON editing.
Its `contentSchema` supplies Monaco diagnostics and completions when references
can be resolved using the form's schema and registered resources. The form
continues to store the source text, including malformed JSON. Language changes
keep the editor model and the field's schema validation.
All three renderer families accept `options.monaco` for fixed `rows`,
`autoGrow` with `minRows` and `maxRows`, standalone editor `options`, and
`initActions`. Vuetify also accepts its existing `vuetify.v-monaco-editor`
options. The portable settings take precedence when both bags set the same
option.
Set `options.propagateErrors` on a code control or
`config.jsonformsExtended.propagateErrors` on the form to publish a single
summary of Monaco language errors per editor. A control can override the form
setting with `false`. Warnings stay in the editor. If the language service
fails, the control reports an `editor.validationUnavailable` validation error
and retries on the next edit. The web components already
provide the form-owned error store. Direct Vue hosts can use
`provideAdditionalErrors` in the parent of `<JsonForms>`. Bind the returned
`additionalErrors` and wrapped middleware to the form, and use
`withAdditionalErrors` when forwarding the change event.

## Remote choice providers

The Vue `DataProvider` extension loads remote options for child controls with
`options.variant: "data-provider-select"`. The provider URL can reference
`data`, `context`, and `config`. `item-value` and `item-text` templates can map
response rows to stored strings and display labels. The provider refreshes
when its URL changes and preserves the current form value. An enum on the
field continues to validate the selected value. External choice
providers are outside the portable JSON Forms Extended Specification.

## Tables and collections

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
uses Reka UI for the resizable panes. Vuetify uses its Splitpanes adapter
in ordinary tables and AG Grid. Both restore the pane sizes when reopened.
A row editor uses its own `rowDetail.dialog` geometry, and a composite cell
uses `cells[field].dialog`. When dragging is enabled, focus the dialog title
and use the arrow keys to move it. The resize handle also accepts arrow keys.
The dialog and its action tooltips follow the active theme.

Ordinary table row deletion uses `options.confirmation.delete`, then
`config.jsonformsExtended.confirmation.renderers.arrayTable.delete`, then the
global confirmation default. With no configured policy, only nonempty objects
and arrays prompt. Confirmation rechecks the row, edit permission, and the
minimum item count.
Expandable arrays and ListWithDetail use the same policy with catalog IDs
`arrayLayout` and `listWithDetail`. Moving or deleting an item keeps the open
editor on the same item if it survives.
When the host replaces array data, the editor follows a uniquely retained
object reference. If the replacement cannot establish the item's identity,
its editor closes and any pending draft for that item is cancelled.

ListWithDetail has a resizable divider. Drag it or use the horizontal arrow
keys, Home, and End. Narrow containers stack the panes and restore the previous
split when widened. Read-only forms still allow resizing.

Expandable arrays and ListWithDetail use `options.elementLabelProp` to pick an
item-relative property such as `contact.department`. Labels use the matching
enum or oneOf choice title and follow locale changes. Empty labels fall back to a
one-based name such as “Item 1”.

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
independently to item expansion. Collection renderers can open the panel and
navigate to the first invalid item from the validation notice.
In Vuetify, `options.variant: "ag-grid"` also selects the grid for finite
choices and unrestricted items. Unrestricted values open the mixed editor
from the row's edit action.

The **Spec · Collection Pagination** demo uses the shared table footer.
Set `options.pagination` to `false`, `true`, or an object with `pageSize`
and `pageSizeOptions`. The whole element setting overrides
`config.jsonformsExtended.array.pagination`. Tables and AG Grid default to
five rows per page. Expandable arrays and ListWithDetail start unpaginated
and show a footer when pagination is enabled. Page changes preserve the
selected ListWithDetail editor, and Add reveals the new item's page.
AG Grid can override enablement, size and choices
independently through `agGridOptions` and uses the same footer.
When an AG Grid column filter or quick filter would hide a newly added
row, Add clears those filters to reveal it.

In restricted tables, collection editors, tuple tails, array choice
controls, and mixed and recursive trees, deletion preserves a satisfied
`contains` minimum when the active validator can evaluate the
array on its own. This includes `allOf` and local JSON Pointer references.
Draft 2020-12 uses `minContains` when present. Validation feedback still
reports matching violations when restriction is off or matching depends on
the enclosing document, alternative branches, or reference scopes that
cannot be isolated. The check also defers to validation if the validator
changes the values during the probe.

Table cells that resolve to one scalar editor use the matching input from
the renderer family's cell registry. The editor uses applicable bounds and
read-only annotations from `allOf`. Bounds from `anyOf` and `oneOf` stay with
the form validator, and the cell reports their validation feedback.
When a cell edits an array element directly, clearing a string keeps its
position with an empty string. Clearing a number leaves an empty input draft
and retains the last committed number until a complete replacement is entered.

Clear inside a table cell or tuple-position dialog keeps the object or array
in place. With restriction enabled, the button checks the edited container's
own structural bounds, including matching minimums in array schemas. Draft 7
requires a match even if the schema includes `minContains: 0`. Draft 2020-12
honors the zero minimum.
Apply also checks the current restrictions for a staged Clear or Remove.
If the host tightens those restrictions, the dialog keeps the draft open
for editing or cancellation.

## Mixed values and additional properties

When a mixed field offers Integer and Number, changing the editor preserves an
existing numeric value. Selecting Integer for a fractional value shows a local
error while the Number branch can still validate the stored value. Mixed-type
confirmation uses `options.confirmation.typeChange`, then the mixed renderer
policy and the default in `config.jsonformsExtended.confirmation`. The default
behavior asks for confirmation before discarding a nonempty object or array.
Selecting Null stores JSON null. The Clear action removes an object property
and is unavailable for array positions.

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

## Tuples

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
