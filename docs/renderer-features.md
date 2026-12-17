# Vue renderer features

This guide describes Vue-specific behavior and configuration across Ant Design Vue, shadcn-vue, and Vuetify. See the [verification backlog](../TODO.md) for evidence by renderer family and open gaps.

Required fields show an asterisk by default. Set `hideRequiredAsterisk` in
the form config or a control's UI schema options to hide the visual marker.
Control options take precedence over form config. The field's accessible
name and required state are independent of the marker. Schema validation still applies.
Dropdowns and radio groups expose the required state on the interactive widget.
For checkbox collections, a localized description identifies the required group
without requiring every checkbox to be selected.

## Text, masks, and passwords

Ordinary text fields and text table cells measure `maxLength` in Unicode code
points when restriction is enabled. Existing overlength values remain editable
so users can shorten them. An active input-method composition blocks actions
that read form data.
When a change in Vuetify options replaces the text field, textarea, or combobox,
the old editor discards queued text and unfinished composition. Focus follows
the replacement when the old editor had focus.
An `anyOf` offers suggestions when it has a free string branch and string enum
choices. Branches can use schema references. Suggestions appear once in schema
order, and free text still follows the authored validation constraints. An
alternative that can store a non-string value uses the ordinary `anyOf` branch
editor. Clearing the suggestion field discards queued input and unfinished
composition.
Table cells offer the same suggestions. Ant Design Vue uses AutoComplete,
shadcn-vue uses its Input with a datalist, and Vuetify uses VCombobox.
Native text options can disable editing or make an editor read-only. Form
permissions take precedence, and a pending text edit is discarded when its
editor becomes disabled or read-only. This also applies inside table cells.

Declare a mask pattern or an array of alternative patterns in the Control's
`options.mask`. Form config can supply token and storage defaults for masked
fields. The default tokens are `#` (ASCII digit), `@` (ASCII letter), and `*`
(either). Custom token patterns use JavaScript regular expressions in Unicode
mode. Maska reads one UTF-16 code unit at each token position. Supplementary
Unicode characters cannot fill a single token. Falsy entries remove tokens
from the renderer token map.
Color and duration controls keep their dedicated editors when a generic mask
pattern is present, including when the schema format comes from a reference.
Changing a label or placeholder preserves active input-method composition
when the effective mask stays the same. A change to the mask discards the
old composition.
`tokensReplace: false` also enables Maska's default token definitions.

A mask formats the field's display. It stores the value without the literals
unless `returnMaskedValue: true` is set. Completed edits can store partial
values and validation still applies to the stored string. The input caret
crosses a separator when deleting through it. A single pattern supplies the
fallback placeholder. Clearing follows the ordinary string control's policy.
Imported values the mask cannot represent stay visible until edited.
Use `options.cells.<property>.mask` to apply the same behavior in an editable
text column, including a Vuetify AG Grid column. Password cells keep their
native password input behavior. An invalid mask token is reported on the cell
and the field remains editable as ordinary text.

Password controls accept schema `format: "password"` or UI
`options.format: "password"`. The clear button appears on focus or hover
and leaves the reveal button in place. Clearing discards unfinished text.
One-time codes use character boxes when `variant: "otp"` is set and the schema
supplies both length bounds. Partial codes stay strings and validate as entered.
With `restrict: false`, an overlength code stays visible and editable in the
password input. Focus and the caret follow the input when boxes disappear and
return. Vuetify uses `VOtpInput` for the segmented control. When an overlength
edit is allowed, the ordinary password input preserves it for schema validation.
Table cells use a compact masked input.

## Numbers, adornments, and primitive values

Number and integer controls and ordinary table cells keep incomplete input in the editor and commit
finite numbers whose decimal digits survive conversion to JavaScript `Number`.
Integral entries are limited to `Number.MIN_SAFE_INTEGER` through
`Number.MAX_SAFE_INTEGER`. The demos and web components apply schema bounds by
default. When using the renderers with upstream `<JsonForms>` directly, pass
`:config="{ restrict: true }"` to use the same default. Setting `restrict: false`
allows out-of-range numbers to reach JSON Forms validation.
Native numeric options can make an input disabled or read-only. They cannot
restore editing to a read-only or disabled form. Typing, stepping, and clearing
use the same effective permissions in fields and table cells.

