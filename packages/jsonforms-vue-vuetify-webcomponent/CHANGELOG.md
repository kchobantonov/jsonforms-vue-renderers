# @chobantonov/jsonforms-vue-vuetify-webcomponent

## 2.0.0

### Major Changes

- 7ee1768: Require the form's `config.jsonformsExtended.security.allowScriptEvaluation` opt-in for the `dynamicDefaults` function provider. Check permission before compiling and before each use of a cached provider. Direct Vue hosts can pass `withValidatorPolicy` as middleware. Date, time, query, and other non-script defaults remain available without the opt-in.
- 7ee1768: Support recursive editors within nested schema IDs and anchors. Register external schemas with Ajv and pass it through the web component’s `ajv` property. Web components now report missing references without fetching schema URLs. Validation continues to use the authored schema and its original reference paths.
- 7ee1768: Require `config.jsonformsExtended.security.allowScriptEvaluation: true` for trusted serialized `condition.validate` predicates. Support them in composed rules and registered or inline details, and keep guarded actions disabled when permission is absent or evaluation fails. Application-provided function predicates retain their existing behavior.
- 7ee1768: Rename the Vuetify custom element to `<jsonforms-vue-vuetify>` and its standalone
  script to `jsonforms-vue-vuetify.js`. Update HTML tags, JavaScript selectors,
  custom-element compiler settings, and script URLs when upgrading.

### Minor Changes

- 7ee1768: Add optional outer array collapse while keeping editors mounted. Present direct array errors above the descendant notice and let tables and AG Grid reveal the first invalid row.
- 7ee1768: Paginate ordinary array tables and Vuetify AG Grid using the portable collection settings. Keep edits bound to source rows, expose off-page errors, and reveal newly added rows. Honor native AG Grid pagination overrides in the shared footer.
- 7ee1768: Add localized validation indicators for Groups, tabs, steps, and collection toolbars, including hidden descendants and host-supplied errors.
- 7ee1768: Add a `/define` browser entry for manual custom-element registration in all three Vue families. Each tag owns its constructor and defaults. Preserve pre-upgrade properties, native slots and events, and the default tag registered by the main entry.
- 7ee1768: Evaluate localized Label text with CEL, support opt-in named substitution spans, and expose the gated host value context through the Vue provider and custom-element property.
- 7ee1768: Render policy-controlled Markdown Labels, Links, and ImageViews across all three families. Expose authoring diagnostics through a Vue injection key and the custom elements. Load the attachment-list styles in Vuetify and preserve grid row identity during immutable file edits.
- 7ee1768: Add accessible column resizing to array tables and preserve native AG Grid column groups, computed columns, and explicit empty column definitions.
- 7ee1768: Add whole-row draft dialogs and resizable detail panels for array tables and Vuetify AG Grid. Give composite cell dialogs independent draft and geometry settings.

### Patch Changes

- 7ee1768: Support year and month selection for date and date-time controls across the three renderer families. Coarse date-time selections preserve the stored clock and use the configured save format.
- 7ee1768: Apply shared validation indicators to expandable array items and ListWithDetail. Keep collection toolbar suppression independent of item and collection error messages.
- 7ee1768: Separate selectable composite cell summaries from the Edit and Remove buttons. Localize generated descriptions, honor opt-in type indicators, and apply the shared removal rules in tables and AG Grid. Keep wide shadcn-vue tables inside their scroll region on touch screens.
- 7ee1768: Select the draft 2020-12 validator when the root schema declares it, including
  for positional tuples with `prefixItems`. Allow hosts to install and replace
  a caller-supplied Ajv instance through the web component's JavaScript property.
- 7ee1768: Preserve host-supplied Vuetify options, accept custom date adapter constructors, and fall back to a built-in palette when an updated theme name is unavailable.
  
  Dispose the temporary theme subscription after each palette replacement.
- 7ee1768: Publish generated TypeScript declarations for Vue renderer packages and
  custom elements. Expose the Vuetify extended stylesheet through the package
  exports alongside its ESM and CommonJS entries.
- 7ee1768: Publish size validation for a file committed with restriction disabled alongside
  host-provided errors. Clear or replace the attachment to retract its size error.
  Keep errors scoped to the form and the editor that owns them.
- 7ee1768: Apply Monaco palettes to individual editors so a form can change modes without retheming host-owned editors or neighboring forms. Preserve named Vuetify palettes and isolate theme settings per element. Use the shared mode when the deprecated dark attribute is absent.
- 7ee1768: Add typed choice cards with native radio interaction, safe rich content, branch details, and guarded branch switching. Load the shared card styles inside the Vuetify custom element.
- 7ee1768: Expose a validity-change event on all Vue web components and resolved Vue forms so hosts can observe pending edits, schema errors, and additional errors independently of data changes.
  
  Keep shadcn-vue text and multiline fields focusable when readonly if `separateReadonlyFromDisabled` is enabled.
- 7ee1768: Apply live Vuetify palette updates from object properties and JSON attributes. Honor system mode and the palette's declared dark setting while keeping Monaco's text and focus. Use the Vuetify options locale when the host omits the locale property.
- 7ee1768: Use the browser CSS parser to register custom Web Component fonts in the owning document. Preserve form-local selectors, handle supported stylesheet imports, and retain custom faces while another mounted form still uses them.
  
  Resolve nested font stylesheet imports with cycle protection and preserve custom font precedence when bundled fonts finish loading later.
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
- Updated dependencies [7ee1768]
- Updated dependencies [b7367a4]
- Updated dependencies [a86706e]
- Updated dependencies [e221568]
- Updated dependencies [9029f8c]
- Updated dependencies [5274818]
- Updated dependencies [6add610]
- Updated dependencies [8eb32f0]
- Updated dependencies [cf9ccc4]
- Updated dependencies [52b612f]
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
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
- Updated dependencies [7ee1768]
  - @chobantonov/jsonforms-vue-vuetify-extended-renderers@2.0.0
  - @chobantonov/jsonforms-vue-extended-renderers@2.0.0
