# Vue demo examples

The Ant Design Vue, shadcn-vue, and Vuetify demos share fixtures, localization, and Monaco setup through [`jsonforms-vue-demo-common`](../packages/jsonforms-vue-demo-common/README.md). Each demo can display a form through direct Vue rendering or its Web Component.

## Open a demo

Run the relevant `pnpm example:<family>:dev` command after building the libraries. The family names are `antdv`, `shadcn`, and `vuetify`. Run `pnpm pages:preview` to build and serve all three behind the [Pages selector](../apps/jsonforms-vue-pages-shell/README.md).

The sidebar starts with **Spec examples**, loaded from the published Extended
Spec catalog. Each fixture has a `spec-<id>` link. **Example source** also
offers **JSON Forms originals** with `jsonforms-<id>` links, and **All examples**
includes the Vue-specific examples and any imported form. Search filters the
selected source. Switching sources preserves the open form and its edits.
The [published catalog adapter](../packages/jsonforms-vue-demo-common/src/examples/publishedCatalog.ts)
loads the shared fixtures. It binds generated translation keys by schema or
UI schema path on the demo copies and preserves authored `i18n` keys.
The [Vue example list](../packages/jsonforms-vue-demo-common/src/examples/index.ts)
adds local fixtures and host enhancements.

In **Job Application**, **Toggle Theme** switches the demo to the opposite of
its active light or dark theme. Switching between direct Vue and Web Component
mode retains the chosen theme and the current form data.
The [standalone Vuetify action script](../packages/jsonforms-vue-vuetify-webcomponent/src/examples/actions.js)
can also be copied into hosts such as the VS Code extension.

The **Demo** and **Demo and Data** tabs show the total error count in both
host modes. Hover or use keyboard focus to see schema errors and additional
errors separately. The messages include paths for nested fields and identify
the source of additional errors when it is available. A pending indicator
appears while validation or a staged edit is outstanding.

In Settings, choose **Demo and Data** to view the form and the Data editor
side by side. When the workspace is 700 CSS pixels wide or less, the editor
stacks below the form. Widen the workspace or close the examples sidebar to
restore the previous split size.

Under **Locale**, **Browser language** follows the browser's current language
and preserves the open form and its edits when the language changes. The demo
remembers this choice across reloads. Choose English, German, or Bulgarian
to keep a specific language.

In **Table Cells (scalar & composite)**, the Badge number column displays a
separator. Edit a badge and export the form to see the stored six-digit string.

In **Spec: Additional errors: server and editor**, **Submit (rejected)** simulates a server
response locally. Editing Email or Phone clears only the error for that
field. In **Reported**, Monaco contributes its own error until the JSON
is valid.

In **Spec: Pre-touch error filtering**, enable **Filter errors before touch**
in Settings to hide configured field messages until blur. The validation
count still includes those errors. The **Field override** tab shows a control
that opts out and keeps its required message visible.

In **Spec: Array detail modes: generated and registered**, compare the default table with generated,
registered, and inline item editors. Editing a registered detail preserves
fields omitted by its layout. **Spec: Additional items pagination: shipping** shows a
tuple that enables paging locally alongside one that inherits the form-wide
setting to show every item.

In **Spec: Split layout**, compare weighted panes, keyboard resizing, and a
fixed boundary. In **Three panes**, turn off **Show team pane** to see the
remaining panes divide the available space.

In **Spec: Button actions**, switch languages from the **Action** tab and
try **Submit slowly** to see how a pending action prevents repeated presses.
The **Script** tab runs a string with permission from **Config**. The
**TypeScript** tab runs trusted functions directly from the in-memory UI schema.

In **Spec: Validator profile (Ajv)**, the Data tab and form export include
values normalized or initialized by Ajv. Change the locale to compare
validator wording and translated schema messages while keeping the same data.

In **Spec: Destructive-change confirmation**, deleting a project note or an
order line prompts for confirmation. Scratch lines use an element-level setting
that deletes immediately. The other tabs show confirmation for nested items,
type changes, branch changes, and AG Grid batch deletion in all three Vue demos.