Text, multiline, masked text, number and integer, password, single-select, date,
time, date-time, duration, and text-entry color fields support
`options.startAdornment` and `options.endAdornment`. Use a string for literal
text or use `kind: "text"` and `kind: "icon"` objects, individually or in an
ordered array. Localize an object through its `i18n` prefix. A tooltip opens on
focus or hover and closes with Escape. The **Spec: Input adornments** demo
shows how these options compose with each library's native picker and clear
actions. Cron fields also support both adornment edges.
Malformed entries in a supported input emit `adornment.invalid` and are
skipped. Sliders and Monaco editors emit `adornment.unsupportedVariant` when
configured with adornments. These authoring warnings are separate from form
validation.

Boolean checkboxes and switches preserve unanswered, false, and invalid
values. A required boolean accepts either `true` or `false`. Use `const: true`
in the schema when the user must opt in. The switch reads as off for an
unanswered or invalid value and has a description for that state. Clearing a
boolean property removes it.
Vuetify shows an indeterminate checkbox for an unanswered boolean and provides
the unset description to assistive technology. After selection, its clear
action is centered alongside the checkbox.
Dynamic keys and primitive array positions retain a boolean value when
cleared. Null-only controls and cells distinguish a stored `null` from an
absent property and an invalid value. The **Spec: Boolean controls** and
**Spec: Null control** demos show these states with their local feedback.

## Color and finite choices

The **Spec: Color control** demo shows the shared Vue color profile. Select
it with schema `format: "color"` or UI `options.format: "color"`. Set
`colorSaveFormat` to `hex`, `hex3`, `rgb`, or `hsb`. The picker and textbox use
that format for edits, and incoming values remain unchanged until edited.
Three-digit hex refuses transparent edits. Set `colorTextEntry: false` to
show the swatch and saved value in a single picker button. Vuetify uses its
native color picker for the palette and opacity adjustment. Ant Design Vue and
shadcn-vue use their format selectors and opacity sliders with the browser
color chooser. The shadcn-vue picker opens beside its swatch. The same options
apply to color table cells.

`focus: true` requests focus on the color textbox or picker button at mount.
Picker-only read-only inspection can receive focus when it is enabled by the
form's read-only presentation settings. Focusing a color control keeps the
picker panel closed.

Picker-only buttons expose the saved color, required status, and any
visible hint or error as their accessible description. Hiding the visual
asterisk preserves the required status. Text-entry controls link their
feedback to the textbox.

Incomplete text stays in the textbox or picker. Form actions settle valid
edits before reading the data and are blocked while a draft remains unresolved
or an input method is still composing. A replacement value from the host
discards the previous draft.

Dropdowns, radios, and table cells compare enum and constant choices by JSON
content. Reloading an object with its keys in a different order keeps the
choice selected. Selecting a choice stores its original JSON value. Radio
groups wrap horizontally by default and stack with `options.vertical: true`.
The radio group exposes its visible description or validation error to assistive technology.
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
until another option is selected. The **Spec: Choice controls** demo shows both
radio layouts, searchable dropdowns, and composite choices. Finite-choice
dropdowns, radio groups, and choice cells expose a localized clear action on
hover or keyboard focus. The action returns focus to the editor and is
available for selections such as zero, false, and a permitted empty string.
Set `options.clearable: false` to hide it. A disabled or read-only choice
widget also hides the clear action, including when those restrictions come
from UI-library options. Use
`options.format: "cards"` to render an enum, constant choice, or schema branch
as a card. Cards keep their radio keyboard behavior and can display translated
text and permitted images. Card labels support CEL interpolation under the
same form configuration as ordinary labels. Links in card Markdown appear
as plain text. An `ImageView` scope inside a card is relative to the choice
control's value. If the host blocks an image or it cannot load, the card keeps
its label and selection. Selected cards expose a localized clear action on
hover or keyboard focus. Branch details appear below the cards. An `anyOf` or
`oneOf` with one applicable branch opens its details directly and keeps the
branch label and help, enclosing fields, and validation messages. Switching
branches initializes the selected discriminator even when it’s declared on the
enclosing object. Clearing a
branch follows the same confirmation policy, removes the discriminator, and
keeps other enclosing properties available for editing.
Dropdowns, tabs, and cards support referenced branch schemas at the root or
on a property. The selector and branch fields share the control's effective
read-only state, and a pending branch change is cancelled if editing becomes
unavailable.
When validation is visible, a missing required discriminator marks its
dropdown, tabs, or card group invalid and links the selector to the translated
`oneOf.chooseKind` message. Dropdowns use `control.selectOption` for the default
placeholder.

