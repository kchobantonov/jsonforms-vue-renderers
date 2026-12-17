# @chobantonov/jsonforms-vue-antdv-webcomponent

Self-registering Ant Design Vue web component for JSON Forms.

- Custom element tag: `jsonforms-vue-antdv`
- Bundle file: `jsonforms-vue-antdv.js`

```html
<script type="module" src="./dist/jsonforms-vue-antdv.js"></script>

<jsonforms-vue-antdv
  schema='{"type":"object","properties":{"name":{"type":"string"}}}'
  uischema='{"type":"Control","scope":"#/properties/name"}'
  data='{"name":"Ada"}'
  mode="system"
></jsonforms-vue-antdv>
```

Object-valued inputs can also be assigned as JavaScript properties. The element
emits composed `change` and `handle-action` custom events.

Listen for `validity-change` before mounting the element to receive its initial
and subsequent validation states. Read `current`, `pending`, `valid`,
`errors`, and `additionalErrors` from the `JsonFormsValidityEvent` in
`event.detail[0]`.
An unresolved schema reports `current: false` and `valid: false`.
Additional errors remain available while schema validation is unavailable.
