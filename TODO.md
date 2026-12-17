# Vue toolchain and renderer parity

This is the working plan for aligning Vue with the sibling React and Svelte repositories.
Implement shared behavior once and run the same fixture through all three
registries. Keep framework-specific presentation in each renderer package.
Use [JSON Forms Extended Spec 1.3.0](https://github.com/kchobantonov/jsonforms-extended-spec/blob/v1.3.0/docs/spec.md) as the
behavioral contract and keep this file up to date with measured results.

## 1. Align the workspace and its public names

- [x] Compare the sibling workspace catalogs, Vite+ configuration, pnpm commands, Changesets workflows, Fallow settings, package boundaries, and coverage reporting.
- [x] Align Vite+, its Vite alias, and Vitest together. Keep the Vue SFC plugin and `vue-tsc`. Remove the unused JSX and Vue DevTools plugins. All production builds and type checks pass.
- [x] Add the familiar `pnpm` commands for build, example development, lint, formatting, coverage, Fallow, and release rehearsal. Keep the existing per-family demo entry points.
- [x] Align the custom elements and standalone bundle names. Existing public npm names follow the sibling structure with the Vue-specific `antdv` token. The Vuetify element and standalone entry are now `jsonforms-vue-vuetify` and `jsonforms-vue-vuetify.js`.
- [x] Add a side-effect-free `/define` entry beside the default auto-registering bundles. The shared Vue registration helper creates a constructor per tag and snapshots its defaults. The `manual-custom-element-registration` vector verifies pre-upgrade inputs, a second tag, first-registration precedence, explicit false and null overrides, reset on attribute removal and undefined, isolated mutable defaults, preserved callback and service identity, and rendered fields, events, slots, and styles. Downstream tests resolve the manual declarations from all three tarballs.
- [x] Add one root format and lint policy and a Fallow configuration that recognizes the public packages. Establish lint and Fallow baselines.
- [x] Resolve the workspace lint warnings and Fallow dead-code findings.
- [x] Share Ant Design Vue and shadcn-vue control composition and schema dispatch, and share array table pagination, row details, and column titles across all three renderer families. Fallow reported 205 clone groups and 6,442 duplicated lines, down from 213 groups and 7,037 lines.
- [x] Share Ant Design Vue and shadcn-vue layout child dispatch and tester ranks for object controls, suggestions, and array choices. The focused layout, conditional-field, suggestion, and array-choice checks exercise the existing native renderers and Ant Design Vue column options.
- [x] Share the additional-property editor and pager bindings across all three families. The Fallow audit against HEAD found three fewer clone groups and 150 fewer duplicated lines in the changed files.
- [x] Share numeric and duration control and cell bindings across all three families. The framework adapters keep their native fields, pickers, and buttons.
- [x] Use Ant Design Vue's Table for ordinary array tables, with the shared column resize handle and collection state. Verify column sizing, pagination, and row details for all three Web Components with `node scripts/webcomponents.test.mjs --tables-only`.
- [x] Apply the shared `arrayTable` delete policy in the three ordinary table renderers. The focused table tests verify native dialog cancellation and focus, stale target rejection, policy precedence for a zero value, and the minimum item count.
- [x] Apply the shared delete policy to expandable arrays and ListWithDetail, preserve the active item after moving or deleting a neighboring row, and select a newly added list item. Run the focused Chromium checks with `node scripts/webcomponents.test.mjs --collections-only`.
- [x] Initialize object items from property defaults in locally referenced `allOf` branches. Chromium checks that rendering leaves empty collections untouched, explicit Add preserves false, properties without defaults remain absent, and successive items receive independent array defaults. The fixture covers ordinary tables, expandable arrays, ListWithDetail, tuple tails, and Vuetify AG Grid.
- [x] Resize the ListWithDetail panes by keyboard and pointer in all three Vue families. The same Chromium checks verify that the selected editor and pane ratio survive responsive stacking and that read-only forms still allow resizing.
- [x] Keep long ListWithDetail labels on one line without widening the list. Chromium checks truncation, room gained by resizing, visible row actions, bounded scrolling, and the full value in the selected editor.
- [x] Use each Vue library's buttons and size selector for collection pagination. The focused `--tables-only`, `--collections-only`, and `--tuples-only` Chromium runs verify the shared pager in ordinary tables, Vuetify AG Grid, expandable arrays, ListWithDetail, additional properties, and tuple tails.
- [x] Share the Ant Design Vue and shadcn-vue demo host, editor models, settings state, and responsive panes. Verify the affected demos in direct Vue and Web Component modes with `node scripts/webcomponents.test.mjs --demo-workspace-only`.
- [x] Share the demo home, workspace, and editor layout styles between Ant Design Vue and shadcn-vue. The `--antdv-shell-only` and `--shadcn-workspace-only` checks exercise the native settings and responsive navigation in both host modes.
- [x] Share the Ant Design Vue and shadcn-vue Vite setup. The `--demo-subpath-only` check serves all three demo builds under a URL prefix and exercises Monaco worker loading and JSON editing in direct Vue and Web Component modes.
- [x] Share the Ant Design Vue and shadcn-vue Web Component build configuration and the Node polyfill settings across all three Web Components. The packed browser checks exercise font assets and Monaco workers from the published entry points.
- [x] Use Ant Design Vue Collapse for structured mixed values in tree and nested layouts. The focused `node scripts/webcomponents.test.mjs --antdv-mixed-only` run verifies independent type selection and keyboard disclosure, retained tree state, and locked-open panels.
- [x] Use native Select for mixed values in Ant Design Vue and shadcn-vue. The focused `node scripts/webcomponents.test.mjs --mixed-selectors-only` run verifies numeric type intent, destructive confirmation, clearability, required validation, keyboard focus, and both structured layouts. The standalone `--mixed-type-only` check verifies that an unresolved edit survives an attempted type change.
- [x] Cancel stale mixed type changes when the owning array row is replaced, even if the field value is unchanged. The shared `mixed.spec.ts` cases exercise an open confirmation and a replacement that occurs after pending edits settle.
- [x] Cancel pending choice-card and oneOf confirmations when the owning array row is replaced. The shared `choice-cards.spec.ts` cases keep the confirmation open after a neighboring row is added and close it when a replacement row has the same branch data.
- [x] Use Vuetify expansion panels and confirmation dialogs for mixed values. The focused `--vuetify-mixed-only` browser run verifies independent header controls, retained tree state, a full-width unselected field, required validation, and keyboard focus after clearing. Add `--demos` to verify the published fixture in both Vuetify demo host modes.
- [x] Put the Show and Hide primitive values action on the mixed tree root in all three families. The focused `--mixed-selectors-only` browser lane checks the tooltip, keyboard focus, empty search results, and retained detail edits. Add `--demos` to replay the published fixture in both host modes.
- [x] Bound the mixed tree and detail viewports in all three families. The focused `--mixed-selectors-only` lane checks independent keyboard scrolling, horizontal tree overflow, and responsive stacking while preserving the detail value.
- [x] Put a native View icon beside nested mixed selectors. The focused browser checks verify label placement, keyboard navigation to object and array editors, and type changes on the selected node. The published demo fixture also exercises navigation to a dynamic array property.
- [x] Add native breadcrumbs to the three mixed-value detail panes. The focused browser checks verify keyboard navigation to ancestors, an icon-only root, literal property names, array item labels, and a non-interactive current segment.
- [x] Show the resolved type for single-type selections in mixed-value detail panes. The focused browser lane checks references, literal names, fixed nulls, and responsive layout. The type selector for a fixed complex value spans the detail pane above its editor.
- [x] Separate the Ant Design Vue and shadcn-vue mixed tree panes from their renderer templates, following Vuetify's component structure. Share branch dispatch through the common binding and retain Ant Design Vue Collapse and the shadcn-vue accordion and resize controls. Fallow reports zero health findings or clone groups in the changed mixed-renderer modules.
- [x] Resolve Fallow complexity and duplication findings with focused behavior checks.

## 2. Establish release and development checks

- [x] Add a fixed Changesets group covering all nine public packages, changelog templates, a breaking changeset for Vuetify, and CI and release workflows. Keep the demo packages private.
- [x] Rehearse Changesets versioning in a temporary copy of the workspace manifests and release notes. The current changesets produce synchronized 2.0.0 changelogs for all nine public packages. The four private packages retain their versions. The versioned workspace passes the frozen lockfile check.
- [x] Validate the frozen lockfile, local format and lint commands, release plan, package tests, production builds, type checks, and temporary npm tarballs. Exercise all three custom-element bundles in Chromium, including a form edit and the Monaco JSON worker under a URL subdirectory, directly from the build and from the tarballs.
- [x] Verify packed ESM and CJS renderer consumption with a browser bundler, published CSS imports, and downstream declaration resolution for all nine packages.
- [x] Recheck the 1.3.0 release policy, pack all ten current public packages, and verify downstream declarations and ESM/CJS consumption. The packed Chromium tuple checks also verify that the Ant Design Vue action tooltip leaves neighboring dialog triggers clickable.
- [x] Replay mixed-tree property-name feedback after the neighboring editing cases in the packed Web Components. The hover check re-enters the warning marker if the page scrolls it out from under the pointer between the hover and the tooltip's opening delay.
- [x] Wait for the cron hour picker to expand before checking whether it offers search. The Ant Design Vue regression checks selecting hours 9 and 17 after the input and picker adornment fixtures in the same page.
- [x] Scroll the bottom row-detail divider into view before dragging it in the packed browser checks. The focused `--table-row-details-only` suite verifies the starting allocation and that a downward pointer drag enlarges the table pane.
- [x] Verify the newer file, password, and collection regressions from the published archives for all three Web Components. The focused packed suites check live file feedback translations, OTP focus and caret restoration, and Add/Remove guards with native button overrides.
- [x] Verify presentation renderer declarations against downstream Vue types. The spacer, image, and separator registry entries reference their component declarations directly. The packed consumer type check catches regressions across all ten packages.
- [x] Verify that the editor, HTML, CSS, TypeScript, and JSON Monaco workers are available under a non-root path in standalone builds and tarballs. The JSON tests also exercise schema diagnostics.
- [ ] Verify the workflows on GitHub and the Changesets release PR before publishing.
      The checked-in setup and release inputs match the published action
      manifests. [Vite+ setup v1.21.2](https://raw.githubusercontent.com/voidzero-dev/setup-vp/v1.21.2/action.yml), [Changesets action v2](https://raw.githubusercontent.com/changesets/action/v2/action.yml).
- [x] Make the README a sibling-style entry point covering the renderer families, package names, commands, public artifacts, spec status, and coverage.

## 3. Adopt the spec and share implementation where it helps

Before changing Vue renderer behavior, check the pinned spec, its
implementation pitfalls, and the corresponding React and Svelte code. Run
the same reproduction in both sibling workspaces when a discrepancy appears.
Record the versions and observed behavior. Ask for clarification when the
spec leaves the expected behavior unclear.

- [x] Pin the published `@chobantonov/jsonforms-extended-spec@1.3.0`. Load the original Numeric Controls schema, UI schema, data, config, and translations in every demo. Test the registered fixture and locale changes in each catalog.
- [x] Discover every published fixture in the shared demo catalog. Keep Vue host enhancements on their existing routes and keep older original-example links working. Chromium checks the initial Spec filter, the canonical Kitchen Sink and original Control Options routes, and a live edit that survives switching the navigation source in both host modes.
- [x] Wrap long example names in the sidebar and workspace heading, including imported filenames without spaces. `--example-sources-only` checks desktop and 390-pixel layouts, keyboard activation, focus restoration, and retained form data in both host modes of all three demos.
- [x] Connect the published browser-applicable behavior vectors to the renderer harness. The installed catalog contains 94 vectors. Package and Chromium tests load individual cases as well as grouped conditional layout, template, and signature cases. The styling no-op vector applies to non-DOM renderers. Vue tests the HTML styling contract through placement and interpolation. Use the capability matrix for the scope of each verified behavior.
- [x] Build a per-family capability matrix from the spec, implementation guide, renderer selection rules, and behavior vectors. The [capability evidence](#renderer-capability-evidence) covers the three registries and their browser hosts.
- [x] Establish `jsonforms-vue-renderer-common` for base renderer behavior shared across families, `jsonforms-vue-extended-renderers` for extended features, and `jsonforms-vue-demo-common` for demo fixtures and shared shell state. Track the remaining presentation work below.
- [x] Audit the installed `@jsonforms/vue-vuetify` registry against the spec with the real Vue dispatcher. Keep upstream ordering and use the local mixed renderer and masked text support. Maintain the control overrides in `src/overrides/` and record the dispatch evidence below.
- [ ] Implement feature slices across the families using the same fixture and expected behavior. Start with ordinary controls, clearing, labels, descriptions, adornments, and actions, then layouts, composition, and collection/detail behavior. Verify keyboard, read-only, invalid/missing values, external replacement, translation, and narrow screens where applicable.

## 4. Verify interaction parity and coverage

- [x] Compare the Numeric Controls example in Vue and React for Ant Design and in Vue, React, and Svelte for shadcn. Inspect the same field in Vuetify.
- [ ] Extend the comparison to small screens, labels, local errors, dialogs, keyboard focus, and action button placement. Use the portable spec and native widgets to resolve differences.
- [ ] Extend the Chromium harness to exercise the same spec fixtures in direct Vue and web-component modes. The built-app harness exercises JSON Inference, Monaco Editor, Table Row Details, Combinators, Template Languages, Mixed Control, Recursive tree, Recursive object, Nested schema resources, Temporal Controls, AnyOf Simple, Choice Controls, Categorization, Group Layout, Array Choices, Input Adornments, Cron Control, Boolean Controls, Null Control, Horizontal Layout Sizing, the published Layout Sizing fixture, Split Layout, Conditional Fields, Label Interpolation, and the Job Application theme action through both modes in each renderer family.
- [x] Measure browser and package coverage against the same source inventory. CI uploads both the package report and the combined LCOV.
- [x] Reach 85–88% line coverage with interaction-focused tests. Keep per-package numbers and the list of unverified spec cases visible.
- [ ] Prioritize uncovered runtime behavior in Monaco, dynamic defaults, generated schemas, and renderer integration. Replay worker and theme changes in Monaco with the same examples across families, and test generated forms with real user changes and host validation.

## Spec 1.3.0 follow-through

- [x] Load the published Signature Capture and Code Editor fixtures in the shared demo catalog.
- [x] Exercise signature capture and unencoded JSON editing in the three standalone Web Components with `node scripts/webcomponents.test.mjs --spec-1.3-only`.
- [x] Exercise direct URLs and back/forward navigation in all three demos, in direct Vue and Web Component modes, with `node scripts/webcomponents.test.mjs --navigation-only`.
- [x] Preserve the previous workspace tab and committed form data when navigating back across examples. The navigation check opens a different example from the UI Schemas tab and returns to the edited form in both host modes.
- [x] Resolve the drawer default against the current viewport and retain explicit URL settings across resize. The `--navigation-only` check verifies desktop and mobile defaults, compact drawer activation and Escape, stable URLs, and preserved form data in both host modes of each demo.
- [x] Remember Browser language as a locale preference and apply live browser language changes. `--demo-browser-locale-only` uses the published Job Application in both host modes of each demo to verify translated labels, preserved edits, reload persistence, and explicit language selection.
- [x] Apply the published Job Application theme and language actions to the form alone. `--published-job-actions-only` checks that the shell keeps its own theme and language, form data survives both actions, and the Ractive heading updates with the translated controls in direct Vue and Web Component modes for each renderer.
- [x] Verify custom fonts with the published schema, initial data, and Patrick Hand asset. `--published-font-example-only` checks two independently editable forms, an unchanged shell font, and font retention after removing the first form in both demo host modes. `--fonts-only` also checks imported font order and conditions in the three standalone elements, and confirms that iframe adoption uses the destination document's fetch.
- [x] Replay the 1.3.0 slider fallback grid, accessible presentation, keyboard, pointer, singleton, and available clear actions across all three families. The standalone harness runs them with `--slider-only`. The regular demo suite checks slider interaction in both host modes, including Vuetify's native value label on hover and drag. The package suites also verify open bounds, decimal steps, and precision diagnostics. Chromium isolates widget commits from validator default assignment.
- [x] Replay signature capture and embedded JSON in the built demos with `--demos --spec-1.3-only` and in all three npm tarballs with `--packed --spec-1.3-only`. The checks exercise PNG capture, cancel and clear, theme and width changes, export failure recovery, external replacement, read-only and preview policy, exact JSON string commits, and sibling Monaco schema disposal.
- [x] Verify Monaco's `host` and `port` property suggestions in both demo host modes, the three standalone elements, and npm tarballs. Check ordinary string, file, and explicit plaintext selection with the same schema in the standalone and packed elements.
- [x] Verify signature splitter resizing, preview aspect fitting, PNG size and decode rejection, policy rejection without value mutation, and ink option fallback in the standalone and packed elements.
- [x] Extend the `signature-capture-presentation-and-ink` and `signature-capture-layout-width` checks in `--spec-1.3-only`. Chromium verifies the localized activation button, exported transparency, explicit paper and ink after a theme change, and matching draft and preview placement across the three standalone Web Components.
- [x] Verify that a pending signature export is discarded after external replacement, cancellation, loss of edit permission, or disposal. Reopen a saved PNG in a new read-only form and decode the unchanged preview.
- [x] Verify that an explicit form flush leaves a signature draft staged and that rebinding the control discards an in-flight export.
- [x] Associate visible signature validation and field descriptions with the signing button and control group. The `--spec-1.3-only` checks resolve the referenced feedback, verify that the invalid state clears after acceptance, and check the localized required message in both demo host modes across all three renderer families.
- [x] Keep keyboard focus in the signature editor after Clear drawing. The `--spec-1.3-only` checks verify that Enter moves focus to Cancel and Escape returns it to the activation button. The standalone test also verifies that an uploaded PNG previews byte for byte in the signature control. The demo tests exercise focus in both host modes.
- [x] Keep the file renderer for referenced `byte`, `binary`, and Base64-encoded strings even when the control requests signature capture. The file selection tests verify renderer applicability and the distinct storage formats.
- [x] Verify keyboard access to Vuetify's native temporal picker buttons. The `--temporal-only` browser checks cover translated mobile tabs, arrow-key navigation, and focus restoration on Escape in ordinary forms, tables, and AG Grid. The demo check opens and dismisses the calendar by keyboard in both host modes.
- [x] Keep the month grid localized during a host locale change. The `--calendar-period-locale-only` check verifies translated month labels, retained focus, and unchanged date-time values in all three Web Components.
- [x] Revalidate staged Vuetify time selections when the host changes clock bounds or allowed minutes. The `--clock-drafts-only` browser checks keep the draft visible, block Apply and host actions while it is invalid, and commit it once it becomes valid again. They cover standalone controls and AG Grid cells.
- [x] Keep staged Vuetify date-time selections out of form actions when the host switches to immediate mode. The `--date-time-mode-change-only` check covers ordinary fields, table cells, and AG Grid cells and verifies that a subsequent immediate edit still commits.
- [x] Reset staged Vuetify date and time pickers when the host changes confirmation mode. The `--date-mode-change-only` and `--time-mode-change-only` checks switch to immediate mode and back to confirm that a previous draft cannot reappear.
- [x] Refresh open shadcn-vue temporal pickers after committed replacements and discard staged selections on confirmation-mode changes. The `--shadcn-clock-host-updates-only` checks cover ordinary time and date-time fields and table time cells.
- [x] Keep `oneOf` tabs unselected when only shared fields are present, even when a branch supplies defaults. The `--oneof-only` browser checks cover keyboard entry, explicit activation, host replacement, and branch confirmation across all three libraries.
- [x] Keep the label, help, enclosing fields, and validation visible for a single composition branch. The `--branch-feedback-only` checks exercise a direct `anyOf`, a direct `oneOf`, and a single choice-card branch in each family.
- [x] Discard mixed-tree Rename drafts when a rule hides the control. The `--mixed-tree-property-names-only` browser check hides and shows the tree during an invalid rename and verifies that the original key, value, and translated validation remain available.
- [x] Close a mixed-tree Delete confirmation when a layout change removes its target or the host makes the target read-only. The `--mixed-tree-delete-context-only` browser check verifies that either change preserves the row and that a fresh confirmation can remove it once editing is available again.
- [x] Discard an open tuple draft when the host switches to read-only. Packed Chromium tests verify focus restoration, unchanged form data, and reopening the value for inspection without blocking form validity.
- [x] Apply the same read-only transition to composite table-cell dialogs. Packed Chromium tests cover ordinary tables and Vuetify AG Grid, including nested editing and focus restoration.
- [x] Preserve recursive-tree selection when the renderer is rebound with a former child path as the new root. The recursive-tree package suite verifies the new root remains selectable after host replacement.
- [x] Use live JSON Forms translations in ordinary array tables. The `--tables-only` browser checks switch the locale while the table is mounted, verify translated actions and empty text, and add a row by keyboard across all three libraries.
- [x] Load Ractive on demand and distinguish an unavailable engine from invalid template source. The `--templates-only` browser checks verify both diagnostics and keep ordinary controls editable after a failed load. The published Template Languages demo passes in both host modes.
- [x] Load the published Button Actions example in both demo host modes and add its TypeScript tab. Run `--demos --spec-button-actions-only` for locale switching, pending actions, action precedence, and string and function scripts. Run `--adapter-operations-only` to verify the event argument and `this` binding, duplicate activation, and the string-only permission gate in the standalone Web Components.
- [x] Verify the Job Application locale action in both host modes across all three demos. The fixture switches to Bulgarian, changes hosts, and returns to English while preserving the edited applicant name and active theme. Vuetify's language selector uses a translated accessible name.
- [x] Share the locale action across the portable Template Layout example and both Vuetify template examples. The `--demos --templates-only` checks switch the Vuetify examples from English to Bulgarian and back while retaining the edited name in both host modes.
- [x] Keep the form mounted across form-only and full-workspace transitions. The Job Application fixture verifies that the same field remains editable, edits made in form-only mode persist, and returning to the workspace restores the previously selected tab.
- [x] Share form and editor composition between the Ant Design Vue and shadcn-vue demos. Each supplies its own tabs, editor actions, and form surface. The workspace browser checks cover both host modes, including editor drafts and divider resizing through layout changes.
- [x] Keep demo workspace Monaco palettes independent of the host editor's theme. The `--demo-editor-palette-only` check changes appearance and opens another workspace tab in both host modes. It verifies that a separate host editor retains its custom palette and that changing appearance preserves the workspace draft, model and focus.
- [x] Isolate string drafts from supplied Monaco models in Vuetify demo templates. The `--vuetify-workspace-schema-only` check swaps model sources, verifies that the supplied model keeps its text and language, and checks that the temporary model is disposed.
- [x] Keep workspace diagnostics attached to the applied schema across tab changes. The `--workspace-schema-only` check verifies a diagnostic from the applied schema, undo after switching tabs, and removal of the old model and its association when changing examples in all three families. Host diagnostics and associations remain available.
- [x] Forward in-place nested data changes through the demo Web Component adapters. Package tests verify that equivalent form echoes are skipped, and that the shared Ant Design Vue and shadcn-vue adapter sends the latest data and schema when remounted.
- [x] Verify string data that resembles JSON through both the attribute and property APIs. The `--primitives-only` Chromium suite checks that the encoded strings `null` and `false` remain text and that an actual null value stays null in all three Web Components.
- [x] Bubble `change`, `validity-change`, `handle-action`, and `ui-diagnostic` across an enclosing Shadow DOM. The `--host-delegated-events-only` Chromium check verifies the same event and existing `event.detail[0]` payload reach direct and delegated listeners in all three standalone and packed Web Components.
- [x] Require a resolved string schema for date, time, and date-time editors in fields and cells. `--temporal-format-applicability-only` verifies that all three incompatible UI formats leave referenced integers editable as numbers. The packed check also exercises the documented precedence among date, time, date-time, color, and password.
- [x] Exclude draft 2020-12 tuples from the file-array tester, including tuples with string tails. `--file-tuple-applicability-only` verifies that AG Grid searches the original positional values. File selection tests cover cancellation when the host edits an attachment array in place or changes between single and multiple attachments.
- [x] Preserve nested paths and producer labels in the workspace validation summary. `--additional-errors-only` verifies hover and keyboard focus for server messages and schema and Monaco errors sharing the same summary in both host modes of all three demos. Vuetify uses its native icon and count badge.
- [x] Bind generated catalog translations to their schema and UI schema paths while preserving authored keys. `--additional-errors-only` changes locale with server errors visible, edits the translated Email field, and verifies the other field's error survives. The check runs in both host modes of all three demos.
- [x] Keep Vuetify AG Grid on its enclosing named theme. The `--grid-theme-only` check verifies inherited and explicit light and dark grid colors. The `--demo-grid-theme-only` check switches the Shrine palette while the Light and Basil grid cards retain their own palettes in both demo hosts.
- [x] Focus the invalid visible AG Grid field when revealing a row error. The `--grid-error-navigation-only` check commits a pending edit to one field and moves browser focus to the separate invalid read-only field. Hiding that column restores row-level focus.
- [x] Keep ordinary table error navigation on the same item when a pending edit commits. The `--table-error-navigation-only` check verifies the committed value and focused row in all three Web Components. Package tests cover rejecting a replacement applied during edit settlement.
- [x] Translate generated table and AG Grid column labels and resolve required markers from cell, collection, and global options. The packed `--tables-only` suite verifies live locale changes, explicit `false` precedence, and marker-free optional and row-bound columns in all three Web Components.
- [x] Name color editors and attachment choosers from their table column headings. The packed `--color-only` and `--file-array-cell-only` checks cover ordinary and AG Grid tables in all three families, including localized color headings, named read-only displays, and filename-specific attachment actions.
- [x] Provide a localized Cancel attachment action during a pending file read. The `--file-only` check verifies keyboard cancellation, chooser focus restoration, settled validity, and rejection of a late completion. Package tests verify that cancellation still stops the read when the committed file is protected from clearing.
- [x] Honor file chooser focus on mount and name the Ant Design Vue button from the field label. The packed `--file-only` check verifies the first focused control and preserves focus on a command when the form's focus setting changes.
- [x] Expose file chooser hints, committed validation errors, and required status in each family. Packed file checks verify the button's localized description and native input required state with the visual marker hidden.
- [x] Use library tooltips for compact file warnings in ordinary tables and AG Grid. Packed file checks verify hover, focus, Escape, and keyboard activation while keeping the warning button in focus.
- [x] Distinguish rejected selections and read failures with severity icons and colors. The packed tests exercise light forms with ordinary tables and dark forms with AG Grid in all three families, and verify that a failed read preserves the saved attachment.
- [x] Use the native Vuetify color palette and show the saved value in picker-only buttons across all three families. The packed `--color-only` check covers channel selection, clearing, Vuetify palette and opacity edits, rejection of transparent short hex, and editing in ordinary and AG Grid tables. The demo check verifies opening and returning focus in both host modes.
- [x] Compose the Ant Design Vue color panel from its modal, selector, slider, and actions, with the browser color chooser for selecting a color. The packed `--color-only` check exercises the named format selector, native opacity editing, rejection of transparent short hex, color selection after clearing, and both table modes.
- [x] Use the shadcn-vue popover, native select, and named slider for the color panel. The packed `--color-only` check now exercises opacity and picker-only edits in every family, including shadcn-vue preserving focus on an outside field when the popover closes.
- [x] Settle a color panel's channel draft before a form action reads data. The packed `--color-only` check verifies that incomplete text blocks the action, valid text commits without blur, and host replacement cancels ordinary and composing drafts in all three families.
- [x] Honor mount-time color focus in all three renderer families. The packed `--color-only` check verifies the textbox, picker button, and read-only swatch, keeps the panel closed, and preserves focus on a second field after data and config updates.
- [x] Expose color field hints, errors, and required status to assistive technology. The packed `--color-only` check verifies textbox feedback, Vuetify's native picker-only field wrapper, and localized required descriptions after hiding the visual asterisk in all three families.
- [x] Keep input-method composition local to color textboxes and table cells. Packed color tests verify form actions stay blocked during composition, committed text follows the configured format, and host replacement cancels the older draft. The package test verifies that a normalized no-op settles without a data write.
- [x] Show ordinary required markers by default in the renderers and demos. The `--required-markers-only` browser check covers text, multiline, suggestions, password, and numeric inputs, including a control-level `false` override, accessible required state, and preserved validation. Conditional-field demos verify the default in both host modes.
- [x] Keep ordinary text and number field names stable with required markers visible. The packed `--defaults-only` check verifies editing and validator-assigned values in all three Web Components. Both demo hosts switch validation modes while preserving the Summary editor, its value, and independently reported server and Monaco errors.
- [x] Expose required state on dropdown, searchable, multi-select, and radio widgets while keeping their accessible names stable. The `--radio-only` suite verifies checkbox-group descriptions in English and Bulgarian, unchanged validation with hidden markers, and native keyboard clearing in both demo hosts.
- [x] Publish initial validity for unresolved schemas and invalidate a previous result when references become unavailable. The packed `--schema-resources-only` check verifies additional-error updates and data preservation through recovery. Both demo hosts distinguish unavailable schema validation from the server and editor errors that remain visible.
- [x] Track the same array item when a pagination error button settles an edit. Package tests cover moved and replaced items and errors cleared during settlement. The `--table-pagination-only` check follows errors across native table pages in all three families.
- [x] Recheck errors after pending edits settle before revealing a row from a collection summary or pager. The packed `--grid-error-navigation-only` regression withdraws a server error during an inline edit and verifies that the grid retains its active filter. Unit tests cover summary and pager navigation when the affected row moves or its error clears.
- [x] Keep Monaco diagnostics scoped to a private row draft. The packed `--monaco-row-draft-only` check verifies local error feedback, draft cancellation, and reopening a moved row in all three Web Components. Unit tests verify that an obsolete worker response is discarded and that independent nested forms retain their application errors.
- [x] Keep schema and additional errors separate in action contexts, including row drafts. Packed browser tests verify that root actions receive schema and server errors separately and draft actions read the staged data and its Monaco errors. The inline list test verifies pending validation, path relocation, and removal without rewriting application errors.
- [x] Make the native Move buttons honor live item-schema read-only permissions in expandable arrays and ListWithDetail. The `--collection-reorder-permissions-only` check verifies disabled buttons and unchanged data in all three Web Components.
- [x] Resolve dead code, complexity, and duplication in the workspace Fallow report.
- [x] Resolve introduced styling and diff-risk warnings in the changed-code Fallow audit.
- [x] Use the native shadcn-vue splitter direction when a mixed tree stacks. Chromium verifies that stacking preserves the editor focus and that widening restores the pane width and divider. The table detail demo verifies centered action cells in both host modes.
- [x] Use Ant Design Vue button sizes, Space spacing, tab bar options, and drawer styling in the demo shell. The workspace follows the React Ant Design demo's leading tab alignment. Both Vue host modes exercise compact navigation, form-only mode, and browser history.
- [x] Use native Vuetify card props and spacing utilities for bare groups. The `--layouts-only` check verifies the flat card and flush title and body.
- [x] Render Ant Design Vue's List and ListItem for ListWithDetail and use shadcn-vue Button variants for additional-property actions.
- [x] Preserve Monaco JSON schema registrations across validation-only updates to the demo workspace. The Monaco unit test checks that an unchanged schema retains its registration. The Additional Errors example verifies that diagnostics publish and clear in both host modes for all three demos.
- [x] Stack the Demo and Data panes when the workspace narrows while preserving the user's split size. The `--workspace-split-only` check covers a desktop sidebar narrowing the workspace in Ant Design Vue and shadcn-vue, plus a constrained desktop workspace in Vuetify. It also covers narrow viewports in all three demos.
- [x] Keep shadcn-vue dialogs centered in RTL. Chromium verifies the Additional Properties rename dialog in the standalone element and at 390 pixels in both demo host modes. The demo regression also verifies that the navigation drawer stays at inline-start and Settings stays at inline-end.
- [x] Use the shadcn-vue FieldGroup for Additional Properties. Keep success and warning styles with the extended Button that renders those action colors.
- [x] Keep Monaco's code surface left-to-right inside right-to-left forms and demo workspaces. The standalone Monaco suite verifies focus and editor direction. The demo checks cover RTL workspace panes and editing the Config tab after using the mobile RTL navigation and rename dialogs.
- [x] Share the disabled, read-only, and tab order rules for Monaco across the Vue adapters. Packed Chromium checks that a host can remove its read-only option and resume editing the same form value.
- [x] Preserve Monaco's active selection and model when host data replaces an editor string. `--monaco-external-selection-only` verifies this through the three Web Components. `--demo-monaco-external-selection-only` applies replacement data and resumes the selected edit in both modes of each demo.
- [x] Report Vuetify Monaco load failures through a localized native alert. `--vuetify-monaco-load-failure-only --family=vuetify` blocks the editor chunk, switches locale, and verifies the stored value remains intact. Package tests distinguish construction failure from an initialization action error and verify disposal of editor-owned models.
- [x] Edit a query-derived default in the published Validator Profile demo. `--validator-profile-only` exports the manual value, clears the field to restore the default, and verifies the export in both modes of each demo.
- [x] Verify the shadcn-vue style-map classes against rendered markup. Packed layout and collection tests check the Label, vertical and horizontal layouts, bare Group, and accordion item. The Label test also verifies that a host can replace the default class. The CI-style Fallow audit resolves all nine previously flagged selectors through those checks.
- [ ] Finish the per-family capability evidence below.
- [x] Register the shared AG Grid implementation in Ant Design Vue and shadcn-vue, alongside Vuetify. Each adapter uses its library's actions, pagination and confirmation. The renderer packages and Web Components use the same registry entries, and all three demo catalogs include the published grid examples. `--demo-grid-only` verifies opening row details and navigating pages in both host modes.
- [x] Share AG Grid loading, tester selection, cell dispatch, row identity, editing, pagination, detail selection, and removal in the extended renderer package. Vuetify supplies its own layout, actions, and theme. Verify its registry, pagination, detail toggle, edit permissions, named themes, and file sorting with focused tests.
- [x] Keep the Clear value button in the keyboard sequence of checkbox and switch cells in AG Grid. Chromium verifies Tab, Shift+Tab, and Enter in all three families with `--primitives-only`.
- [x] Use the column heading as the accessible name for checkbox, switch, and null cell editors. The packed primitive checks cover explicit and generated headings and a live locale change in ordinary tables and AG Grid across all three families. The Vuetify check also verifies the unset checkbox and alignment of its native clear action in dark mode.
- [x] Name text and numeric cell editors from the same headings. The packed text-cell checks cover explicit and translated names in ordinary tables and AG Grid, alongside keyboard clearing, validation descriptions, and focus retention.
- [x] Name dropdown and searchable choice editors from their column headings, including read-only inspection. Packed checks cover explicit and translated names, read-only keyboard input, and preserved enum and oneOf values in ordinary tables and AG Grid.
- [x] Name date, time, and date-time editors from their column headings. Packed mask and read-only checks cover ordinary tables and AG Grid in all three families. Vuetify keeps the grid calendar button disabled during read-only inspection and preserves the visible required marker while exposing the date field's name in both demo hosts.
- [x] Keep text and numeric clearing in the AG Grid cell's keyboard sequence. `--text-cells-only` verifies Tab, Shift+Tab, Enter, focus restoration, localized labels, and clearing a stored zero in all three families.
- [x] Share Vuetify's temporal cell field and menu and its file and duration wrapper binding. Keep the date, time, and date-time picker behavior and widgets in their existing renderers. Reuse one Ant Design Vue schedule picker trigger and one shadcn-vue text binding for suggestions and multiline fields.
- [x] Share the Ant Design Vue and shadcn-vue numeric wrapper and list item label. Use the shared oneOf focus restoration in all three adapters. Keep the native selection and confirmation controls.

## Renderer presentation follow-through

- Share cross-renderer state and behavior through `jsonforms-vue-renderer-common`.
  Keep features unique to advanced controls in `jsonforms-vue-extended-renderers`.
  The headless package now owns options for ordinary controls, group and
  category layout, mixed values, composition, collection behavior, and shared
  validation.
- Ant Design Vue and shadcn-vue use the same form binding for single-line,
  multiline, masked, and free-text suggestion controls. Each renderer supplies
  its own input and clearing UI. Chromium coverage includes the
  `--pending-actions-only`, `--suggestions-only`, and `--masks-only` checks.
- Render interactive elements through the chosen UI library. The array-panel
  toggle, validation reveal button, and attachment actions use local buttons.
  Choice cards use each library's surface and action buttons, with shared
  radio keyboard behavior and grid placement.
  One-of renderers give adapters ownership of the field, picker, tabs, and
  confirmation dialog. Portable layout takes the adapter's layout and item
  components, and group regions take its disclosure button.
- For remaining shared templates, move interactive presentation into the
  renderer family or accept it through an explicit slot. Audit row-detail
  dialogs.
  Keep CSS for behavior such as resizing and intrinsic spacer dimensions.
  Plain HTML renderers and library-independent structural components can
  use semantic markup.
- Resolve Link labels through the same JSON Forms translation helper as React
  and Svelte. The `--presentation-only` browser check covers literal-label and
  explicit-prefix translations, the URL fallback, and plain text when the
  URL policy blocks navigation.
- Keep files compact with the library's field and inline action primitives.
  Check picker activation, cancel and clear, attachment scrolling, and focus
  restoration in both standalone fields and table cells.
- The Vue demos use the editor's embedded `.form.json` format. Use the same
  format and translation mapping when adding the workflow to the React and
  Svelte demos.

## Progress and baseline

- Vue now shares Vite+ 1.8.0, its Vite core alias, and Vitest 5.1.1 with React and Svelte. Svelte's framework-specific checks and renderer inventory inform the Vue equivalents.
- The unit and dispatcher suite has 568 passing tests in 86 files and covers 48.39% of lines, 46.92% of statements, 41.34% of branches, and 39.47% of functions. Chromium adds 5,005 covered lines for combined coverage of 85.95% (11,455 of 13,327 lines). The 85–88% target is met.
- Fallow runs in a separate CI job with its own checkout. Its unresolved-import exceptions cover the generated Vuetify extended stylesheet used by the demo and the generated shared stylesheet inlined by the web components. Registry modules deliberately reuse the name `entry` for their local registration export. The Fallow exception applies only to that name in registry entry files. The workspace report has zero static, health, and duplication findings. The CI-style change audit also has zero styling or diff-risk findings. The Vuetify Basic and Job Application samples share a standalone action script. The tuple browser checks share the form observer for changes, errors, and pending validity.
- The initial comparison at 1280 pixels found a right-side clear button in the Vue, React, and Svelte shadcn demos. Vue Ant Design only exposed steppers where React Ant Design also exposed a clear button. The Vue numeric controls now place their clear button before the stepper buttons and return focus to the input. Chromium verified the changes in standalone and packed custom elements.
- At 390 pixels, the Quantity field and clear button fit in all three Vue demos and in the React and Svelte shadcn demos. Clearing the populated zero kept focus in each input. In the local React Ant Design demo build, the page widened to 653 pixels and placed the clear button just beyond the initial 390-pixel viewport.
- Ant Design Vue, shadcn-vue, and Vuetify now share number and integer parsing, draft handling, bounds repair, and decimal stepping. Tests use actual Vue JSON Forms dispatch. Vuetify's numeric override ranks 2, ahead of upstream ordinary numeric controls at rank 1. An eligible slider uses the local schema-aligned Vuetify slider while the upstream fix is pending.
- Chromium replays the published tuple prefix, outside-enum repair, and dialog cancellation vectors in all three standalone elements. Tuple prefix filling and trailing adds initialize temporal values like ordinary arrays. The package suite replays cancellation and acceptance of a complex type replacement and checks that tuple initialization respects schema defaults.
- The published adapter operation vector verifies that all three Button renderers await the host action, suppress duplicate activation, and block string scripts without explicit permission. Vuetify AG Grid applies confirmation to the selected batch, preserves rows and selection on Cancel, and checks for a replacement before deleting. Accept removes only the selected rows and can leave the collection at `minItems`. The focused collection and Button checks also pass in the packed custom elements. The built Button demos run their opted-in scripts in direct Vue and custom-element modes.
- Button `options.fullWidth` fills its allocated cell at 360 and 600 pixels. An explicit action wins when the UI schema also declares a script, and the renderer reports that conflict. The default-denied fixture requires the portable `script.evaluationDisabled` diagnostic.
- Host actions receive imported fractional values in integer fields with their schema errors. Uncommitted fractional edits still block actions until resolved. Chromium verifies both paths in all three renderer families.
- A Button waits for pending edits and host feedback. Replacing the flushed data cancels the queued activation, while returning equivalent data lets it proceed. The focused `--pending-actions-only` lane checks both cases across renderer families.
- Hosts report `action.unhandled` when a Button command receives no callback. The adapter checks verify that the warning is emitted once per action name and leaves form validation unchanged.
- The adapter checks cover native Button colors, the shadcn-vue variant override, and keyboard activation of an icon-only action with an accessible name and title. Native appearance options preserve the command's button semantics even when the options request a link or submit control. The shadcn-vue and Vuetify checks also verify that their native disabled option prevents activation.
- The Group fixtures check the translated name of an authored header, nested and registered template placement, and the body fallback for duplicate and unknown slots. Vue templates preserve the difference between a known inactive slot and an unknown name with fallback. The presentation fixtures verify blocked link URLs and literal Markdown substitutions.
- The native input fixture covers integer precision and composition, code-point length, date drafts, and unpadded months. Temporal masks keep the authored draft when formatting would discard characters. The Vuetify regression enters `2/31/2026` and checks that the date and previous committed value remain distinct.
- Vue sliders use the same zero-based `multipleOf` policy for number and integer fields. Chromium verified that all three Vue web components display the initial value of 2 and commit 4, 6, and 10 with the keyboard for bounds 1 to 10 and `multipleOf: 2`. Recheck portable missing-value presentation independently.

### Line coverage by package

| Package suffix               | Package suite hits | Combined hits | Total lines | Combined coverage |
| ---------------------------- | -----------------: | ------------: | ----------: | ----------------: |
| `antdv-renderers`            |                651 |         1,063 |       1,188 |            89.48% |
| `antdv-extended-renderers`   |                  0 |           166 |         240 |            69.17% |
| `antdv-webcomponent`         |                 44 |            46 |          47 |            97.87% |
| `shadcn-renderers`           |                665 |         1,051 |       1,211 |            86.79% |
| `shadcn-extended-renderers`  |                  0 |           183 |         275 |            66.55% |
| `shadcn-webcomponent`        |                  0 |           151 |         199 |            75.88% |
| `vuetify-extended-renderers` |                326 |         1,816 |       2,199 |            82.58% |
| `vuetify-webcomponent`       |                 38 |           107 |         125 |            85.60% |
| `extended-renderers`         |              4,694 |         6,824 |       7,779 |            87.72% |
| `demo-common`                |                 32 |            48 |          64 |            75.00% |

Chromium runs the standalone web components and the built demos. The demo
builds compose the workspace renderer source maps, and the direct Vue runs
assert that execution maps back to each family's Monaco component. The combined
report adds the browser's line hits and retains the package suite's function
and branch counts. Add scenarios from the published behavior vectors and share
their assertions across all three renderer registries.

Prioritize shared browser scenarios for Monaco lifecycle and generated forms.
The shared and Vuetify Monaco components account for 116 uncovered lines.
The computed-default provider module now has 69 of 85 lines covered, and
the Bulgarian Ajv localization tests cover 79 of 120 lines.

### Input adornments

The published Input Adornments example runs in all three renderer families,
both directly in Vue and through their custom elements. Shared normalization
covers literal labels, ordered lists, translated text and help, and visible
fallback labels for unsupported non-decorative icons. Chromium verifies
read-only presentation, right-to-left layout, narrow screens, numeric editing,
and access to clear, step, and password reveal actions. In Vuetify selects
the suffix sits between the native clear button and dropdown arrow.
Tooltip colors follow live light and dark mode changes. Vuetify uses the
active theme's surface and foreground, including custom palettes.

Date, time, date-time, duration, and text-entry color now share the display-only
adornment contract. Chromium mounts both edges at 420 pixels, opens and closes
the native picker, verifies the stored edit, and clears the value in each
family. Ant Design Vue keeps its trailing icon on temporal fields. shadcn-vue
and Vuetify retain their leading picker trigger. Vuetify's text-field suffix
stays visible when its clear button is hidden.

The published Weight field fits at 420 and 1,280 pixels in Vue Ant Design and
shadcn-vue, React Ant Design and shadcn, and Svelte shadcn. Each stores the
same numeric edit as `3.1`.

The duration comparison at the same widths stored `PT2H` in all five
implementations. The Vue Ant Design and shadcn-vue layouts kept both
adornments separate from the trigger, as did React Ant Design and Svelte
shadcn. The local React shadcn build overlaps the leading “Keep” text with
the duration trigger at both widths.

### Cron control

The three Vue families use one six-field parser and picker model based on the
sibling Svelte implementation. The authored Cron Control example exercises
schema and UI-schema selection. The standard Vue validators register the
format, and the example emits two schema errors for the five- and seven-field
inputs. Clearing removes the property. The picker preserves aliases and
advanced day selectors, keeps the original spelling on untouched Apply, and
supports staged and immediate edits. Choosing an hour from an empty schedule
sets minutes and seconds to zero and leaves day and month unconstrained.
Chromium covers narrow placement, a host update during picking, and permission
changes while a picker or queued text edit is active. Native readonly and
disabled options can restrict editing without overriding form-level permissions.
Host actions wait for composition in either cron expression input. Chromium
checks that Clear discards late updates and that the picker keeps completed
text staged until Apply. Advanced fields stay in text-entry mode through
composition, even if an intermediate value matches a selectable choice.
Each family uses its own select, multiselect, text input, and action buttons.
The browser tests cover keyboard-accessible clearing of expression and
advanced text, resetting one selected field to Every, and keeping the stored
schedule when the draft is canceled. Vuetify focus returns to the replacement
selector when clearing switches an advanced field back to discrete choices.

At 420 pixels, the Vue, React Ant Design, React shadcn, and Svelte shadcn
standalone builds preserve an untouched `@daily` when applying the picker and
store a typed six-field expression unchanged.

### Boolean and null presence

The published Boolean Controls and Null Control examples exercise native
checkboxes, switches, and null-only controls. The shared presentation keeps
imported data, distinguishes absent values from explicit false and null, and
uses stable field-based descriptions, including when AG Grid renders cells in
separate Vue application instances.

The primitive presence and cell feedback vectors check localized switch
descriptions, replacement by the host, correction of invalid values, and
validation at the affected table cell. Clearing preserves a dynamic key or
a primitive array position. An ordinary table row keeps validation feedback
in the cell error indicator, with the collection summary in the containing
array.

Native checkbox and switch options can disable editing or make the control
read-only. Chromium checks that these options also block clearing and leave
the form value intact. Required booleans accept false even if the native
checkbox options request HTML required validation. The Boolean Controls
demo verifies that clicking the visible newsletter label activates its
checkbox in both host modes.

At 420 and 1,280 pixels, Ant Design Vue, shadcn-vue, React Ant Design,
React shadcn, and Svelte shadcn switches display the imported string
`"false"` as off with an accessible invalid-state description. Space writes
the boolean `true` in each implementation. The React and Svelte builds
also associate the validator message with their switch descriptions. The
AG Grid keeps Tab within the active checkbox or switch cell long enough to
reach Clear in all three families.

### Readonly text and combined validity

The published `core-readonly-compatibility-alias` vector runs against ordinary
and multiline text in all three families. Chromium verifies boolean priority
within config and UI options, source precedence over the schema annotation,
and the global form lock. The fields remain focusable under
`separateReadonlyFromDisabled`. Family-wide separate readonly presentation is
unsupported.

The `queued-edit-permission-change` scenario commits one edit through an action
without blur, then locks the field during a second queued edit. The command
reads the committed value and the draft clears. The
`pending-validity-without-data-change` checks observe unresolved duration
text, file reads, and Monaco language validation. Host and renderer errors
are separate from schema errors in the new event. Direct Vue tests also
exercise form-local ownership and isolation for nested forms.

### Vue data providers

`DataProvider` is a Vue extension. Spec 1.3.0 leaves external choice-provider
options outside its portable contract. The shared layout ranks above the
generic layout so it can supply remote options to its children. It responds
to URL changes and cancels superseded requests. The three selects share
option mapping and retain the current form value while loading or on failure.
They use the same loading and disabled-state bindings with their native
selects. The option fixture covers fallback labels and string values derived
from numeric zero and boolean false.
Vuetify uses the current model update event and retains its legacy injection
key and `.value` aliases for object-based URL templates without a `value` key.
The shared Chromium fixture verifies out-of-order requests, selection and
clearing, readonly state, HTTP errors, script permission and revocation,
template failure recovery, and literal URLs in all three families.

### Additional-property editors

The three families share name and mutation policies. Ant Design Vue and
shadcn-vue render their own forms and dialogs. The Vuetify rank-3 object override
wraps the rank-2 upstream ObjectRenderer, retains its declared-field detail
renderer and nesting, and replaces only the Additional Properties subcomponent.
The Monaco object control continues to use its own tester.
All three families display an authored additional-property section title and
share the translated fallback for embedded editors.

Portable browser cases edit a dotted key alongside an independently declared
nested property, edit an existing empty key, add and clear a bracketed key, and
rename and delete on a paginated object. Overlapping object patterns expose
both branches. Ant Design Vue and shadcn-vue use the existing AllOf tabs.
Vuetify displays the existing AllOf sections together.
An empty key keeps its blank label and places Rename and Remove above its
value editor. The published fixture checks that layout in all six demo modes.

Mixed-tree Rename shares the name validator, including local empty-name
precedence, schema references, and reserved names. Chromium verifies that
cross-type rename preserves an incompatible value until it is edited, and that
the new numeric control applies the intersected bounds. Both structural
branches can be edited from the selected tree detail. The suite also verifies
that an existing declared control shows errors from a matching pattern.
The inline Rename input keeps IME Enter and Escape within the composition
session. Chromium checks blur during composition, the pending form-action
guard, committing the completed key, and discarding a draft after host
replacement across the three libraries.

Additional-property pages expose error counts through the same collection
translation keys used in React and Svelte. The pager focuses the affected row,
including keys with dots, slashes, and tildes. The browser suite verifies that
unresolved drafts block page and size changes, disabling pagination shows all
rows, and the native rename dialogs return focus to the renamed row. The
published Property Pagination booking fixture is available in all three demos.

Mixed-tree descendants now use their parent object's conjunctive schema.
The tests combine referenced `allOf` declarations with matching property
patterns, and check the selected numeric editor's bounds. They also check
read-only annotations, required and declared keys, minimum property counts,
and rename rules at the actual owning object. Isolated value writes recheck
these permissions before clearing an exact key. Package tests cover prefix
items and minimum array lengths contributed by different branches.

Mixed-tree selection uses the resolved node schema and full instance path to
find registered details. The browser fixture covers declared and patterned
properties, array items, and recursive map values. It also edits a recursive
map value through its registered detail when the key contains a dot.

The selected editor applies the same key-retention policy through ordinary
core paths and through isolated editors for literal keys. Text clears to an
empty string, a boolean can clear to false, and a numeric clear keeps an
uncommitted empty draft. A selected array item retains its index, and the
mixed type selector suppresses unsetting a retained value. Chromium checks
these cases in all three families alongside ordinary clearing for a declared
property. Delete remains subject to the owning collection's restrictions.
Ant Design Vue lets its native input finish a clear event before the selected
editor can unmount. The scenario also checks for page errors when an ordinary
clear removes the focused field.

### Color control

The published Color Control example runs in all three Vue demos. Controls and
table cells share the parser, save formats, edit handling, and picker. Chromium
checks untouched imports, UI-only selection, alpha and three-digit hex,
channel-view changes, picker-only clear, read-only state, and configured cell
storage. An incomplete color draft blocks form actions. A valid queued edit
is flushed before the action reads the data.

### Tuple control

A shared rank-25 renderer owns positional arrays and explicit uniform
fixed-length tuples. Each position delegates to its normal renderer. A
position intercepts its data updates so earlier gaps can be filled in one
transaction, string clear retains the position, and invalid numeric clear
keeps a local draft. Trailing items share the additional-property pager and
use the `additionalItems` confirmation policy. Chromium checks padding and
clearing, tail insertion and removal, and corrective deletion from a closed
tuple. A direct Vue test exercises `prefixItems` with an Ajv 2020-12 validator.
The published Tuple Control fixture is registered in each demo.
The trailing-item checks also cover singleton `type` arrays and references to
typed, unrestricted, and forbidden tail schemas.
Positions declared with `type: ["object"]` or `type: ["array"]` use the same
detail dialogs as their equivalent string-valued type declarations.

The web components select draft 2020-12 from the root schema's declaration
and preserve explicit validators supplied through the JavaScript `ajv` property.
The browser suite switches between draft-07 and draft 2020-12 on the same
element, then installs and clears a custom validator. The draft 2020-12 tuple
example is available in all three demos.

Inline tuple layouts use normal layout dispatch for both positional schema
dialects and uniform fixed-length tuples. Chromium verifies position order,
authored labels and rules, invalid scope diagnostics, and validation summaries
for omitted positions. Complex positions summarize their values and stage
edits against the original schema and array index. A self-referencing
position registry entry displays a diagnostic and opens generated detail.
Chromium verifies that invalid input blocks Apply, Clear supersedes queued
edits, nested Apply remains within the outer draft, and an external
replacement discards the now-stale draft. The published tuple demo includes
its five registry entries.
An open tuple detail also marks the containing form as pending. Chromium
checks that the pending state clears on Cancel and external target replacement.

Complex tuple details use each renderer family's dialog and action buttons.
Direct registrations of the shared tuple renderer use a native dialog.
Chromium verifies that the three web components fit the dialog at 420 pixels,
discard drafts on Escape and backdrop dismissal, and restore focus after
Cancel or a nested Apply. Ant Design Vue disables tuple dialog animation
because its enter transition can move focus after a nested dialog closes.
At 1280 pixels, all three built demos show the localized Discard changes
and Save changes actions in that order and return focus after discard.
Vuetify's direct demo now parses the initial registry and reads the shared
example's translation dictionary.
Chromium checks localized Clear labels from tuple options and
registry-selected positions, plus hover and keyboard-focus guidance on the
dialog actions across all three web components.
Broader registry cycles outside tuple positions
and default handling with a host validator that applies defaults remain open.

The demos and web components share catalog lookup and parameter formatting.
The English and Bulgarian tuple error messages use AJV's minimum, including
zero, and the translator preserves empty catalog messages and undefined misses.
Chromium verified the published Tuple Control example's minimum error in all
three standalone demos. Direct Vue consumers can import the translator
without loading Monaco.

### Template composition

The published Templates and Slots fixture runs in all three direct demos and
custom elements. Named lookup preserves registry order and accepts entries
without ranked testers. The shared renderers preserve the caller's schema,
path, visibility, and readonly state. Tests cover literal slot names, duplicate
names, fallback order, sibling reuse, distinct object paths, and cycle reports.
Package tests also exercise the native slot's fallback and attribute updates,
along with Web Component projection rules for the styles and form footer slots.

The shared Ractive layout retains the existing editor node and keyboard focus
during unrelated data replacement and insertion of another occurrence of a
slot. Chromium exercises the published portable Template Layout example.
Package tests cover concurrent setup, hiding, and ownership of nested anchors.
TemplateLayout resolves an explicit language before the namespaced host
default, the legacy flat default, and Ractive. The published Template
Languages demo checks the default and unsupported-engine diagnostics in all
three direct families. The shared runtime denies Ractive and Vue evaluation
until the host enables it for trusted source. Chromium exercises permission
changes, runtime Vue compilation, missing compiler chunks, and render-error
recovery. The portable Conditional Template Slots example covers positional,
named, and explicit numeric addresses in Ractive and includes a matching Vue
native slot case. Chromium verifies inactive fallback suppression, retained
neighbor focus and selection, registered layout inheritance, and independent
nested object data paths across all three custom elements.

Chromium runs all nine names from `template-literal-child-names` through
static, dynamic, and iterated references in both engines. A Vue template's
`$slots` exposes the literal own keys, and the Ractive anchors retain the
literal names. Missing names use the native Vue slot fallback or Ractive's
empty partial behavior. An inactive `__proto__` child stays empty in both
engines. The delegated editor keeps its node, keyboard focus, and draft
while other bindings change. Ractive uses a private partial registry, and a
package test verifies that its parsed-partial cache leaves the host registry intact.

The published template URL and data replacement vectors run in Ractive and
Vue across all three families. Tightening the policy removes a relative URL and
keeps its link text, the original editor, its draft, and keyboard focus. A
replacement sample refreshes both a literal dotted key and its nested counterpart.
New URL attributes are checked against the current policy. Relaxing the policy
restores an unchanged relative URL while preserving the draft and focus. Vue
discards saved URL values after form data changes, and Chromium checks that
relaxing the policy leaves a removed binding empty. Unit checks cover the most
recent written value, detached links, and restoration of namespaced SVG URLs.

### Conditional fields

The shared projection evaluates branch conditions with the host validator and
passes an active field schema into layout renderers. Original validation and
inactive data survive branch changes. Unit coverage includes references,
allOf, dependencies, merging overlapping constraints, and a mutating host Ajv.
The projection caches reference traversal and field discovery by immutable schema
and reference-root identity. The static-work tests count reference resolution
and predicate evaluations, exercise cyclic references and schema replacement,
and check that two branches with the same visible fields can have different
required markers and constraints. A disabled owning layout filters no fields
and evaluates no predicates, even when nested layouts request projection.
An `if` without either branch does not affect field presentation or emit a
projection warning. The shared unit suite covers it inside an active `allOf`.
Chromium runs the published business, personal, and ignored-options vectors
across all three registries. An unplaced dependency field still contributes its
original validation error, and Category, Label, and Button options do not
activate projection.

The published Conditional Fields fixture renders in all three standalone
demos and exercises generated and authored object details, direct layouts,
and Draft-07 dependencies. Generated object
details discover active fields and reserve inactive names in the shared
additional-properties editor. The whole-value dispatch test checks the authored
schema in both the custom renderer's tester and its props.
Registered object details inherit the owning layout's projection. A local
opt-out on the object Control restores its authored detail. Chromium switches
the same registered detail through both branches and the opt-out.

Chromium runs the published discovery vectors for references, `allOf`, and
nullable object layouts in every renderer family. It checks branch fields and
required markers, local opt-out, retained inactive data, and original document
validation. The nullable vector switches to `null` and restores the object.
The mixed-control tester resolves the control's scope before checking its type,
so fields inside a nullable object use their own editor. The Vuetify demo and
web component use `vuetifyRenderersWithExtensions`, which uses the local mixed
renderer and handles generic masks in its native text renderer.

The Vue and React Ant Design desktop demos both reveal Nickname and remove the
VAT number field when Customer type changes to Personal. Both keep the Name
value. The Vue shadcn demo does the same at desktop and mobile widths.
At 420 pixels, the local React Ant Design, React shadcn, Svelte shadcn, and all
three Vue standalone builds preserve the authored input order through the
same Group branch change and keep the fields within the viewport. The Vue
builds retain the styled branch slot after it empties. The sibling builds in
this check emit no markers for that Group.

Chromium verifies retained focus and text selection with repeated bindings in
`VerticalLayout`, `HorizontalLayout`, `Group`, collapsible Group, and
`SplitLayout` across all three families. The same scenario runs inside a named
tab, step, and accordion section. Vue categorization now reads the current
projected category list, including edits to the UI schema and conditional
visibility. Vuetify's local vertical renderer ranks
3, above upstream's rank 2, and reuses Vuetify's container, rows, columns, and
style options for explicit Vuetify layouts. Its local Group uses authored indices in both card and
collapsible variants. The object override retains the upstream setup and
component tree with shared detail generation and property-name reservation.
The conditional continuity test starts a queued text edit before removing an
earlier conditional field. Chromium checks the draft, focus, selection, and
eventual commit in ordinary layouts, splitter panes, and Group headers and
footers. The native shadcn splitter keys its group by authored sizing so a
conditional pane can disappear while a sibling editor retains focus. Vuetify
text editors bind their pending presentation value separately
from the normalized model value. Package tests check draft settlement and
cancellation when the binding or permissions change. A Vuetify table-cell
regression also changes the host configuration while an edit is queued.

The published Categorization fixture runs in all three demos. Native accordion
headers expose one open section or an explicit all-closed state. Chromium uses
`accordion-close` and tests Enter, Space, named initial selection, reordering,
section visibility, and live collapse settings. The stepper test checks localized
labels, skipping a hidden category, and stopping at the first and last category
while the original validation error remains. Tabs, steppers, and accordions
settle active drafts before navigation and keep unresolved drafts visible.

The published object-boundary vector exercises independently selected array
items under `NoValidation`. Each item's detail evaluates against that item,
retains inactive data, and commits edits to its own path. Dispatcher tests
exercise independent nested host forms at the same root path and one
condition-evaluation diagnostic per owning object path.
Chromium also loads the empty-layout-slot and empty-Group-region vectors. The
parent styling slot retains its identity while a conditional layout is empty,
and an ordinary hide rule still removes that slot. The published placement
vector verifies order, required markers, rule precedence, and retained inactive
data in vertical and horizontal layouts, Groups, tabs, steppers, and accordions.
Vuetify's Group card puts the normalized marker on its existing child slot.
An active Group body editor
keeps focus and commits its queued edit when the last field in the cover,
header, or footer disappears. Chromium performs the checks in both Group modes.

### Schema inference

Vue, React, and Svelte use the installed JSON Forms core generator.
Core `3.9.0` represents heterogeneous arrays with exclusive alternatives.
Vue uses inclusive alternatives in generated schemas when item types can
overlap, including integers alongside fractional numbers and objects with
different property sets. Unit tests preserve exclusive alternatives for
disjoint generated types and verify authored `oneOf` validation. Chromium
checks root and nested arrays in all three web components. Vue infers exact
property patterns for literal keys that need isolated editing, including
dotted and empty keys and `__proto__`. Their inferred value constraints and
required names are retained.
Generated UI also retains the additional-property editor when a root reference
points to an object with dynamic keys. The authored schema still validates edits.

The published JSON Inference example runs with JSON Forms 3.9.0 in all three
Vue demos and web components. The browser harness replaces absent data with
object, array, string, number, boolean, and null values, including arrays
with disjoint item types. An explicit empty schema or boolean schema retains
its validation behavior when data changes. Chromium verifies in all three
families that a serialized host echo of a cleared required field preserves the
original input and its required error. A different sample updates the generated fields.
Replacing the root in the same turn as a native input event lets the widget
finish its updates before it unmounts and cancels the pending text write.
Unit tests cover repeated host echoes and inference from the latest local edit
when clearing an authored schema.

The built demo checks paste data through Monaco, clear and repair a required
field, reject malformed JSON, and round-trip the user edit to the Data tab.
They verify that the Schema tab stays blank during inference, apply and repair
an authored length constraint, then remove the constraint and replace the
object with a boolean. The generated checkbox exposes its field name to
assistive technology. The same scenario runs through direct Vue and the
custom element in each demo. Demo source maps contribute to the browser
coverage report. Clearing the Schema tab removes its Vuetify Monaco Data editor
validation without clearing registrations for other examples.
Schema, UI Schema, and Data share the same blank-input parser. Whitespace-only
content clears the authored value, while `false`, `0`, and `null` remain JSON
values. The built demos exercise this through the published Inference fixture.
The demo hosts preserve the distinction between absent data, a boolean, and a
quoted string when they update a custom element.

At 1280 pixels, the Svelte shadcn demo also round-trips the edit and displays
malformed-JSON feedback. The local React Ant Design and shadcn demos preserve
the edit but report the parse exception through Chromium without visible
feedback. The generated React Ant Design input renders without the accessible
name `Name`. The Vue demos expose the field name in both host modes.

Arrays with `items: true` now use the ordinary collection renderers and a
whole-value Control for generated item details. The item editor receives all
JSON types so it can dispatch even when core treats the boolean item schema as
absent at the root pointer. Original validation continues to use the boolean
schema. Chromium verifies the type selector and View action for array and
object items, add/delete/reorder actions, and registered list detail across all
three renderer families. The direct demos exercise this case through the JSON
Inference example's Schema and Data editors.

### Rule validation

The shared renderer wrapper isolates live data from schema-based and function
rules. Schema rules preserve the host validator's defaults, transformations,
references, and `failWhenUndefined` behavior on a copy. Ordinary validation
still applies defaults to the live model. Function predicates receive a copy
that preserves the relationship between scoped and full data. An unresolved
schema reference emits a diagnostic and applies the rule's restrictive result.
Packed checks verify that a button with a `DISABLE` rule stays disabled while
its reference is unavailable, then follows the resolved condition after a
schema replacement.
Chromium covers grouped rules, enablement, and rule defaults in inline and
registered detail layouts. Resolver tests cover broken references. All three
direct demos exercise the same isolated transformation while their Data editor
shows the ordinary form default and the authored value with spaces intact.
They also apply a URL-driven default during ordinary validation. The standalone
and packed Chromium suites both pass.

Trusted callbacks that throw or return a non-boolean result keep affected
actions disabled and report a diagnostic. The packed rule checks all three
families with a host-driven Submit rule. The rule follows pending Monaco
validation and server errors through validity events without changing form data.
Rule scopes preserve literal property names relative to the current detail.
The rule check distinguishes a dotted key from an identically spelled nested
path and resolves an empty key in both inline and registered details. The unit
test also covers escaped slashes and tildes, bracket names, and scoped callbacks.

Schema rules compile against a form-local context. It registers the current
schema at `/#` and keeps the host's formats, keywords, and external resources.
Tests cover shared validators, an existing host registration for `/`, schema
replacement, cached predicates, fragment references, and dependency changes.
Changing a format or keyword on the existing host validator refreshes compiled
predicates the next time a rule is evaluated.
The direct demos also keep the rule current when the schema editor replaces
a schema under the same authored ID. Packed ESM and CJS tests mount all three
renderer families with one validator and one authored schema ID, then replace
one schema and verify the other forms' rule outcomes. Ordinary validation
through a host Ajv with `addUsedSchema: true` still requires distinct IDs for
different schemas.
Serialized predicates now require the exact `allowScriptEvaluation: true`
setting before compilation or execution. The rule fails conservatively for
both action rule effects even when nested in a composition. Trusted application
functions retain their existing behavior. Invalid return types, exceptions,
and blocked compilation emit diagnostics. In all three direct demos, changing
the Config editor permission enables or disables both guarded actions without
a data edit.

### Validator localization and provider policy

The published Validator Profile transforms are exercised in all three packed
web components. Editing the course code re-runs normalization and updates the
display and the change event. Case-insensitive enum lookup only uses authored
values. Both schema dialects cover declared literal names and preserve
unrecognized input for validation. Compilation rejects missing or ambiguous
enum choices and unknown transformations. Bulgarian
coverage includes date bounds, conditional schema feedback, and the missing
field details on a draft 2020-12 dependency error.

The built-in validator keeps the original Ajv error metadata and resolves
the message when it is read. Locale changes refresh existing errors without
rerunning validation or assigning defaults. Authored `errorMessage` entries
retain the underlying keywords, paths, and parameters for routing and
translation. Package tests cover ordinary and authored errors, the literal
fallback, and Bulgarian messages from both supported JSON Schema dialects.
In all three direct demos, the Settings locale control updates an existing
format error without changing the field value. The web-component regression
also checks translated authored messages, retained error paths and keywords,
and focus continuity while switching between English and Bulgarian.
Regional locale spellings resolve the same catalogs and built-in validation
messages. Tests cover Brazilian Portuguese, Traditional Chinese, base-language
fallback, and host-supplied validator messages across a live locale change.
Scalar forms and table cells use `composition.multipleMatches` and
`composition.noMatch` after the usual control and keyword overrides. Tests
cover authored and localized messages, empty overrides, and the original error
keywords in form events.
The `--collection-summary-only` browser checks exercise summaries for nested
item details configured in a table dialog. They verify both one-based row
numbers and the nested field’s label and error overrides in all three web components.
The shared `dynamic` provider checks permission before compiling or running
the function expression. Normal form validation and schema-based rules apply
the current form's policy, even when validators are reused. A blocked or failed
provider emits a diagnostic and leaves the property absent. Package tests
cover policy changes on cached validators in both schema dialects, nested
validation, and non-script defaults. In all three direct demos the Config
editor enables the function provider for the next validation, and revoking
permission prevents it from filling a replacement model. The web-component
test also checks a function default in a schema rule on detached data.
Conditional field projection uses the same provider policy on detached data,
including permission changes while ordinary validation is disabled.
Chromium verified query precedence, hash fallback, and missing parameters for
`searchParams` without script permission in all three families. A generated form
also retains stored values across URL changes and initializes a replacement
model using the current URL without recompiling its schema. Clearing an ordinary
field lets the validator apply the current URL default again. Date providers
accept formatted output and both spellings of the subtraction operation.

### Monaco palettes

Embedded Monaco editors apply palette variables locally. Vue theme changes
preserve the editor model and focus and leave a host-owned Monaco theme
intact. The Vuetify web component now creates its theme state per element.
Ant Design Vue and shadcn-vue respect `mode` when the deprecated `dark`
attribute is absent. Direct Chromium checks cover both shared-family modes
and the seven named Vuetify palettes in light and dark variants, including
Shrine and Shrine Dark.
When the shared editor surface supports both CSS color schemes, Monaco follows
the browser preference without changing its model, focus, or a sibling palette.
The Vuetify web component accepts live palette replacement through both the
object property and the JSON attribute. Chromium checks a dark palette with an
arbitrary name, a palette color change at the same name, attribute removal,
browser color preference changes in system mode, and the deprecated `dark`
attribute's precedence. The editor keeps its text and focus during replacement.
The same test checks locale fallback from the JSON options and precedence of
the explicit `locale` property.
Chromium also verifies that an unavailable live palette falls back to the active
built-in palette without replacing or recoloring the second form's editor.
The `--host-presentation-only` check verifies that each custom element's inherited
theme variables follow its controls after mode and palette changes. The adjacent
form and the document's own Vuetify stylesheet retain their values.
The Vuetify startup tests exercise frozen host icon options, blueprint names,
locale-aware Day.js initialization, custom adapter constructors, and recovery to
the built-in adapter for an unknown name.

- [x] Dispose the temporary Vuetify theme scope after extracting replacement
      palettes. The Chromium regression verifies that listener counts stay
      stable across four palette changes and return to zero after removal.

The shared editor loads the peer Monaco runtime on demand and announces an
editor load failure without changing form data. The worker setup preserves a
host-provided `MonacoEnvironment` worker or worker URL. Packed ESM and CJS
consumers keep the host's custom editor theme and worker while switching the
embedded editors. The side-by-side web-component fixture checks rendered
token colors and Vuetify gutter colors, along with the model and focus.
Occurrence highlighting defaults to off to avoid a Monaco 0.52 cancellation
when a model is removed during a lookup. Hosts can enable it through editor
options.

The built Monaco Editor example runs in both host modes for all three Vue
demos. Chromium checks a local JavaScript or HTML worker response and a live
system color-scheme change with the same editor model, text, and focus.
The demos and renderer packages share one worker installer. Demo tests set
host Monaco options before startup and verify that worker installation
preserves them. Unit tests cover both host worker hooks and the language aliases.
Vuetify's HTML editor uses Shrine and Shrine Dark while the JavaScript editor
with an explicitly selected light palette starts with its built-in background.

The input uses the field label or the translated `editor.ariaLabel` fallback.
The Vuetify control now opens the existing editor in a native dialog and
restores it with Escape. A shared regression checks translated names, a
retained invalid JSON draft, focus, and the unchanged editor instance.
Async loading failures use `editor.loadError` and initialization failures use
`editor.runtimeError`. A Chromium probe blocks the Vuetify editor chunk and
checks the translated alert and preserved form data.

All three registries dispatch an explicit `options.format: "code"` string
control without a language. Chromium verifies plaintext, a fixed fallback for
missing root data, and plaintext for an unregistered identifier. Changing the
root-data language preserves the model URI, text, and focus. An email field
retains its schema validation while using the code editor. Explicit JSON
conversion now displays a committed `null` as JSON text.

Monaco honors `options.focus` once on a visible, enabled mount. Chromium
checks an initially focused read-only editor, a disabled editor, and a hidden
editor revealed after mounting. Changing data, theme, or the focus option
leaves focus on the user's current target.
Disabled Monaco inputs and their Maximize buttons stay out of the tab order.
Enabling the field restores its configured Monaco tab index.
The three form renderers use their UI library's maximize button. Chromium
activates it by keyboard, checks editor focus, and restores with Escape.

All three families honor fixed rows, auto-grow limits, standalone editor
options, and initialization actions through `options.monaco`. Vuetify keeps
its legacy editor options, with portable options taking precedence. Chromium
checks fixed height, growth, shrinking, and restoring the inline size after
fullscreen. A live line-height change keeps the same model URI. A JSON
formatting action waits for the lazy language provider.
Vuetify's native counter updates as text grows and shrinks. Chromium checks
the character limit styling. The model test covers host-owned models and
custom counters whose result can change without changing the text length.
The package suite verifies that a pending action gives way to a newer edit or
a change in edit permissions, even if the field is re-enabled before the provider
is ready.

Monaco language-service errors are opt-in across all three registries.
Chromium checks that JSON and TypeScript errors publish one summary per editor,
CSS warnings stay local, and correcting CSS clears its summary. Two editors
can publish against the same form path. Changing language, opting out, and
unmounting retract only the affected summary. The host can replace its server
errors while the editor summaries remain active. A focused component test
checks the missing-store diagnostic for direct Vue hosts. A rejected worker
request keeps the form invalid with a translated validation error. The next
edit retries diagnostics. The regression covers stale failures, preservation
of host errors, and recovery.

### Portable row and column sizing

All three Vue families use shared row sizing for ordinary HorizontalLayouts.
The published span and visible-child vectors check a 392 px span in an 800 px
row and one 16 px gap around the two visible items. React Ant Design, React
shadcn, and Svelte shadcn measured the same span width and gap. The Vue checks
also reveal the hidden child and verify its weight, the unchanged span, and
the original slot's DOM identity. A wrapping fixture exercises explicit zero
gap, a reduced grid, minimum widths, Spacer width, and diagnostics for a
clamped span and legacy child columns. The migrated Horizontal Layout Sizing
demo verifies the default gap and quarter-width span in direct Vue and
web-component mode. Ant Design Vue also checks that native field margins
do not add to the managed row gap.

The standalone layout checks verify that invalid CSS dimensions use the configured
or intrinsic fallback, while zero-width and weighted Spacers keep their intended
allocation. The presentation demos also check the published 32, 64, and 0 px
Spacer heights in both host modes.

The shared column layout uses the natural content height as the starting point
for weight. The same test runs in all three Vue families with an indefinite
nested column followed by assigned heights of 240 px and 320 px. The increase
adds 20 px and 60 px to children weighted 1:3, matching the local Svelte shadcn
build. The local React builds keep the labels at natural height in the nested
fixture when the parent allocation changes. Chromium also verifies a fixed
height, child width, explicit zero gap over the configured default, and a
diagnostic for a span in a column. The published demo exercises the configured
row gap and an explicit column gap in both host modes.

Portable splitters now start from the shared sizing model across all three
families. Chromium measures 160, 444, and 148 px for fixed, weighted, and Auto
panes inside an 800 px row after subtracting the divider and gap space.
The tests clamp a drag to a pane maximum, preserve a surviving editor and
pane size when a rule reveals a sibling, and keep form data intact. A
definite vertical splitter distributes additional height 1:3 and keeps
stationary separators unfocusable. The Vuetify-specific SplitLayout keeps
its native renderer. The local React and Svelte builds chose different
initial widths for the fixed, weighted, and unsupported-span fixture.

The splitter checks also replace authored panes after resizing. A changed
Spacer size or replaced pane resets the allocation and cancels a drag in
progress. Reapplying an equivalent UI schema or changing a pane's label preserves
its allocation. The shared splitter keeps a resize when its pane pair remains
adjacent after a visibility rule change.
The horizontal weight check also verifies 1:9 sizing with a hidden pane and
1:10:9 when it appears, while the surviving editor stays mounted.
In RTL, the splitter follows physical pointer movement and arrow keys. Home
and End move to the adjacent panes' logical size limits without resizing other panes.

### Group regions

All three renderer families use the shared authored region partition inside
their Group frames. Region ownership survives conditional omission and rules,
including when another child declares the same slot. Chromium checks repeated
slot fallback, preservation of body focus and selection, accessible title
changes, body and footer collapse, and validation and data indicators from
a collapsed footer. The focused `--container-indicators-only` check verifies
that a collapsed Group counts `ListWithDetail` data and updates both indicators
on host replacement without opening the Group. It also checks that a headerless
Group preserves field messages and gains an error summary only when it has a
label or a visible authored header. The published Group Layout demo
keeps the cover and heading inside the card and dispatches the footer locale
action without collapsing the card. The direct demos were checked at desktop
and mobile widths. The Ant Design Vue Collapse trigger is named by the Group
title. Chromium verifies that the name updates when the host renames a closed
Group with both indicators visible. The Ant Design Vue trigger links to its
native panel through `aria-controls`. The category accordion check verifies
that a panel receives its link when first opened and keeps the same ID after
categories are reordered. The Vue and React Ant Design cards use
14 px, weight 600 for both heading labels. The shadcn
cards use 16 px, with a computed weight of 650 in Vue and 600 in the React and
Svelte demos. Space opens the card and reveals the fields before the footer
actions in Vue Ant Design, React Ant Design, Vue shadcn, and Svelte shadcn.
The broader cross-framework comparison remains open for card width and layout.

Group, accordion, array panel, and mixed-value frames share collapse defaults.
The first valid boolean wins, starting with the element's `options.collapsed`,
then the component default, then the form-wide default in `jsonformsExtended`.
A non-boolean at the highest supplied priority produces `section.invalidCollapsed`.
An unchanged effective setting preserves a manual toggle through data and configuration
replacement. The Group checks exercise plain and region-based groups, verify
that noncollapsible groups stay open, and reopen the native header with Space.
All six demo modes exercise the published Contact group at 420 pixels by
applying the component default through the Config editor before toggling it.
Vuetify uses a single native disclosure with the Group title as its accessible
name. The demo names the Apply Config and Reload Config toolbar buttons for
assistive technology.

Section 11 of the spec treats raw `$dynamic` UI schema overlays as an
experimental profile. Vue still needs an adapter for that profile.

### Vuetify registry audit

The web component and demo register the installed `@jsonforms/vue-vuetify`
3.9.0 extended registry together with the local extensions. The local
`src/overrides/index.ts` supplies the control entries, and `src/renderers/index.ts`
adds the layout and collection entries. These ranks are from those two files
and the installed upstream testers. Each scenario runs through Vue JSON Forms
with both registries installed.

| Case                                                                            |          Upstream rank | Local rank | Behavior and verification                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------- | ---------------------: | ---------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Number and integer                                                              |                      1 |          2 | Decimal stepping, draft settlement, and clear in `numeric-dispatcher.spec.ts`. The same dispatcher suite verifies schema-aligned keyboard stepping for the local slider.                                                                    |
| Boolean checkbox and switch                                                     |                   1, 3 |          4 | The local control keeps Vuetify's native checkbox and switch, shares the presence and clear policy, and renders local feedback in table cells.                                                                                              |
| String, multiline, and mask                                                     |                1, 2, 2 |          3 | Clear, authored input options, and pending text edits in the Chromium text and masked-string scenarios.                                                                                                                                     |
| Password                                                                        |                      2 |          4 | UI-schema format selection, show/hide, and clear in the Chromium password scenario.                                                                                                                                                         |
| Date, time, and date-time                                                       |                      2 |          3 | Native calendar and clock wrappers preserve drafts and validate boundaries in the Chromium temporal scenarios.                                                                                                                              |
| Enum and oneOf autocomplete                                                     |                     10 |         11 | Native wrappers preserve choice identity and authored search in the Chromium choice scenarios.                                                                                                                                              |
| Enum and oneOf radio                                                            |                     20 |         22 | Native wrappers preserve labels, selection, and clearing in the Chromium choice scenarios.                                                                                                                                                  |
| Default oneOf branch dropdown                                                   |                      3 |          5 | The shared dropdown applies portable branch confirmation and preservation and keeps branch feedback local.                                                                                                                                  |
| anyOf branch tabs                                                               |                      3 |          4 | Vuetify tabs delegate branch feedback, hide single-branch navigation, and preserve the document on tab changes.                                                                                                                             |
| Free-string and enum suggestions                                                |                      5 |          6 | The native combobox uses the shared text draft and clear handling. Chromium exercises this schema shape with committed text, a queued edit, and late composition.                                                                           |
| Explicit oneOf branch tabs                                                      |                      4 |          5 | Vuetify tabs use shared branch selection, confirmation, and local validation.                                                                                                                                                               |
| Validation-only scalar composition                                              |                      3 |          6 | The shared entry delegates to the native scalar editor and keeps the original schema and errors in the form state.                                                                                                                          |
| Opt-in recursive node tree                                                      |                        |         30 | Shares the view across all three families and uses the local native array layout for child collections.                                                                                                                                     |
| Preserve Confirm/Cancel rename drafts in the recursive tree during form actions |              Supported |  Supported | Supported                                                                                                                                                                                                                                   |
| Resolve late-arriving edits before confirming recursive tree deletion           |              Supported |  Supported | Supported                                                                                                                                                                                                                                   |
| Enum arrays and multiselect                                                     |                  5, 10 |      6, 11 | Groups, chips, and multiselect retain choice identity and publish local errors in the Chromium choice-group and multi-choice scenarios.                                                                                                     |
| Object                                                                          |                      2 |       3, 5 | The native detail and additional-property controls remain in use. Rank 5 applies to field-projecting `allOf` objects with conditional fields enabled. The shared wrapper limits recursive expansion to existing data and explicit creation. |
| Mixed values                                                                    |                     20 |         21 | The composed registry replaces the upstream mixed entry. Scoped fields inside nullable objects keep their ordinary editors. Chromium also checks tree selection, detail dispatch, and property-name validation.                             |
| Ordinary and authored array tables                                              | 3, 4 for nested arrays |       4, 6 | Local tables exercise columns, summaries, paging, and row dialogs in Chromium. The local array layout ranks 5 for nested arrays and the authored table ranks 6.                                                                             |
| Explicit AG Grid                                                                |                   3, 5 |          7 | Plain array and checkbox layouts defer to the authored grid. Chromium edits a finite-choice row and commits a mixed edit to an unrestricted row through the grid's detail dialog.                                                           |
| Explicit data-provider select                                                   |                     10 |         12 | The provider variant wins over both upstream enum autocomplete and the local rank-11 enum controls. Chromium verifies selection and schema validation with a provider-backed enum.                                                          |
| ListWithDetail                                                                  |                      4 |          5 | The local list retains native layout and supports unrestricted arrays, covered by the Chromium unrestricted-array scenario.                                                                                                                 |
| Categorization, stepper, and accordion                                          |                   2, 3 |    3, 4, 5 | Local Vuetify tabs, steps, and expansion panels share reactive category identity and preserve retained editors through conditional field changes.                                                                                           |
| Group, HorizontalLayout, and VerticalLayout                                     |                      2 |          3 | Native layout parts, collapsed groups, column sizing, and child state continuity are exercised in the Chromium layout scenarios and `group-parity.spec.ts`.                                                                                 |

`registry-dispatcher.spec.ts` runs the shipping registry through Vue JSON Forms.
It checks that plain labels, ordinary object conjunctions,
and the generic layout keep their upstream entries. It also checks that local
layout and collection overrides coexist with choice, code, file, and other
specialty controls. The visible behavior is covered by the
corresponding browser scenarios listed above. Group and horizontal layout
share rendering code with authored layout parts. Their registration stays with
the local layouts while control replacements are grouped under `src/overrides/`.

### Renderer capability evidence

`Supported` records the behavior exercised in the matching probes listed in
this document. The [runtime capabilities guide](docs/runtime-capabilities.md)
describes the public registry APIs and limits.

The complete packed browser suite passed in Ant Design Vue, shadcn-vue, and
Vuetify. Packed consumers also passed declaration checking and interactive
ESM and CommonJS checks.

| Spec behavior                                                                          | Ant Design Vue | shadcn-vue  | Vuetify     |
| -------------------------------------------------------------------------------------- | -------------- | ----------- | ----------- |
| Numeric draft, finite and safe entry, boundary repair, stepping                        | Supported      | Supported   | Supported   |
| Numeric clear for optional, required, and dynamic properties                           | Supported      | Supported   | Supported   |
| Mixed-tree detail clear retains dynamic keys and array positions                       | Supported      | Supported   | Supported   |
| Standard numeric cells and editable table rows                                         | Supported      | Supported   | Supported   |
| Plain-table column ordering, width limits, and pointer and keyboard resizing           | Supported      | Supported   | Supported   |
| Native AG Grid grouping, computed columns, and column overrides                        | Supported      | Supported   | Supported   |
| Whole-row drafts, read-only inspection, and live resizable detail panes                | Supported      | Supported   | Supported   |
| Portable row and column sizing, including gaps and conditional child participation     | Supported      | Supported   | Supported   |
| Portable splitter sizing, constrained resizing, and stationary dividers                | Supported      | Supported   | Supported   |
| Structural validation markers, including inactive tabs and steps                       | Supported      | Supported   | Supported   |
| Direct object errors beside Group titles or above detail fields                        | Supported      | Supported   | Supported   |
| Object titles, authored Group boundaries, and embedded Additional Properties           | Supported      | Supported   | Supported   |
| Additional-property rejection alerts and correction of literal keys                    | Supported      | Supported   | Supported   |
| Additional-property name tooltips and validation in the rename dialog                  | Supported      | Supported   | Supported   |
| Collection error summaries with translated nested item details                         | Supported      | Supported   | Supported   |
| Outer array collapse with mounted editors and retained selection                       | Supported      | Supported   | Supported   |
| AG Grid row details with independent selection and filtered-error access               | Supported      | Supported   | Supported   |
| AG Grid Add and row reordering honor live edit permissions                             | Supported      | Supported   | Supported   |
| AG Grid preserves filters when an addition is hidden and offers a reveal action        | Supported      | Supported   | Supported   |
| AG Grid drag handles and drops respect sorting and Quick Filter                        | Supported      | Supported   | Supported   |
| Composite cell drafts, nested Apply, dismissal, and stale-target protection            | Supported      | Supported   | Supported   |
| Detail dialog geometry, keyboard movement, and light/dark palettes                     | Supported      | Supported   | Supported   |
| Composite summaries, localized previews, and dedicated Edit and Remove buttons         | Supported      | Supported   | Supported   |
| Structural choice reload, typed values, and radio orientation precedence               | Supported      | Supported   | Supported   |
| Checkbox orientation, automatic dispatch, typed values, and bounds                     | Supported      | Supported   | Supported   |
| Free and finite chips, duplicate occurrence removal, and item feedback                 | Supported      | Supported   | Supported   |
| Item-level errors and imported-value repair in array-choice controls                   | Supported      | Supported   | Supported   |
| Label Markdown, presentation URL policy, and author diagnostics                        | Supported      | Supported   | Supported   |
| ImageView literal scopes, source precedence, and published diagnostics                 | Supported      | Supported   | Supported   |
| Accessible ImageView feedback for blocked, invalid, and failed sources                 | Supported      | Supported   | Supported   |
| Link locale, URL policy, preserved relations, and new-tab semantics                    | Supported      | Supported   | Supported   |
| Static native separators with horizontal and vertical orientation                      | Supported      | Supported   | Supported   |
| Named Template and Slot lookup, fallback, caller context, and cycle diagnostics        | Supported      | Supported   | Supported   |
| Ractive live bindings and focus across conditional repeated placeholders               | Supported      | Supported   | Supported   |
| Template language resolution, evaluator permission, and engine diagnostics             | Supported      | Supported   | Supported   |
| Conditional template addresses, editor continuity, and layout ownership                | Supported      | Supported   | Supported   |
| Group region placement, collapse, accessible heading, and indicators                   | Supported      | Supported   | Supported   |
| Group collapse defaults and live host configuration                                    | Supported      | Supported   | Supported   |
| Experimental `$dynamic` UI schema overlays                                             | Unsupported    | Unsupported | Unsupported |
| Generated, registered, and ordinary-layout conditional field presentation              | Supported      | Supported   | Supported   |
| Conditional discovery through references, `allOf`, and nullable object layouts         | Supported      | Supported   | Supported   |
| Isolated schema and function rule data, including item detail scope                    | Supported      | Supported   | Supported   |
| Serialized predicate permission and conservative enablement                            | Supported      | Supported   | Supported   |
| Per-form rule references with a shared Ajv instance                                    | Supported      | Supported   | Supported   |
| Literal engine child names                                                             | Supported      | Supported   | Supported   |
| Ractive and Vue template URL filtering and policy tightening during active edits       | Supported      | Supported   | Supported   |
| Restore template URLs after relaxing policy with unchanged form data                   | Supported      | Supported   | Supported   |
| Choice cards, typed values, branch details, and guarded switching and clearing         | Supported      | Supported   | Supported   |
| Direct editing and detail modes for a sole choice-card branch                          | Supported      | Supported   | Supported   |
| Required `oneOf` discriminator feedback on dropdowns, tabs, and cards                  | Supported      | Supported   | Supported   |
| Compact multi-select, typed values, imported occurrences, and bounds                   | Supported      | Supported   | Supported   |
| Keyboard clear-all for checkbox groups, multi-select dropdowns, and chips              | Supported      | Supported   | Supported   |
| Localized clear for finite-choice dropdowns, radio groups, and choice cells            | Supported      | Supported   | Supported   |
| Opt-in choice search, translated labels and empty results, including table cells       | Supported      | Supported   | Supported   |
| Additional-property literal edits, atomic rename, and confirmed delete                 | Supported      | Supported   | Supported   |
| Overlapping dynamic patterns and combined scalar bounds                                | Supported      | Supported   | Supported   |
| Mixed-tree name tooltips, live validation, and cross-type rename                       | Supported      | Supported   | Supported   |
| Mixed and recursive tree removal preserves a satisfied matching minimum                | Supported      | Supported   | Supported   |
| Pattern-derived validation on declared property controls                               | Supported      | Supported   | Supported   |
| Unicode pattern admission and value editors in dynamic-property and mixed-tree fields  | Supported      | Supported   | Supported   |
| Additional-property pagination, off-page errors, and rename focus                      | Supported      | Supported   | Supported   |
| Tuple dispatch, positional editing and trailing item pagination                        | Supported      | Supported   | Supported   |
| Trailing tuple error notices, page navigation, and forbidden-tail feedback             | Supported      | Supported   | Supported   |
| Web component draft 2020-12 selection and custom validator replacement                 | Supported      | Supported   | Supported   |
| Existing built-in validator errors refresh when the form locale changes                | Supported      | Supported   | Supported   |
| Named unevaluated property errors and limit-only array errors in draft 2020-12         | Supported      | Supported   | Supported   |
| Function defaults require opt-in, including on cached validators and rule data         | Supported      | Supported   | Supported   |
| Tuple authored layouts and omitted-position validation                                 | Supported      | Supported   | Supported   |
| Tuple staged edits, summaries and position registry fallback                           | Supported      | Supported   | Supported   |
| Unrestricted array items with inferred editors and authored details                    | Supported      | Supported   | Supported   |
| Mixed integer/number editor intent (`port-numeric-intent`)                             | Supported      | Supported   | Supported   |
| Mixed primitive type selection, confirmation, and JSON null                            | Supported      | Supported   | Supported   |
| Cancel a mixed type-change confirmation after host schema replacement                  | Supported      | Supported   | Supported   |
| Mixed complex type changes, native collapsible panels, and tree navigation             | Supported      | Supported   | Supported   |
| Mixed tree preserves ordinary, fixed, and trailing array positions when selecting null | Supported      | Supported   | Supported   |
| Mixed type changes initialize object property defaults from referenced `allOf`         | Supported      | Supported   | Supported   |
| Mixed-tree selections and search survive type changes that hide the selected row       | Supported      | Supported   | Supported   |
| Mixed array detail dispatch with a referenced object-only `allOf` clause               | Supported      | Supported   | Supported   |
| Mixed-tree pane sizing, accessible resize handle, RTL, and narrow stacking             | Supported      | Supported   | Supported   |
| Unlabeled mixed-tree root uses its type icon and retains the primitive toggle          | Supported      | Supported   | Supported   |
| Preserve mixed-tree selection during filtering and hiding                              | Supported      | Supported   | Supported   |
| Recover matching tree rows after an empty search without remounting the detail         | Supported      | Supported   | Supported   |
| Edit a literal dotted key while its tree row is hidden                                 | Supported      | Supported   | Supported   |
| Cancel pending mixed-tree edits after the selected array item is replaced              | Supported      | Supported   | Supported   |
| Settle pending edits and recheck target identity before mixed-tree deletion            | Supported      | Supported   | Supported   |
| Resolve mixed-tree rename drafts before actions read form data                         | Supported      | Supported   | Supported   |
| Nested mixed presentation, tree override, detail scope and outer collapse              | Supported      | Supported   | Supported   |
| Whole-value Monaco editing and action guard for invalid JSON                           | Supported      | Supported   | Supported   |
| Code profile language fallback and in-place language changes                           | Supported      | Supported   | Supported   |
| Portable Monaco sizing and initialization options                                      | Supported      | Supported   | Supported   |
| Opt-in publication and retraction of Monaco language-service errors                    | Supported      | Supported   | Supported   |
| Resolve queued text and block unresolved numeric edits on Button                       | Supported      | Supported   | Supported   |
| Button width, default script gate, and conflicting action diagnostic                   | Supported      | Supported   | Supported   |
| Trusted function scripts, action event binding, and pending activation guard           | Supported      | Supported   | Supported   |
| Ordinary text and table cell length in Unicode code points                             | Supported      | Supported   | Supported   |
| Localized keyboard clear for ordinary, multiline, suggested, and masked controls       | Supported      | Supported   | Supported   |
| Adornments on text, multiline, masks, number, integer, password and single selects     | Supported      | Supported   | Supported   |
| Adornments on date, time, date-time, duration, and text-entry color                    | Supported      | Supported   | Supported   |
| Dedicated six-field cron control and picker                                            | Supported      | Supported   | Supported   |
| Boolean and null presence, context-aware clear, and local cell feedback                | Supported      | Supported   | Supported   |
| Locale-aware duration clear in fields and cells, including staged picker edits         | Supported      | Supported   | Supported   |
| Localized text-cell clear with focus and local validation                              | Supported      | Supported   | Supported   |
| Localized numeric clear of zero by keyboard                                            | Supported      | Supported   | Supported   |
| Localized date, time, and date-time clear for fields and table cells                   | Supported      | Supported   | Supported   |
| Default oneOf dropdown, branch confirmation, and enclosing value preservation          | Supported      | Supported   | Supported   |
| Discriminator changes and clearing when declared on the enclosing object               | Supported      | Supported   | Supported   |
| One editor for validation-only scalar composition with local feedback                  | Supported      | Supported   | Supported   |
| Displayed anyOf/oneOf branch feedback (`port-branch-feedback`)                         | Supported      | Supported   | Supported   |
| Opt-in recursive node tree, native child links, rename, delete, and validation         | Supported      | Supported   | Supported   |
| Enclosing child and label constraints in recursive tree actions                        | Supported      | Supported   | Supported   |
| Literal child and label property names in recursive trees                              | Supported      | Supported   | Supported   |
| Editor detail modes for recursive nodes, mixed controls, and composite cells           | Supported      | Supported   | Supported   |
| Finite recursive depth limits and imported overflow                                    | Supported      | Supported   | Supported   |
| Anonymous root self-references, finite object editing, and child creation              | Supported      | Supported   | Supported   |
| Composition draft, action guard, and external replacement                              | Supported      | Supported   | Supported   |
| String masks, masked and unmasked storage, custom tokens and imports                   | Supported      | Supported   | Supported   |
| Authored masks in text cells with stored-value validation and local token errors       | Supported      | Supported   | Supported   |
| Password selection, localized reveal and clear, compact cells and OTP                  | Supported      | Supported   | Supported   |
| Color storage formats, alpha refusal, pending text, and table cells                    | Supported      | Supported   | Supported   |
| Cancel queued text when a different row arrives at the same path                       | Supported      | Supported   | Supported   |
| Readonly alias precedence and cancellation of queued text after a permission change    | Supported      | Supported   | Supported   |
| Combined validity for pending editors, schema errors, and additional errors            | Supported      | Supported   | Supported   |
| Single-file selection, URI encoding, and cancellation during read                      | Supported      | Supported   | Supported   |
| Whole-row draft and panel identity after a host reorder                                | Supported      | Supported   | Supported   |
| Preserve sibling edits during collection removal and reject replaced targets           | Supported      | Supported   | Supported   |
| Combined validation of committed single-file size errors                               | Supported      | Supported   | Supported   |
| File arrays and file cells in ordinary tables                                          | Supported      | Supported   | Supported   |
| Untouched duration values, guided drafts, and action guards                            | Supported      | Supported   | Supported   |
| Staged duration pickers and immediate duration table cells                             | Supported      | Supported   | Supported   |
| Date picker literal and relative `$data` bounds                                        | Supported      | Supported   | Supported   |
| Retain invalid typed dates and block form actions                                      | Supported      | Supported   | Supported   |
| Date composition, action guard, and host replacement                                   | Supported      | Supported   | Supported   |
| Time and date-time field and cell composition, invalid drafts, and action guard        | Supported      | Supported   | Supported   |
| Date table-cell composition and invalid drafts                                         | Supported      | Supported   | Supported   |
| Clock precision and relative picker bounds in ordinary controls                        | Supported      | Supported   | Supported   |
| Explicit clock columns and preservation of hidden time parts                           | Supported      | Supported   | Supported   |
| Year and month calendar views independent of save format                               | Supported      | Supported   | Supported   |
| Date-time confirmation checks the currently selected date                              | Supported      | Supported   | Supported   |
| Show local date-time feedback and disable an ineligible Apply                          | Supported      | Supported   | Supported   |
| Immediate and staged date-time picker selection                                        | Supported      | Supported   | Supported   |
| Slider dispatch, provisional values, and schema-aligned keyboard and pointer commits   | Supported      | Supported   | Supported   |
| PNG signature capture, staged changes, preview, and read-only inspection               | Supported      | Supported   | Supported   |
| Embedded JSON stored as a string, with schema diagnostics and exact string commits     | Supported      | Supported   | Supported   |

The packed `--spec-1.3-only` suite runs the
[slider](scripts/test/slider.mjs), [signature](scripts/test/signature-capture.mjs),
and [embedded JSON](scripts/test/monaco-diagnostics.mjs) cases against the public Web
Component archives.

The published choice reload vector is exercised in dropdowns, radios, and
table cells. Browser checks also cover constant-based `oneOf`, preserving
explicit null and false, and leaving an invalid imported radio value
unselected. Vuetify wraps the upstream autocomplete entries at rank 11
and radio entries at rank 22 to keep their native widgets and use shared
choice identity. Standalone Chromium checks localized keyboard clearing in
plain and searchable dropdowns, radio groups, and choice cells. It covers
zero, false, null, a selectable empty string, imported values, read-only mode,
and explicit `clearable: false`. Enter and Space activate the button and return
focus to the picker or selected radio. If clearing replaces the available
radio options, the renderer focuses a surviving enabled option. The
`--radio-clear-focus-only` check exercises host replacement during clearing
in all three families. Vuetify AG Grid keeps its empty-string
clear value when the list has no empty-string option. It removes the value if
an empty string would select a real choice. The published Processing speed
radio group clears and returns focus in both Vue demo modes at 420 pixels.
All six Vue demos place the clear button at the trailing end of the radio
group, fully within the viewport. In touch-enabled Chromium, each family
keeps the radio clear button hidden before focus.
The local React Ant Design, React shadcn, and Svelte shadcn demos leave the
group without reaching a clear action in the same keyboard check.
Chromium also exercises the demo's searchable office and handling-team choices,
including Bulgarian labels and empty results. Search covers case-insensitive
substrings, local opt-out, the default plain dropdown, keyboard selection,
preserving data on an empty query result, and committing a choice from a table
cell. The three families use the scoped radio orientation default and give local
options precedence. Ant Design Vue and shadcn-vue share the selection and
permission logic while using their native radio groups. Chromium checks
announced orientation, wrapping at narrow widths, local checkbox settings,
explicit table and multi-select dispatch,
structured selection, unknown imported values, and array bounds. Vuetify
replaces the upstream rank-5 automatic group at rank 6 while retaining native
checkboxes. Ant Design Vue and Vuetify keep their native multi-select widgets
and shadcn-vue uses a compact Reka popover listbox. Vuetify registers its
guarded native multi-select at rank 11 over upstream rank 10. Chromium checks
label search, typed choices, exact removal of imported duplicates, and limits.

The published Combinators example uses the same default oneOf dropdown in all
three families. A matching branch is selected without changing imported data.
Explicit branch changes initialize the requested branch and preserve enclosing
properties. Cancel retains the current selection and settled edits, and clearing leaves
the selector empty so enclosing fields remain editable alone. The branch test
checks localized labels and confirmation, pending text, host replacement,
readonly changes, the per-control confirmation and clear settings, and a sole
branch without a selector. Branch detection validates a copy because a host
validator may apply defaults. A host replacement during draft settlement cancels
both branch switching and clearing. At 420px, the React Ant Design, React shadcn, and
Svelte shadcn examples also keep the email branch on Cancel and preserve the
contact name on Clear.

Validation-only scalar compositions dispatch one native editor in all three
Vue families. The editor preserves its enclosing label, required flag, data
path, and applicable bounds. Alternative-specific bounds stay with the
validator. Conjunctive bounds are reused when they can be applied safely,
including a local reference plus an annotation-only branch. The display keeps
independent errors and shows one localized alternative-match message. Host
change events retain the original validator errors. The delegated editor
shares pending writes and editor-owned errors with the form. React Ant Design,
React shadcn, and Svelte shadcn show the same messages for 30 attendees and 15
seats at 420px.

The shared branch dispatch validates the displayed anyOf or oneOf branch with
the form’s Ajv, reuses compiled validators, and exposes the error through the
ordinary field renderer. The validation pass uses a copy of the value and
leaves errors and validity reported by the host intact. The control option
overrides the global setting. Opting out or hiding validation feedback skips
the local pass. Mixed-type dispatch filters incompatible alternatives and
forwards the option while retaining original branch identities for validator
reuse. Explicit oneOf tabs share initialization and confirmation with the
dropdown. anyOf tab navigation settles active edits and leaves unresolved
drafts in their current branch. The focused branch feedback checks preserve
a chosen tab after an unrelated schema edit and select the fitting tab after
the host replaces the referenced branch. The published Mixed Control example
and `port-branch-feedback`
verify that only the enabled editor shows a length error for “Longer text.”
React Ant Design, React shadcn, and Svelte shadcn agree at 420px.

The published Recursive tree fixture is available with its original branch
registry and English and Bulgarian catalogs. Its Tree editor uses the Ant
Design Vue Tree, the Reka Tree in shadcn-vue, and Vuetify Treeview with each
family's buttons, child links, and rename input. The root opens initially.
Child links open the required ancestors and keep the native collection controls.
Chromium verifies keyboard collapse, expansion, and selection. It also checks
that adding a child leaves the branch unset, choosing Folder starts with
an empty child list, renaming preserves siblings, removing a selected node
returns to its parent, and a stale confirmation leaves a replacement child
intact. A click queued during an edit cannot select a replacement node at the
same path. Readonly navigation, ancestor permissions, minItems, and descendant
validation indicators on collapsed nodes are covered. The Archive editor and child links
are also exercised in both demo modes. The
separate five-level fixture disables Add at level 5 and reports imported level
6 data at the child collection.

Recursive child links also work in positional collections. Draft 7 tuple
items and Draft 2020-12 prefix items keep their position and their own editor
schema. Only trailing items can be deleted from the tree or the child panel.
Chromium exercises both dialects with restriction disabled.

Recursive Rename preserves text composition across all three libraries.
Chromium checks that submission and form actions wait for composition to
finish, the completed name preserves sibling data, and replacing the node
discards the old draft. Escape cancels an ordinary rename.
The shared text-input guard measures rename limits in Unicode code points,
including local references and `allOf`. An overlong imported name remains
editable, and shortening it is allowed even if it still exceeds the limit.

The default Ajv factories support anonymous self-references in Draft 7 and
Draft 2020-12. A temporary registration handles Ajv’s `addUsedSchema: false`
compile error. The authored schema retains its identity, the registration is
released, and other schema resources remain available. Anonymous object and
File/Folder definitions can be replaced during editing. The Recursive object
demo preserves finite data and exposes an explicit Create object action where a
child is absent. The Ant Design Vue, shadcn-vue, and Vuetify ordinary object and
`allOf` renderers use their library's button for that action. Equivalent
same-path layouts end with a cycle message.
Recursive conditional fields use each node’s data when conditional projection
is enabled. All three standalone bundles render and edit existing children
through resource-local `#` references and Draft 2020-12 `$anchor` fragments.
The renderer projects these references onto local pointers while Ajv keeps the
authored schema and reports its original validation paths. The projection
uses Ajv's URI resolver and the validator's effective base for registered
nested resources. Unit tests cover transitive host-registered schemas,
relative registry keys and aliases, and replacing the validator to resolve a
missing reference. When the host Ajv registers used schemas, a registered
resource may also point back to the active form. The mounted form test checks
that rendering resolves this reference before Ajv compiles the authored form
and that validation retains the original error path. Chromium verifies that
each custom element reports a missing external reference without a request
and that replacing the schema restores editing with the original data.
A separate packed-browser check
installs a real Ajv instance after the missing-reference alert. It restores
the original field, validates against the registered resource, and reports
the original `schemaPath` without a request. Both modes of all three built demos
edit and validate the nested branch at 420px. The Vuetify demo assigns the
example schema and data before its web component connects, so an empty initial
form cannot overwrite the example data. The renderer reports `$dynamicRef`
and `$recursiveRef` as unsupported under the
[reference contract](../jsonforms-extended-spec/docs/spec.md#recursive-editing-and-reference-ownership).
Chromium verifies the alert with validation disabled in the standalone and
packed Web Components. In both demo modes, it replaces the schema with a
supported lexical reference and verifies that the edited value survives.
The local Svelte shadcn demo also edits an existing leaf and creates one child
at a time through both its nested ID and anchor examples at 420px.

The published Array Choices demo runs in each app. The shared chips editor
covers free and finite string choices, repeated occurrences, imported values,
array limits, and validation on the affected token. Checkbox groups and
multi-selects share the item-error lookup and expose feedback from their
interactive controls. Chromium verifies the published imported Fax value stays
visible in read-only mode, can be removed from either presentation, and clears
the associated error.
Checkbox groups, compact multi-selects, and both chip variants use the shared
array clear-all guard. Chromium verifies the localized action on hover and
focus, Enter and Space activation, focus restoration, and unchanged values
when `minItems`, readonly, a disable rule, or `clearable: false` prevents
clearing. With `restrict: false`, the action changes the field to `[]` and
reports a `minItems` error. The packed elements execute the same checks. In
the published Alert channels example at 420 pixels, all six Vue demo modes
reach the clear-all button from the trigger and return focus after clearing.
Each mode keeps the button fully within the viewport.
In the same keyboard check, the local React Ant Design, React shadcn, and Svelte
shadcn demos visit individual removal actions or move to another field
without reaching a clear-all action.

The shared choice-card renderer dispatches at rank 21 in all three families.
Chromium checks typed and structured choices, disabled cards, keyboard focus,
selected markup, the image URL gate, and confirmation for populated branches.
It also checks inline details, `GENERATE`, registered details, and registry
fallback in the published Choice Controls fixture. The Vuetify custom element
loads the shared card styles inside its shadow root. Unit checks verify enum
precedence, branch identifier validation, and label fallback for cyclic card
content while allowing a presentation node to be reused within a card.

The card group exposes a localized, keyboard-accessible clear button for value
and branch cards. A branch clear shares the dropdown's preservation rules,
restores focus to the first enabled card, and keeps enclosing fields editable
without selecting a branch. Chromium covers cancel, confirm, host replacement,
readonly, and required feedback after clearing a false value. Branch fitting
probes validate copies because Ajv can apply defaults to a failing alternative.
Choice cards and `oneOf` dropdowns and tabs share branch-selection state. The
focused standalone tests verify that choosing a card with only enclosing data
needs no confirmation and that replacing the data with shared fields clears
the selected card and detail form.
The discriminator feedback check covers translated guidance, invalid state,
message associations, and validation visibility for dropdowns, tabs, and cards
in all three families. It checks both a required-property error at an escaped
JSON Pointer and an Ajv discriminator error at a sibling path.
At 420 pixels the Approve card can be cleared from the keyboard in all six Vue
demo modes. The standalone touch tests tap a selected card and clear it in all
three families. In the local React Ant Design, React shadcn, and Svelte shadcn builds,
Tab moved from Approve to the next choice groups without a clear action in the
tested card.

All three families use the shared Markdown renderer and URL policy. The Label
Markup and Presentation demos load the published fixtures. Chromium checks
localized Markdown, rejected links, the profile toggle, scope-bound images,
and diagnostic events. The package suite checks independent HTML and image
gates, allowlisted rendering, and unsafe URL rejection. Choice cards reuse
this parser with non-interactive content and report malformed choice identifiers
through the same diagnostic pipeline. Vuetify file cells wrap attachment names
and removal buttons inside narrow columns. Chromium verifies both removal
buttons with pointer clicks and checks that immutable edits preserve the grid
row ID.

The shared Label renderer uses the same CEL engine as React and Svelte.
The published Label Interpolation demo is available in all three Vue catalogs.
Tests cover separate parameter and message scopes, the dynamic-access gate,
the active locale, numeric and timestamp formatting, and parameter span
precedence. Markdown tracking checks a second parse against the original and
renders the original nodes. Authored raw HTML uses the spec's unmarked
fallback. Diagnostics for other extension surfaces remain open.

The Label suite consumes the published `styling-named-values`,
`styling-invalid-local-default`, `styling-label-override-precedence`,
`styling-translation-order`, `interpolation-explicit-locale`,
`interpolation-undeclared-locale`, `styling-markdown-equivalence`, and
`styling-markdown-urls` vectors, plus CEL helpers. Chromium runs
`interpolation-explicit-locale` through Ant Design Vue, shadcn-vue, and
Vuetify with the shared membership fixture and verifies the encoded profile
link and the host context's dynamic-access gate.

Chromium runs the published marker-update and eligibility fixtures in all three
families. Changes to a local override or the host default preserve the Label's
text and formatting. The `optional` fixture exercises a declared value that
shares a name with a CEL built-in. Package tests check that authored expressions
cannot access the evaluator's private binding or undeclared variables.

The published URL-component fixture checks the literal link name and encoded
identifier in both Markdown profiles, including Unicode, literal percent
signs, and unmatched parentheses. The date-time fixture validates equivalent
offsets and live locale changes in Chromium in UTC and America/New_York.
Malformed strings, including hour 24, contribute a Label diagnostic. The
package suite also loads the published numeric and native timestamp overload
fixture and compares results with the platform formatter.
The direct Vue and web-component demos both update the encoded profile link
after editing the published account ID. They also display the fixture's
meeting time. With the same standalone inputs in UTC, the local React Ant
Design, React shadcn, and Svelte shadcn builds omitted the marker values in the
presence of the `optional` parameter and displayed hour 24 as midnight on the
following day.

- [x] Reuse the Label formatter for ordinary table summaries and Vuetify
      AG Grid values. Resolve `item` from the source row and keep `data`
      bound to the form root. Support explicit row-bound columns and keep
      Label text selectable, with a separate edit button for explicit detail.
      Scope the cell indicator to Controls exposed by that detail layout.
      The published `port-summary-search` vector runs through the formatter and
      the browser grid. The focused `--table-summaries-only` check verifies
      that the filter preserves the word boundary after a rendered Markdown
      block. Chromium also checks live root updates, client-side
      sort identity, scoped host errors, and the dynamic-access gate. All
      three built demos display the published Applicant and Contact summaries.
      At a 420-pixel viewport on a fresh load, each renders the wider table
      inside a horizontal scroll region.
- [x] Share the collection pager across ordinary tables and Vuetify AG Grid.
      Resolve the whole local pagination setting before the scoped default.
      Honor separate native AG Grid overrides in the shared footer. Keep
      absolute source indices for edits and expose off-page errors. Add
      reveals the appended row, including when AG Grid clears active column
      and quick filters to show it. Pending drafts block paging and Add until
      they can be resolved. Add checks live permissions and `maxItems` after
      settling drafts, including when the host switches to readonly or two Add
      requests arrive with one slot left.
      Chromium uses the published recruitment fixture to verify page sizes,
      earlier and later pages, error navigation, source-row edits, and page
      clamping. AG Grid checks native size and selector overrides, selection
      across pages, and a single visible pager. All three built recruitment
      demos also exercise the footer at a 420-pixel viewport.
- [x] Share the ordinary table header and column width state. Preserve each
      family's heading and action styles. Honor widths and bounds, explicit
      empty lists, row-bound keys, and the first occurrence of a duplicate
      field. Chromium checks localization, keyboard bounds, pointer and
      right-to-left resizing, draft preservation, and persistence after
      paging and a row edit.
- [x] Preserve native AG Grid groups and definitions, including computed
      columns, a native cell renderer, and an explicit empty list. The
      published AG Grid fixture verifies portable widths, grouped native
      order and widths, initial sort, and native pagination overrides.
- [x] Share whole-row dialog drafts, registry lookup, target identity checks,
      and live side and bottom detail panels. Keep the original item path and
      form schema. Preserve pane size and selection while editing. Use a
      bottom pane for compact renderers and keep bulk-delete selection
      independent of the AG Grid detail selection. Error-page navigation
      opens the row editor, including when an active grid filter hides the row.
- [x] Verify that a staged whole-row draft and a live detail panel follow a
      retained row when the host reorders the array. Closing an applied draft
      focuses the moved row’s action. Replacing every row invalidates the draft
      and returns focus to the table on Cancel. Chromium checks the plain tables
      in all three renderer families and the staged dialog in Vuetify AG Grid,
      including focus recovery when a grid redraw replaces the row action.
- [x] Give composite table cells their own staged edits, geometry, and
      focus restoration. Keep collection settings out of cell editors so a
      nested array cannot inherit the outer row editor. The published Table Row
      Details example exercises independent cell and whole-row Apply and
      Cancel actions, and distinct 720px and 900px dialogs.
- [x] Exercise cell-level dialog geometry in all three tables and Vuetify
      AG Grid. Check field-by-field dialog defaults, explicit false options,
      viewport bounds after drag, keyboard resize and viewport changes,
      right-to-left resize anchoring, and footer reachability while the body
      scrolls. The published demo also checks focus, draft retention on
      maximize, and Cancel and Apply at 390px in both host modes.
- [x] Use each UI family's icon buttons for Maximize, Restore, and Close
      in cell and whole-row dialogs. Chromium verifies keyboard activation,
      draft retention through maximize and restore, and focus return after
      Close in the three standalone elements, including Vuetify AG Grid.
- [x] Use native Clear, Remove, Cancel, and Apply buttons in composite cell
      dialogs, with destructive styling for Remove. The focused tables run
      also checks localized hover and keyboard hints, confirmation, and
      commit and discard behavior in all three families and Vuetify AG Grid.
- [x] Use destructive theme styling for the compact composite cell Remove
      icon. The focused table checks cover hover, keyboard focus and touch,
      including confirmation in plain tables and Vuetify AG Grid.
- [x] Use the UI library's confirmation dialog for deleting trailing tuple
      items. The focused `--tuples-only` suite checks localized messages,
      focus return, invalidation after host replacement, and library buttons in
      the browser dialog used within a staged composite cell editor.
- [x] Use native, localized Add, Delete, and Edit icon buttons and tooltips in
      tuples. The focused tuple suite checks hover and keyboard tooltips,
      keyboard actions, and destructive styling. The standalone editors and
      the focused tuple demo are exercised at 420 pixels.
- [x] Verify nested composite drafts in ordinary tables and Vuetify AG Grid.
      Inner Apply updates only the outer draft. Escape and backdrop dismissal
      discard it. A pointer gesture that begins inside the dialog keeps it
      open. Replacing the host value or changing a referenced root schema
      disables Apply and requires reopening.
- [x] Move draggable dialogs with the title's arrow keys and keep the resize
      handle anchored to the same corner for keyboard and pointer use. The
      published contact demo verifies movement without losing the draft in
      both Vue host modes. The tested React Ant Design, React shadcn, and Svelte
      shadcn titles were outside the tab order and stayed in place on ArrowRight.
- [x] Keep the native dialog header actions reachable when a translated title
      is wider than the dialog. The 390px row-detail check preserves the full
      accessible title and verifies Maximize, Restore, Close, and focus return
      in every renderer family.
- [x] Use the library tooltips for collection detail actions. The composite
      dialog checks verify keyboard and pointer help, localized Remove
      guidance, and unclipped tooltip content in a narrow dark dialog.
- [x] Verify the shared dialog surface, text, and action tooltips after a live
      light-to-dark switch in the standalone elements. Maximizing at 390px
      retains the new colors and the draft. The dark Contact demo passes at
      390px in all six host modes. In both Vuetify demo modes, Shrine Dark
      supplies the dialog's surface and foreground.
- At 420px, the built Vue Ant Design and shadcn-vue demos, React shadcn, and
  Svelte shadcn keep the Contact dialog and footer within the viewport. The
  built React Ant Design dialog also fits, with horizontal overflow on the
  underlying page. All five retain the draft through maximize and restore and
  discard it on Cancel. Vue puts Cancel before Apply and restores focus to
  Edit Contact in both families.
- [x] Show localized validation markers on Groups, tabs, and steps in all
      three renderer families. Count each matching entry once across
      overlapping bindings, including hidden controls. Include host errors
      under either hidden-validation mode. Chromium verifies the published
      container fixture and the Applicant tab in a whole-row draft.
- [x] Apply the shared collection toolbar marker to the ordinary tables,
      Vuetify AG Grid, expandable lists, and the Ant Design Vue and shadcn-vue
      ListWithDetail renderers. Keep the array's own error message visible
      when the element suppresses its descendant marker.
- [x] Use shared item validation in expandable arrays and ListWithDetail across
      Ant Design Vue, shadcn-vue, and Vuetify. The item detail layout can
      override the global marker and count settings. Toolbar suppression is
      independent of item feedback. The Vuetify overrides retain the native
      expansion panels, virtual list, and mutation controls. Chromium checks
      the index 1/10 boundary, hidden schema validation, localized counts,
      native list selection, and visible collection errors.
- [x] Add optional Clear and Remove to composite cell dialogs. Clear keeps the
      container, Remove unsets a declared property, and Apply commits either
      action. Verify the published Array Controls fixture, cancellation of
      pending edits, confirmation, translated labels, local and global options,
      schema bounds, and row-bound summaries. Keep keyboard navigation inside
      the dialog in both plain tables and Vuetify AG Grid, including at a
      420px viewport.
- [x] Give composite cells selectable summaries, a dedicated Edit button, and
      a separate Remove button where eligible. Verify localized generated
      descriptions, object and array type indicators, confirmation after
      external updates, and keyboard focus in plain tables and Vuetify AG Grid.
      Verify both actions by tapping at 420px and keep wide shadcn-vue tables
      inside their horizontal scroll region.
- [x] Apply outer array-panel collapsing to tables, expandable arrays,
      ListWithDetail, and AG Grid. Keep the toolbar and feedback available
      while preserving the mounted body, pagination, selection, and item
      expansion. Resolve local collapse settings before namespaced defaults.
- [x] Show direct array errors above the descendant notice. Keep the first
      invalid row reachable when a table or grid is collapsed. AG Grid
      preserves filters when a row-detail editor can show the filtered item,
      and clears them on an explicit error jump when that editor is absent.
- [x] Use Reka UI splitter primitives for shadcn-vue detail panels and keep
      row selection, draft editing, and dialog behavior in the shared renderer.
      Chromium verifies pointer resizing, RTL keyboard resizing and bounds,
      size restoration after reopening, narrow-screen stacking, and the
      opt-out from resizing. The other families pass the shared row-detail
      scenarios with their existing splitters. The three direct Vue demos
      also pass dialog and compact pane checks at 420 pixels.
- [x] Compare first-error navigation in the built Vue and React Ant Design
      demos and the Vue, React, and Svelte shadcn demos at 420 pixels. Each
      opens the row dialog with Cancel before Apply. Vue stacks the side
      panel below the table at this width. The sibling builds keep the side
      panel alongside the table. The React Ant Design page measured 1,034
      pixels wide, while the Vue and other sibling builds fit the viewport.
- [x] Share normalization and rule evaluation for `options.part` across
      ordinary layout slots and split panes. Add the marker on existing Group
      item slots in Ant Design Vue and shadcn-vue. Vuetify Group dispatches its
      children directly. Vuetify uses shared portable sizing for rank-3
      HorizontalLayout and VerticalLayout and keeps the native grid for
      layouts that use only Vuetify options. The native slot renderer preserves
      authored indices and markers for Category children. Rank-5 split layouts
      retain their existing precedence.
      Chromium exercises the published `styling-part-normalization` and
      `styling-part-placement` vectors across all three families. The built
      membership demos expose `membership-summary` around the rendered Label.
      Packed ESM and CJS consumers verify that a registered custom renderer
      receives its marker on the parent slot.
- [x] Isolate declarations that CEL rejects as reserved identifiers. A
      reference to a reserved identifier still reports its CEL diagnostic.
      Sibling substitutions work, and bracket lookup can read the corresponding
      owned key in form data.

The clear tests cover zero, optional object keys, the required validation
message, numeric empty values for dynamic properties, read-only forms, and the
clearable option. Tests also verify translated feedback, external replacement,
and discarding local text when the control scope changes. Numeric cells reuse
their family's numeric renderer and retain the surrounding table's validation
presentation. Native tooltips expose incompatible stored values without
coercion. Chromium verifies the translated label, quoted original value,
read-only keyboard inspection, and repair in ordinary tables and Vuetify
AG Grid. Formatted numeric cells still need coverage.

Ant Design Vue, shadcn-vue, and Vuetify use shared type selection. The selector
preserves the current value, displays a localized confirmation for destructive
changes, and guards clearing at array positions.
The branch schemas preserve numeric constraints and compatible defaults and
resolve scoped references. Chromium exercises selecting the current type,
cancelling with Escape, applying a schema default, and selecting JSON null in
all three standalone builds and tarballs. Shared tests also
exercise a stale confirmation, array clear guards, type-specific schema
constraints, and the distinction between null and an absent property.

The mixed primitive field uses one labeled row with its description and
validation below. Chromium starts with an absent required value, checks that
the selector uses the full width, and verifies native checkbox alignment after
selection, an invalid edit, and a read-only change.
It also checks the localized accessible type name when the visible field label
is hidden, the required state with a hidden asterisk, and the association
between the selector and validation feedback before and after choosing an object.
The description follows focus between the native selector, value editor, and
nested View action. The same behavior applies to the structured header, and
Chromium checks that the UI Schema can override the form's unfocused setting.

The three renderer families use one mixed-tree model for search with
ancestors, selection independent of filtered rows, and rebasing the selected
path after an array deletion. The model checks fixed tuple positions, minimum
collection sizes, required keys, and inherited read-only permissions. Rename
and delete use exact key segments. Literal dotted and empty keys use an
isolated editor with local schema pointers rebased to the original form.
Chromium checks search, rename, editing the hidden dotted-key node without
changing its nested neighbor, and cancelling and confirming deletion through
keyboard-accessible row actions. The checks pass against standalone and packed
components from all three families. Shared tests also cover blank and
bracketed key segments and rebasing from array index 10 after deleting index 1.
The shared tree detail cancels pending edits when the identity at a selected
array position changes. Chromium swaps two rows with equal field text, verifies
that an ordinary or literal-key draft stays off the replacement row, and edits
that row afterward. The test also verifies that an independent field settles
and that appending another row preserves a draft for the retained row. The
published literal-key vector contributes the dotted key and the rename with
leading and trailing spaces. A focused Chromium check also validates and edits
the literal key through a named anchor in an embedded schema resource in all
three families. The Ant Design Vue tree mounts a fresh native list when rows
return after an empty search. Chromium enables primitives after an empty search,
checks that focus stays on the toggle, edits the selected literal key while its
row is hidden, and confirms that clearing a later empty search restores the
previous expansion without remounting the detail editor.

Mixed type changes initialize object properties from referenced `allOf`
branches. Chromium also checks that the selected detail stays open when a
type change hides its tree row and that the search stays intact when the row
returns. The mixed array fixture delegates to the regular array editor even
when a referenced `allOf` clause contributes object-only properties. The
rendering schema drops clauses that cannot affect the selected type, while
the authored schema continues to govern validation.

The `--mixed-tree-array-positions-only` check selects null and then string in the
selected-node editor for ordinary array items and Draft 2020-12 fixed and trailing
tuple positions. It verifies that each position remains an own array entry,
the same item stays selected, and the type picker has no clear action.
The `--mixed-tree-navigation-only` check removes Item 1 while a filtered-out
descendant of Item 10 is selected. The retained selection moves to Item 9 and
the subsequent edit updates only that descendant. Both checks pass in the
standalone and packed Web Components across all three families.

Mixed-tree delete dialogs warn when a populated object or array's nested
content will be removed. The warning uses `mixed.deleteNested` and the
operation still follows the configured confirmation policy. Root mixed type
changes and tree deletes use the renderer family's dialog. Inside a staged
cell editor, a browser dialog keeps the confirmation above the outer modal
and uses the renderer family's action buttons. The type selector regains
focus after dismissal. The Chromium
fixture checks the warning, cancellation, and the confirmed removal in each
family. The package tests also cover an `always` policy for empty and scalar
values and a `never` policy for a populated item.

The published Mixed Control demo now checks the Supplier row at 420 pixels in
both host modes for all three families. The shadcn-vue tree stacks above its
detail editor on narrow containers so row actions and the selection button
have room. Chromium verifies that the desktop splitter returns at wider
sizes with its keyboard-adjusted width and the selected editor stays mounted
during reflow. React Ant Design and Svelte shadcn also open the Supplier detail
at 420 and 1,280 pixels. Svelte shadcn and Vue apply both active filters together.
React Ant Design exposes matching primitives with the visibility toggle still off.

Vuetify's rank-21 override uses native widgets. It replaces
the upstream rank-20 mixed entry and delegates value editing to the registered
renderers. All three families resolve nested
presentation and outer collapse options, and dispatch authored type-specific
detail layouts relative to the selected value. Chromium verifies nested and tree
presentation, reactive collapse settings, and Vuetify's keyboard splitter and
narrow layout. The extended registries route `structuredLayout: "code"` to
Monaco for mixed fields. This edits the original schema and value, including
JSON null, with no type selector. Invalid drafts publish one syntax error
per editor and leave the last parsed value intact. The runtime uses that error
to block form actions. Each model uses an independent schema association and
keeps references to the original form. Chromium tests two section schemas,
separate syntax errors, JSON null, and editor removal in each family with
`--mixed-json-only`. The published Mixed Control fixture is available in all
three demo catalogs.
Vuetify disables Monaco's occurrence highlighting by default for these
models to avoid a cancellation error during editor disposal.

The shared pending-edit registry is scoped to each JSON Forms instance. Numeric
and queued text edits participate, including the local Vuetify string override.
Tests cover the published `pending-delete` and
`debounced-noop-pending-settlement` cases, permission revocation, clear
superseding queued text, and host acknowledgement while a newer write is queued.
The Chromium `--collection-removal-only` suite replays `pending-delete`
with the published values in all three Web Components. It waits for a pending
table edit before the host removes the edited item, then uses a Button to
flush the form and checks that the shifted item retains its value.
Chromium verifies that a Button invoked without blur reads the current data
and validation errors, and that an unresolved numeric draft blocks that action.
All three Button renderers share this action handler. The package tests also
verify that replacing or removing a Button during a pending flush cancels the
old activation, and that a pending host promise prevents duplicate clicks.
The ordinary text adapter measures Unicode code points in fields and table
cells. It accepts shorter edits to incoming overlength values. In Chromium,
composition stays visible, blocks a Button invoked without blur, commits the
finished text, and discards a stale completion after the host replaces data.
The pending-action test also checks that a rejected paste or composition
restores a backward selection with its original anchor.
Vuetify's rank-3 text override uses native Vuetify widgets and takes precedence
over upstream StringControlRenderer at rank 1 and MultiStringControlRenderer
at rank 2. Vuetify now uses the rank-3 local text renderer for masked strings
ahead of the rank-2 upstream mask renderer. The shared adapter uses the
Maska version already required by upstream Vuetify. The published String
Controls fixture exercises alternate patterns, eager separators, Unicode
token matching, and validation of partial values. The mask scenario verifies
that a form-wide mask pattern cannot change ordinary text fields while token
and storage defaults apply to an authored mask. Chromium verifies masked
and unmasked storage, deletion at a separator, clearing, preserved imported
values, and composition before applying the mask. All three direct Vue demos
load the published fixture and display the stored booking reference with its
separator. All three families expose a named clear button for single-line
text, multiline text, suggestions, and masks. Chromium verifies Bulgarian
labels, keyboard activation, focus restoration, required feedback, disabled
and readonly guards, and explicit `clearable: false`. Clearing during
composition discards the draft and ignores the stale completion. Additional
property text keeps its key and stores an empty string. Text cells share the
keyboard clear path. Vue keeps focus in the edited cell and shows its local
validation marker until repair. The input exposes its invalid state and
references the error text while preserving authored descriptions. In sorted AG
Grid, the keyboard path preserves
the source row, including when the displayed order differs from the data order.
Existing Vuetify AG Grid text cells store an empty string on clear. The plain
tables remove the property. Numeric controls expose the translated clear
action for zero directly after the input in the keyboard order. Choice cards
follow the same clear-button visibility rules.
Free-text `anyOf` suggestions share the string draft mechanism. Chromium
checks keyboard clearing after queued text, focus restoration, required
validation, and a late composition event after clearing. The upstream AnyOf
Simple fixture runs the same keyboard action in all six demo modes at 420
pixels. The focused `--suggestions-only` check verifies referenced options,
validation for custom text, and branch editing for an enum that includes a
number. React shadcn and Svelte also require string-valued alternatives.
The `--text-cells-only` check verifies referenced suggestions through the
cell registries. It edits an object field in the Ant Design Vue and shadcn-vue
tables and a primitive row in Vuetify. Custom text retains its row-specific
validation errors, and read-only cells remain inspectable when configured.
The Contact editor at 420px exposes the clear button
through Tab and accepts Enter in Vue Ant Design, Vue shadcn, Vuetify, React
Ant Design, React shadcn, and Svelte shadcn. The three Vue demos return focus
to City. The sibling demos leave focus outside City after the action.
The same 420px comparison for the inline Applicant name found a reachable clear
button in all six demos and focus restoration in all three Vue demos.
The shared temporal draft uses the same composition lifecycle
as the string controls. Chromium verifies that date controls in Ant Design
Vue, shadcn-vue, and Vuetify retain visible composition, block
actions until it settles, and discard stale completion after host replacement.
Vuetify's three temporal overrides retain the upstream calendars, clocks,
and mask definitions and share the draft behavior for typed text. The date cell uses
the same draft handling. Chromium verifies time and date-time composition in
Ant Design Vue, shadcn-vue, and Vuetify controls. Actions stay
blocked while input is being composed or invalid and read the corrected
value after it commits.
Ant Design Vue uses its native picker input renderer to attach the shared
draft behavior. Chromium verifies that the time picker now blocks the
previously observed stale action and that date table cells in all three
families keep incomplete composition and invalid input. The direct Ant
Design Vue Temporal Controls demo also shows invalid time feedback after
the field loses focus. Masked Vuetify controls now apply their mask after
composition and leave incomplete input as a local draft. Chromium verifies
masked date, time, and date-time edits, compact time input, clearing, and
restoring the host value after stale date composition. The direct Vuetify
Temporal Controls demo also formats composed time input with seconds.
Time and date-time cells share the same draft and action guard. Chromium
checks that replacing a row with the same stored appointment discards its
composition, including in Vuetify's standard table and AG Grid.
shadcn-vue fields and cells share their picker formats and options. Ant Design
Vue forwards `ampm` to its native clock panels. Chromium checks that `ampm`
sets the picker hour range independently of the display format in fields and
cells across all three families. Numeric Day.js formats use the shared input
mask in fields and cells, including Vuetify AG Grid. `mask: false` keeps raw
text. Vuetify fields retain their upstream mask for other formats where
available. Vuetify time and date-time cells expose keyboard-accessible native
picker buttons.

Password controls use their family's buttons and inputs. Ant Design Vue puts
the actions in the Input suffix, and Vuetify uses the text field's inner append
slot. Clear precedes Reveal so removing Clear keeps Reveal in place. The
published password example exercises schema and UI-format selection, Bulgarian
action labels, input focus, keyboard toggling, composition, read-only fields,
dynamic property clearing, and masked table cells. An OTP uses one native
text-editing surface with character boxes and commits each complete edit
without the ordinary text debounce. Chromium checks that an unrestricted
overlength edit switches to the password field without dropping characters
or losing the caret. Deleting the excess restores the boxes and keeps focus.
Single-file reads now participate in the same registry. A replacement, Clear,
picker cancellation, permission change, or disposal invalidates the old read.
The scalar picker regression case is `file-picker-uri-selection`. Chromium
also exercises clearing during a held read and the picker cancellation event
for each standalone and packed renderer. Committed file-size errors now merge with host errors in the demo and web
component hosts. The registry retracts an individual editor's errors on unmount
and isolates independent nested forms. Chromium verifies preserving host errors
when the committed file is cleared.

The shared File Control demo uses the published spec example. Tests cover
attachment item references, atomic batch commits in chooser order, unchanged
values after a failed read, positional removal, duplicate handling, and
minimum and maximum counts. Chromium verifies append and positional removal in
ordinary tables across all three bundles and in Vuetify AG Grid. Vuetify's
local table forwards cell options through the native Vuetify controls. It
ranks 4 over the upstream rank-3 ordinary table, and 6 for explicitly authored
tables. Unmarked nested arrays can still use the upstream rank-4 layout.
Ordinary Vuetify AG Grid file columns use persisted attachment names for
search and sorting.
Chromium checks filename and payload queries through both quick and column
filters. The focused `--file-grid-only` check verifies sort order, matches for
each filename in a multiple-file cell, nameless attachments, and the native
column and default-column overrides. A custom column filter can search other
values while Quick Filter retains its own filename default.
With a Label summary, the file column uses the resolved label for sorting,
text filtering, and Quick Filter. The `--table-summaries-only` check verifies
that the visible label matches and the underlying filename stays out of Quick Filter.
The `--equal-grid-rows-only` browser check moves one of two equal-looking rows
with a staged dialog open. Apply writes to the retained row and preserves its
grid selection. An equal-content replacement clears the selection.

All three renderer families use one duration draft and picker model for
controls and cells. Each provides its own select, quantity fields, and
confirmation buttons. Chromium runs `duration-unchanged` and verifies Cancel,
leading zeros, minute and hour quantities above clock bounds, unsafe numbers,
read-only controls, validation of externally supplied data, and an unresolved
draft blocking a Button action. Actions wait for duration text composition.
Clearing or replacing the value discards late composition updates. The
standalone checks cover adding and removing individual units, protecting
the final unit, and focus after removing a row. Vuetify AG Grid also exercises
immediate selection. The popup checks resize an open picker to a 320-pixel
viewport and verify scrolling, placement above and below the trigger, adding
a unit, and keyboard confirmation. Vuetify passes the available height to
its native menu before placement so the menu can stay clear of the trigger.
The demo checks verify aligned remove
actions and reachable confirmation on a short viewport. The published
Temporal Controls fixture is in all three demo
catalogs. Ant Design Vue and shadcn-vue direct demos use the same extended
validator as their web components so the fixture's relative date bounds
compile. At 1,280 pixels, both direct Vue demos display the fixture's
original duration with the picker before Clear. React shadcn has the same
action order.
The duration clear button appears on hover or keyboard focus. Chromium checks
localized keyboard activation, required errors after removing the value, and
closing an open picker with an invalid staged edit. Clearing returns focus to
the input in fields and ordinary table cells. The same keyboard action works
on Session length in both Vue demo modes. In the local React and Svelte shadcn
demos, it clears the duration and leaves focus outside the field. The local
React Ant Design demo leaves the field without reaching a clear action in the
same keyboard check.

The date pickers share calendar-day bound resolution. Bounds compare calendar dates without converting them to UTC instants. The pickers intersect inclusive
and exclusive limits and update when a sibling value referenced by `$data`
changes. Chromium checks ordinary controls and table cells, including the
Vuetify AG Grid path. With `restrict: false`, an out-of-range calendar
selection commits and reports the schema error. Vuetify wraps its upstream
date renderer at rank 3, above the upstream rank 2 selection, and retains its
calendar, mask, and confirmation UI.

Date, time, and date-time controls and ordinary table cells in all three
families have a localized clear button. Chromium checks its absence when
the field is empty, read-only, or configured with `clearable: false`, its
visibility on hover and focus, keyboard activation, focus restoration, and
required validation. The standalone and packed elements share these checks.
Vuetify AG Grid also passes the keyboard and focus checks. Its date cell
removes the value and reports a required error, and its time and date-time
cells keep an empty string and report a format error.
Direct Vue and element modes also clear the published Appointment date field
with the keyboard at 420 pixels. Vuetify uses its native picker and text-field
clear slot. Ant Design Vue adds the button beside the picker suffix.
The same field fits at 420 pixels in all Vue modes and in the React and Svelte
shadcn demos. All three sibling demos offer a keyboard clear button. React Ant
Design restores focus, although its date field extends beyond that viewport.
React shadcn and Svelte shadcn leave focus outside the cleared date input.

Chromium checks that impossible dates stay local in all three families and
that an invalid control draft blocks a form action.

The clock pickers use one bounds calculation. Whole-minute and whole-second
choices are rounded into the intersection of literal and `$data` limits.
When the save format uses `SSS`, picker edits retain the stored milliseconds
in controls and table cells. The bounds account for that fraction when
deciding which minutes and seconds are selectable.
Time-only bounds use the value the picker would serialize, with offsets
compared on the validator's reference date. Date-time boundaries with an
offset compare as instants and project onto the picker's calendar day.
Chromium verifies the first eligible minute in all three ordinary time
controls, plus a date change that makes the staged time invalid. All three
families preserve the committed value and disable confirmation when the
draft is out of range. Ant Design Vue keeps its native picker preview and
accepts the corrected time after rejecting Enter. The shadcn-vue
confirmation footer stays reachable in a short viewport.

Time and date-time table cells use the same bounds calculation. Vuetify
keeps an invalid immediate date-time selection local and uses the selected
day to constrain the clock. Chromium covers consecutive lower and upper
boundary days in one field, upper-bound correction in the mobile picker
and AG Grid, and staged date-time confirmation in cells. Chromium verifies
that the picker blocks nonexistent local times during a daylight-saving gap
and that typing a timestamp with an explicit offset preserves the wall time
and offset. When the display and save formats both include offsets, picker
edits use the stored wall time and offset. `--picker-explicit-offsets-only`
checks all three families with a nonlocal offset, including limits that cross
UTC midnight and a date-time inside the browser's local daylight-saving gap.
Time controls and table cells retain fractional seconds and convert compact
display offsets to their configured storage syntax. Chromium
also verifies that editing minutes in the repeated autumn hour
keeps the stored offset and satisfies the lower bound for that occurrence.
The offset-bound time scenario runs in UTC and Honolulu across all three
web components. It checks that the picker allows the final eligible minute
and the default validator accepts the saved value. Both supported schema
dialects use the same offset-aware time and date-time validation.

- [x] Compare picker selections against the literal offset in the save format. With `[+02:00]`, a lower bound of `2026-06-16T12:00:00Z` makes `14:00` the first eligible wall time. `--picker-literal-offsets-only` covers fields and cells, including Vuetify AG Grid, with bounds that cross UTC midnight and typed edits during a local daylight-saving gap. `--demo-literal-offsets-only` checks the saved value through form import and export in both demo host modes.

Ant Design Vue dates can stage changes for Apply or Cancel. Time and date-time
pickers commit eligible selections immediately with `showActions: false` and
use labeled confirmation actions when staging is enabled. Chromium checks
immediate time and date-time edits and staged date edits in fields and table cells.
Time and date-time pickers honor explicit clock columns. Chromium checks
minute-only editing, second-only editing, and ordinary clock fallback for a
date-only view list. All three families open the finest requested calendar
view. Chromium checks a year-only picker saving a full date and a staged
month change that preserves the date-time clock, including hidden seconds.
Month and year grids use each library's buttons for paging and selection.
The date-time scenario covers fields, tables, and Vuetify AG Grid. The three
direct demos also render the published year-and-month example. Vuetify's
coarse calendar intersects the native `allowedDates` filter with schema
bounds. Chromium checks an allowlist in the month view and a native date
callback in the year view. A period with no eligible date stays disabled.

Direct users of upstream Vue JSON Forms can set `config.restrict: true` to use
the demo and web-component default. Upstream includes `restrict: false` in the
configuration it supplies to renderers.