**Spec: Array choices and tokens** shows multi-selects, checkboxes, and `options.variant: "chips"`. Chips
take strings from a finite choice list or accept text that the user commits
with Enter or Add. Repeated tokens remain separate where the schema permits
them, and each token can show its own validation message. In checkbox groups
and multi-selects, item errors identify the affected selection. An imported
value remains visible until the user removes it.
Checkbox groups, compact multi-selects, and chips can clear the whole array in
one action. The localized button appears on hover or keyboard focus and clears
to `[]`. While `restrict` is enabled, a positive `minItems` or a satisfied
`contains` minimum hides the button. Individual removal also respects those
constraints, including applicable siblings of a `$ref` at the root or on a
property. With `restrict: false`, clearing remains available and the form
reports validation errors. Set `options.clearable: false` to hide the clear-all
button while retaining individual removal.

## Cron, duration, and calendar controls

The cron control accepts six fields with seconds first. Select it with a string
schema using `format: "cron"` or a UI schema using `options.format: "cron"`.
The picker starts with a repeat period and stages changes until Apply unless
`options.showActions` is false. Its raw expression field preserves aliases
and advanced day selectors. The Vue validator factories register `cron`. When
supplying your own Ajv instance, register it with `ajv.addFormat('cron', isCron)`
using `isCron` from the shared extended renderer package. The **Spec: Cron control** demo shows both selection routes and invalid dialect examples.

Duration fields accept ISO strings through text and picker editing. Picker
quantities can exceed clock bounds, so 90 minutes can be stored as `PT90M`.
Incomplete text stays local and blocks form actions until corrected or cleared.
An unchanged picker preserves values such as `P0W` and `PT0090M`.
Use `showActions: false` to commit picker edits immediately. The **Duration**
demo includes staged, immediate, and table-cell editors. The localized clear
button appears on hover or keyboard focus. Clearing discards incomplete text,
closes an open picker with its staged edits, and returns focus to the input.
The duration picker uses the room above or below its trigger and scrolls when
the controls exceed the available space.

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
When a configured save format produces a value shaped differently from the
schema's date, time, or date-time format, Vue emits
`temporal.saveFormatInvalid`. To store a month such as `2026-10`, use a plain
string schema with `options.format: "date"` and `dateSaveFormat: "YYYY-MM"`.

Vuetify picker buttons use the `date.choose`, `time.choose`, and
`dateTime.choose` translation keys. On narrow screens, use the arrow keys
to move between the Date and Time tabs and Enter to select a tab. Their
accessible names use `dateTime.dateTab` and `dateTime.timeTab`. Escape closes
the picker and returns focus to its button.

Time picker bounds compare the value the picker would save. They use the
schema validator's reference date, January 1, 2020, to compare time-only
values with offsets. This keeps bounds on the correct side of midnight when
an offset crosses into the previous or next UTC day. When both display and
save formats include `Z` or `ZZ`, the picker edits the stored wall time in its
stored offset and projects limits onto that clock. A literal offset in the save
format, such as `[+02:00]` or `[Z]`, sets the clock for picker selections and
bounds. Otherwise a zone-free display uses the browser's local clock. Typed time
and date-time values keep their entered
offset when the save format uses `Z` or `ZZ`. Zone-free limits use the browser's
local offset on the reference date. Explicit clock columns retain second precision, and the
default picker follows the display format.
When the save format includes `SSS`, picker edits retain the stored
milliseconds in time and date-time controls and cells. Fractional bounds
constrain the available minutes or seconds based on the value the picker
will save, including the retained milliseconds.
The default Ajv validators compare time instants at millisecond precision in
both supported schema dialects.
Date-time picker bounds compare complete instants when the bounds include
offsets. Offset-free date-times use the browser's local timezone. Pickers reject
local times skipped by a daylight-saving transition when editing the local
clock. With a fixed offset, calendar bounds use that offset's calendar day.
Date, time, and date-time pickers intersect
applicable limits and ignore missing or unparseable bounds. They resolve
`$data` against the current form data, including absolute pointers and
relative pointers to a value or property name.
When a literal key opens an isolated editor, inline bounds and bounds in
local reference targets still use the original form document when they
refer outside the edited value.
Use `options.views` to select clock columns for time and date-time pickers.
For example, `["minutes"]` exposes minutes and retains the stored hours and
seconds. In Vuetify, unfinished and rejected clock-column edits stay local
and block confirmation and form actions until corrected or dismissed. The
affected fields reference the translated picker feedback.
Vuetify also rechecks staged time selections when a referenced bound changes.
The selection stays in the picker, and Apply becomes available again if the
selection falls within the updated bounds.
For date and date-time pickers, `options.views` also accepts
`year`, `month`, and `day`. The picker opens at the finest calendar view
requested, and a date-time selection preserves the stored clock. The save
format still determines the serialized value. The month grid follows the form
locale and keeps the focused month when its label changes.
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
after the time is corrected. Changing `showActions` while a Vuetify date, time,
or date-time picker is open resets its unconfirmed selection to the stored value.
An open shadcn-vue picker refreshes from the committed value when the host
replaces it. Changing the confirmation mode or available clock fields closes
the picker and discards its unconfirmed selection.
Ant Design Vue also selects its month or year
picker mode from `dateSaveFormat`, so users can commit a period directly.

