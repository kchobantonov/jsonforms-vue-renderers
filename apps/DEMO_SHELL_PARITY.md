# Demo Shell Parity Notes

Vuetify is the baseline demo shell. Renderer demos should keep the same shared
application behavior while using their own UI library components.

## Shared Shell Features

- App bar with navigation toggle, form-only toggle, web component toggle,
  GitHub link, theme/settings access, and tooltips for icon-only actions.
  Web component mode is a top-level icon toggle using the shared web component
  logo, not a settings drawer option.
- Example drawer with search and active example selection.
- Settings drawer for renderer-agnostic JSON Forms options:
  readonly, validation mode, locale, hide required asterisk, show descriptions,
  restrict max length/items, trim text values, break horizontal layouts when the
  renderer supports it, filter errors before touch, filtered error keywords,
  allow additional properties by default, and hide checkbox labels.
- Renderer-specific settings stay local to that renderer. Vuetify-only options
  such as blueprint, variant, and icon set are not copied to other demos.
- Prefer icon buttons with accessible labels/tooltips for compact actions such
  as navigation, settings, add, remove, and web component toggles.

## AntDV Pass

- Replaced text topbar actions with Ant Design icon buttons and tooltips.
- Added GitHub action to match the Vuetify app bar.
- Added supported renderer-agnostic settings to the AntDV settings drawer:
  trim, break horizontal layouts, filter errors before touch, filtered error
  keywords, allow additional properties by default, and hide checkbox labels.
- Wired the new settings into the JSON Forms config and web component config.
- Added AntDV renderer support for trimming text values and filtering only the
  configured error keywords before touch.
- Changed AntDV array add/remove controls to icon buttons with accessible labels.
- Fixed required label rendering to prefer the raw label and only remove one
  generated required suffix as a fallback, preserving real `*` characters in
  labels.

## Remaining Demo Sets

- Reka: common settings and top-level actions aligned; renderer-specific
  options remain out of scope. Array add/remove controls are icon buttons with
  accessible labels.
- Ark: common settings and top-level actions aligned; renderer-specific
  options remain out of scope. Array add/remove controls are icon buttons with
  accessible labels.
- Shadcn: common settings and top-level actions aligned; renderer-specific
  options remain out of scope. Array add/remove controls are icon buttons with
  accessible labels.
- PrimeVue: common settings and top-level actions aligned; PrimeVue theme and
  array options remain PrimeVue-specific. The shared `hideCheckboxLabel` option
  is supported by the boolean checkbox renderer.