In **Spec: Object control**, compare generated fields, an explicit detail,
and a registered Address layout. **Object validation** shows where the renderer
reports a missing preference, a rejected property, and a missing cost centre.

In **Spec: Tree: maximum five levels**, each folder opens a nested form. Level five
has no available child slots. Paste a sixth level into the Data editor to see
validation report the overflow while preserving the supplied data.

## Share a demo URL

Use `#/examples/<name>` with a percent-encoded example name. Parameters can
appear in the main query or after the example hash. The hash query takes
precedence. For example, `#/examples/spec-signature-capture?use-webcomponent=true`
opens Signature Capture in Web Component mode. Use `active-tab=uiSchema` to
open the UI Schema tab. When the URL omits `drawer`, the sidebar opens at
1280 CSS pixels and above and closes at narrower widths. `drawer=true` and
`drawer=false` keep the chosen state across viewport changes.

Switching between the Vue and Web Component previews preserves the running
form's data and settings, along with unapplied text in the Data editor.
Browser Back and Forward restore the example and workspace tab from the URL.
While the demo stays open, returning to an example restores its last applied form data.

## Import and export forms

In the JSON Forms editor, use **Save As** to create an embedded `.form.json`
file. Open it with **Import form** in any Vue demo to compare renderers. The
form and its Schema, UI Schema, UI Schemas, Data, Config, and
Internationalization tabs switch to the imported example. **Export form**
downloads the JSON currently in those tabs, including any edits you have
yet to apply.

**Apply** updates only the current tab's value. Config and Internationalization
accept JSON objects. Schema accepts a JSON Schema object or boolean, UI Schema
expects an element with a type, and UI Schemas accepts an array of registry
entries. If the editor reports an error, the form keeps the last applied value. **Reload**
restores the example text in the editor. Apply it to update the form.

Importing a file with only `data` infers the form from that value. Exporting
the result leaves `schema` and `uischema` absent until you supply them.

The file uses `schema`, `uischema`, `uischemas`, `data`, `config`, and `i18n`
as top-level keys. `i18n` is the on-disk translation dictionary. Web components
accept that dictionary through their `translations` property. Demo imports
support embedded parts and named UI schemas. Files with external resources,
executable UI schema testers, or script evaluation enabled require editing
before import.

Registry entries can also use the published examples' JSON `match` descriptors.
For example, a match with `schemaPointer` set to `/title`, `equals` set to
`Address`, and `rank` set to `10` selects the registered Address layout.
These matches can be exported and imported with the form.

## Infer a form from JSON

In **Spec: JSON editor: any JSON type**, the explicit empty schema allows any JSON type.
Clear the Schema editor and apply it to infer fields from the current data.
Restore `{}` and apply it to return to the generic editor. Applying a blank
Data editor clears the value. Applying `null` stores JSON null.

The **Spec: JSON inference: paste data without a schema** demo starts with an empty Data editor and an
omitted schema. Apply any JSON root value in the Data tab to infer its editor.
Replacing the value can change the root type. The Schema tab stays blank until
you apply an authored schema. An explicit empty or boolean schema retains its
own validation behavior across data replacements.
When a web-component host sends back a serialized copy of the latest edit,
inferred fields and their validation stay in place. Sending a different data
sample refreshes the inferred schema.
Clear the UI Schema tab to use the default layout. A generated root object
with dynamic properties includes the property editor, even when the sample
is `{}`. Adding a property writes to the Data tab without authoring a schema.
Keys such as `a.b` and the empty string have separate value editors that
preserve the original property name.
Arrays with `items: true` or an item type such as `["boolean", "null"]` use
the mixed editor for their generated item details. Open an item to select a
type or inspect its nested values. Inline and registered item details keep
their authored presentation.

## Edit a JSON Schema document

**Spec: Draft-07 metaschema** uses the official metaschema to validate the
inventory schema in the Data tab. Expand the tree to edit nested subschemas,
or apply `false` in the Data tab to author a boolean schema.