## Numeric sliders

Use `options.slider: true` on an eligible number or integer Control with
schema bounds and a default. Number sliders without `multipleOf` step from
the effective minimum by one. Short or open intervals can use finer movement.
An authored `multipleOf` uses its zero-based grid within the bounds.

The slider shows **Not set** when the thumb is provisional and reports invalid
incoming values separately from the thumb position. Keyboard and pointer
actions can confirm the displayed position. An unavailable grid shows a
diagnostic. Vuetify uses native endpoint ticks and displays the current value
above the thumb on hover, during a drag, or on keyboard interaction. The
Vuetify slider omits the clear action. Ant Design Vue and shadcn-vue offer
slider clearing using the number control's context-aware policy.
Native slider options can disable a slider or make it read-only. Pointer,
keyboard, and clear actions respect those options and the form's permissions.

## File attachments

`focus: true` focuses the chooser on mount without opening it. The Ant
Design Vue chooser button includes the field name in its accessible label.
File choosers expose required status, visible hints, and committed validation
errors. A rejected file selection produces local feedback for the operation.
In a table cell, the warning button shows that feedback in a tooltip on hover,
keyboard focus, or activation. Escape dismisses the tooltip and keeps focus on
the warning button.
Rejected selections and failed reads use distinct icons and theme colors in
light and dark forms.

A pending single-file read blocks form actions until the read settles.
The progress label uses `file.reading`. Changing locale refreshes both a
pending progress label and an open file warning.
Use **Cancel attachment** to stop a pending read. It returns focus to the
picker and follows the same empty-value and removal rules as Clear.
Clear or picker cancellation removes the attachment and prevents an old
read from restoring it. A host edit to the attachment data cancels the pending
read, including an in-place edit to an attachment array. The UI schema option
`format: "file"` selects the picker for string schemas, including
`format: "uri"` fields that store the complete data URI. File size checks use
the original byte count.
Homogeneous arrays of file strings use the same picker. A batch appends in
selection order after every file is read. File arrays honor length limits and
`uniqueItems` from applicable references and `allOf` branches. With restriction
enabled, Remove and Clear all also preserve a satisfied `contains` minimum when
the validator can evaluate matching in isolation. Those actions return keyboard
focus to the file picker.
Both the attachment array and its item schema can use `$ref`, including in
ordinary table and AG Grid cells. For table cells with URI-formatted items, set
`options.cells.<property>.format: "file"` on the array control.
Positional arrays, including draft 2020-12 arrays with `prefixItems` and a
string tail, keep their tuple editors and ordinary grid filtering.
The **File Control** demo includes single and multiple attachment examples.
AG Grid sorts and searches file columns by decoded filenames, including
every named attachment in a multiple-file cell. Encodings without a filename
contribute empty search text. A custom column filter still leaves Quick Filter
searching filenames unless the host supplies its own `getQuickFilterText`.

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
With `separateReadonlyFromDisabled`, keyboard users can focus a read-only
signature to inspect the saved preview or hear its status.
The signing action exposes the current field description or validation message
to assistive technology.

Set `signaturePenColor`, `signatureBackgroundColor`, or
`signatureStrokeWidth` in form config or the field's options. The drawing area
preserves its height when a layout changes width. The active canvas and saved
preview fit the same area inside the frame, preserving the placement of strokes
when the draft is accepted. Enable
`config.jsonformsExtended.security.urlPolicy.allowImageDataUrls` to permit
saved PNG previews. The pad accepts mouse, touch, and pen input. A form can
offer a separately authored PNG file picker as an alternative.

## Monaco editor

Embedded Monaco editors follow their own form's light or dark mode. Vuetify
also applies the selected theme's editor, gutter, and widget colors. The
low-level Vuetify editor can opt into Monaco's global mode with `useGlobalTheme`.
In global mode, Vuetify palettes use a renderer-owned Monaco theme name, so a
Vuetify theme can use names such as `custom_theme` without replacing a host
theme registered under the same authored name.

The demo workspace editors use individual palettes, so opening a workspace tab
or changing the demo's appearance preserves the host Monaco theme and local drafts.
In all three demos, the Data tab validates against the last applied schema.
Switching tabs retains the draft and undo history. Changing examples releases
the previous example's models and diagnostics associations.
In Vuetify demo templates, switching the workspace editor from a supplied
Monaco model to a string creates a separate draft. Reattaching the supplied
model restores its original text and language and releases the temporary draft.

The Vuetify web component accepts live palette changes through the
`vuetifyOptions` property or the JSON `vuetify-options` attribute. `mode="system"`
follows the browser's color preference. When `mode` is omitted, Vuetify uses
the options' `color-schema` setting. The deprecated `dark` attribute still takes
precedence when supplied.
Each element applies its active palette to both its controls and the CSS
variables on the custom element itself, including after a live mode change.
An unavailable theme name falls back to the built-in light or dark palette
for the active mode. Set `vuetifyOptions.date.adapter` before mounting to use a
custom adapter constructor, an adapter instance, or the built-in `"dayjs"` option.
The renderers and demos preserve a host’s Monaco `getWorker` or
`getWorkerUrl` hook. If neither hook is set, they install the bundled language
workers and retain the rest of the host’s Monaco configuration.
When Vuetify cannot load or create Monaco, it shows a localized alert, keeps
the current form value, and leaves any host-owned Monaco model in place.
An initialization action that fails after Monaco starts has a separate alert.
The editor uses the field label for its accessible name. When the label is
hidden, it uses `editor.ariaLabel` from the form's translation catalog.
`options.focus: true` requests focus when the editor mounts while visible and
enabled. Showing a previously hidden editor or changing the option on an
existing editor leaves focus in place.
Escape restores the inline editor and returns focus to it, including when the
Restore button has focus. The editor keeps its model and any uncommitted draft.
When the host replaces a string value, the editor keeps its model, selection,
and scroll position within the updated text.
The low-level Vuetify editor accepts a host-owned Monaco model. Switching
back to a string creates a separate editor-owned model. The host model
retains its text and remains usable after the editor unmounts.
The native character counter follows edits in both kinds of model.
Use `options.format: "code"` for a string field to open Monaco. A language can
come from a root-data path in `:language` or a fixed `language` option, with
plaintext when no language can be inferred. Without a language option, an
unencoded string with `contentMediaType: "application/json"` uses JSON editing.
Its `contentSchema` supplies Monaco diagnostics and completions when references
can be resolved using the form's schema and registered resources. If a reference
is unavailable, the editor still supports JSON source editing and syntax checks.
The form continues to store the source text, including malformed JSON. Language changes
keep the editor model and the field's schema validation.
For structured data, set `language: "json"` and `convertJson: true`. The
form commits parsed values and keeps invalid text in the editor with a syntax
message. The draft blocks form actions until corrected or discarded and is
discarded if the field becomes read-only.
All three renderer families accept `options.monaco` for fixed `rows`,
`autoGrow` with `minRows` and `maxRows`, standalone editor `options`, and
`initActions`. Vuetify also accepts its existing `vuetify.v-monaco-editor`
options. The portable settings take precedence when both bags set the same
option. Set `monaco.options.readOnly` to allow inspection and prevent edits.
Removing that option restores editing when form permissions allow it.
Vuetify also hides its clear action while the editor is read-only.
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

In a staged detail dialog, Monaco diagnostics appear alongside application
errors in the draft. The committed form's validity stays independent of the
draft while the dialog is open.

## Validation and actions

Rule scopes resolve against the current form or detail. Authored JSON Pointer
members preserve literal dots, empty keys, brackets, and escaped slashes and
tildes when a rule reads a value.

Action and script contexts expose schema errors as `context.errors` and
application and renderer errors as `context.additionalErrors`. Actions inside
a staged detail dialog read the draft's data and validation.

Rule callbacks must return a boolean synchronously. A callback that throws or
returns another type emits a diagnostic and leaves the affected action disabled.
Trusted function callbacks are available directly. Serialized function
expressions require `jsonformsExtended.security.allowScriptEvaluation`.
An unresolved schema reference in an evaluated condition emits a diagnostic.
The affected action stays disabled until the condition can be evaluated.

To gate a command on combined validity, handle `validity-change` in a web
component host or use the validity callback in a direct Vue host. Feed the
latest result into application state that the rule reads reactively, such as
a value in the form's config. This lets the command respond to pending
validation and server errors independently of data changes.

## Remote choice providers

The Vue `DataProvider` extension loads remote options for child controls with
`options.variant: "data-provider-select"`. The provider URL can reference
`data`, `context`, and `config`. `item-value` and `item-text` templates can map
response rows to stored strings and display labels. Executable templates require
`config.jsonformsExtended.security.allowScriptEvaluation: true`. A literal
URL and rows with ordinary `value` and `label` fields work without that setting.
When its URL changes, the provider replaces the available options and preserves
the current form value.
With `separateReadonlyFromDisabled`, users can inspect that value while the
field is read-only. An enum on the
field continues to validate the selected value. External choice
providers are outside the portable JSON Forms Extended Specification.

## Tables and collections

Ordinary array tables use JSON Forms translations for their add, reorder, and
delete buttons and the empty message. Set keys such as `applicants.addAriaLabel`
and `applicants.noDataMessage` under the array's i18n prefix. Changing the
locale updates the labels without editing the rows.

Ordinary tables and AG Grid use the field's JSON Forms label translation for
generated column headers. An explicit `headerName` supplies its own label.
Text, numeric, checkbox, switch, null, choice, color, and temporal editors
use the column label as their accessible name. When the locale changes,
their names follow the translated headers. Attachment choosers and lists
carry the same column context while removal actions identify the file.
Required property columns show an asterisk by default. For
`hideRequiredAsterisk`, the cell option takes precedence over the table option
and then the form config. An explicit `false` shows the marker. Row-bound
summary columns and optional fields have no required marker.

The **Vue: Table Summaries** demo shows Label summaries in Vue tables.
Author a Label in `options.cells[field].summary` and use `item` to read the
source row and `data` to read the form root, subject to the same Label access
gate. A column with `scope: "#"` in `options.columnDefs` binds to the source
row. An explicit `detail` adds a separate edit button. AG Grid uses the
resolved summary text for its default sorting, text filtering, and Quick
Filter. File columns with a Label summary use the label text in those
operations. Ordinary file columns use attachment names.

The **Vue: Table Columns** demo shows portable column order and sizing.
Use `options.columnDefs` to select fields and set initial `width`, `minWidth`,
and `maxWidth` in CSS pixels. Drag the header handle or use the arrow keys,
Home, and End to resize. Widths persist while editing or paging through the
mounted table. An explicit empty list leaves the row actions available.
The Vuetify demo also shows how `options.agGridOptions.columnDefs` replaces
the portable list and defines grouped headers, computed values, or native
cell renderers. Matching fields retain their JSON Forms editor by default.
Text and numeric cells apply the property's read-only annotation and per-cell
options, including annotations alongside `$ref` and in `allOf`. Tuple editors
and AG Grid native editing use the same precedence.
With `separateReadonlyFromDisabled`, these cells stay focusable for
inspection when read-only.
Native edits to schema-backed columns use JSON Forms updates. Function-valued
`valueSetter` callbacks receive a copy of the row. Use `onCellEditRequest` to
handle computed columns or expression-based setters. Replacing the row closes
its open native editor and discards the draft. Moving the same uniquely
identified row keeps the edit bound to that row.
Form actions wait for valid native drafts to commit. A rejected draft stays
open and blocks the action.

The **Spec: Table row details: recruitment** demo opens an item-relative form with
`options.rowDetail.detail`. Dialogs stage the whole row until Apply and
discard drafts on Cancel. If the host moves the same row, the draft follows it
and focus returns to that row’s Edit details action. If a replacement leaves the
target ambiguous, Apply is disabled and closing returns focus to the table.
Side and bottom panels edit immediately and can start collapsed. Panel
selection follows the source row and is independent of AG Grid's deletion
checkboxes. Those checkboxes stay selected through edits and moves of the
same row. A replacement row starts unselected even if its values match.
On narrow screens, side panels stack below the table. Shadcn-vue
uses Reka UI for the resizable panes. Vuetify uses its Splitpanes adapter
in ordinary tables and AG Grid. Both restore the pane sizes when reopened.
A row editor uses its own `rowDetail.dialog` geometry, and a composite cell
uses `cells[field].dialog`. When dragging is enabled, focus the dialog title
and use the arrow keys to move it. The resize handle also accepts arrow keys.
The dialog and its action tooltips follow the active theme.
The **Spec: Editor details: objects, mixed types, and cells** demo uses `GENERATE` for an object, supplies
separate layouts for a mixed value’s object and string types, and uses
`REGISTERED` for a composite cell. Composite cells also accept inline layouts
relative to the cell value.

Ordinary table row deletion uses `options.confirmation.delete`, then
`config.jsonformsExtended.confirmation.renderers.arrayTable.delete`, then the
global confirmation default. With no configured policy, only nonempty objects
and arrays prompt. Confirmation rechecks the row, edit permission, and the
minimum item count.
A native Remove button override cannot enable deletion at the minimum item count.
Read-only tables keep row details available for inspection. The Add button is
disabled and reorder and delete buttons are hidden while the table is read-only.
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
In restricted cell and tuple dialogs, Clear observes structural constraints
alongside authored references. Apply checks those constraints again.
Remove unsets a property where the collection allows it. Both actions use
the deletion confirmation policy and take effect on Apply. Use
`emptyLabel`, `removeLabel`, `okLabel` and `cancelLabel` for custom labels or
translation keys.
Nested Apply updates the enclosing draft. Apply in the outer dialog commits
the result. If the root schema changes during editing, reopen the dialog to
edit against the new schema.

The **Spec: Array controls** demo shows the same collapse toggle in tables,
expandable arrays, ListWithDetail, and AG Grid. Set
`options.collapsible` to enable the toggle and `options.collapsed` to start
closed. Collapse leaves the actions and validation visible and preserves the
mounted body. In expandable arrays, the same initial setting applies
independently to item expansion. Collection renderers can open the panel and
navigate to the first invalid item from the validation notice.
Expandable arrays and ListWithDetail update the empty-state message when the
locale changes. A native Add button override can disable the button. The
collection keeps it disabled when the form is read-only or a restricted array
has reached `maxItems`.
The **Show error details** button opens a list of descendant errors with
one-based row numbers and translated field labels and messages from the
item’s detail layout. Nested arrays include the row number at each level.
The summary shows three entries initially and lets readers expand the list.
An open expandable item or the selected ListWithDetail item also offers its
own error details. The item’s details remain available when
`hideArraySummaryValidation` hides the collection toolbar summary.
Set `options.variant: "ag-grid"` to use AG Grid in any of the three Vue
renderer families, including for finite choices and unrestricted items.
Unrestricted values open the mixed editor from the row's edit action. The
**Vue: Table Columns** demo shows portable and native grid options.

The **Spec: Collection pagination: recruitment** demo uses the shared table footer.
Ant Design Vue and Vuetify use their native pagination controls in that footer.
shadcn-vue uses Reka UI pagination with its existing shadcn buttons.
Set `options.pagination` to `false`, `true`, or an object with `pageSize`
and `pageSizeOptions`. The whole element setting overrides
`config.jsonformsExtended.array.pagination`. Tables and AG Grid default to
five rows per page. The starting size stays available in the selector even
when it is absent from `pageSizeOptions`. Expandable arrays and ListWithDetail
start unpaginated and show a footer when pagination is enabled. Page changes
preserve the selected ListWithDetail editor, and Add reveals the new item's page.
Row details respect the collection's resolved editing permissions. A stale
dialog stays open for inspection and locks edits throughout its private draft.
AG Grid can override enablement, size and choices
independently through `agGridOptions` and uses the same footer.
**Go to first error** focuses an affected visible column after settling any
pending edits. Table and grid error jumps proceed only if the tracked item still
has a displayable validation error. If an affected grid field is hidden, the action reveals the row and
opens its configured detail view.
Its colors follow the renderer family's theme. Vuetify uses the nearest
theme provider, including named palettes.
Set `options.vuetify["v-ag-grid"].theme` to give the grid a specific palette.
The grid selects that palette's light or dark variant as the enclosing mode changes.
With `agGridOptions.paginationAutoPageSize: true`, the footer follows the
grid's calculated page size and hides the manual size selector.
When an AG Grid column filter or Quick Filter hides a newly added row, the grid
keeps the filters and displays a notice. Choose **Clear filters** to show the
new row on its page and move keyboard focus to it.

In restricted tables, collection editors, tuple tails, array choice
controls, and mixed and recursive trees, deletion preserves a satisfied
`contains` minimum when the active validator can evaluate the
array on its own. This includes `allOf`, local JSON Pointer references, and
applicable `$ref` siblings on referenced collections and tuple tails.
AG Grid can open on a referenced root array or a referenced array
property. It checks the entire selected batch before removing rows.
In restricted collections, Add and Delete also honor the applicable
`maxItems` and `minItems` across references and `allOf` branches.
Document-dependent matching elsewhere in the
schema does not disable a guard for an independently evaluable constraint.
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

The Additional properties section lists keys rejected by
`additionalProperties` validation with their translated messages. Existing
keys remain available for correction. A valid rename keeps the value and
clears the rejection.
For Draft 2020-12, a named `unevaluatedProperties` error identifies the key
in the Additional Properties notice or the object’s validation message.
A limit-only `unevaluatedItems` error stays at the array. The renderer keeps
existing values and applies the usual editing permissions.
Additional Properties and mixed-tree Rename use the active validator’s regular
expression settings for `patternProperties`. Unicode names use the same
matching rules for admission and for selecting their value editor.
For `propertyNames` errors, the key has its own validation indicator and
tooltip. Rename checks the key when the editor opens and gives feedback while
an invalid name remains in the draft.

When a mixed field offers Integer and Number, changing the editor preserves an
existing numeric value. Selecting Integer for a fractional value shows a local
error while the Number branch can still validate the stored value. Mixed-type
confirmation uses `options.confirmation.typeChange`, then the mixed renderer
policy and the default in `config.jsonformsExtended.confirmation`. The default
behavior asks for confirmation before discarding a nonempty object or array.
Selecting Null stores JSON null. The Clear action removes an object property
and is unavailable for array positions.
The mixed type selector, editors, and tree actions share the root control's
effective read-only state, including on referenced schemas. When a control
becomes read-only, it cancels any pending type-change confirmation.

Ant Design Vue, shadcn-vue, and Vuetify use the shared mixed tree. The detail
editor stays open while search or primitive visibility hides the selected row. Removing
an earlier array item adjusts the selected descendant's path. Mixed-tree Rename
uses the same name rules as the additional-properties editor and refreshes the
value control for the new name. The tree uses the owning object's declared
properties, matching patterns, and applicable constraints from `allOf` and
`$ref` siblings for the selected editor and property actions. Tree actions
also retain those constraints when the mixed control opens directly on a
referenced property. Imported keys that fail `propertyNames` show a translated
tooltip. Rename checks the current key when it opens and shows feedback as
the draft changes. An isolated editor handles exact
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
The **Additional items** section reports errors across its pages and links to
the first invalid trailing item. Enable `showValidationIndicatorCount` to
include a count. Set `config.jsonformsExtended.hideArraySummaryValidation` to
hide the notice. When the schema forbids trailing items, the translated error
appears both beside their removal controls and at the tuple boundary.
An inline `options.detail` layout can group or reorder positions using scopes
like `#/items/0` or `#/prefixItems/0`. A position omitted from the layout
stays in the data and its validation errors appear at the tuple boundary.
Complex positions show a summary and open a private draft through their Edit
button. The position's UI-schema registry supplies detail and summary where
configured. Each renderer family uses its own dialog and action buttons.
Apply commits the draft once and Cancel discards it. Direct registrations of
the shared tuple renderer use a native dialog.
