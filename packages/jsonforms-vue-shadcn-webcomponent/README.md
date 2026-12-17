# @chobantonov/jsonforms-vue-shadcn-webcomponent

Self-registering shadcn-vue web component for JSON Forms.

- Custom element tag: `jsonforms-vue-shadcn`
- Bundle file: `jsonforms-vue-shadcn.js`

```html
<script type="module" src="./dist/jsonforms-vue-shadcn.js"></script>

<jsonforms-vue-shadcn
  schema='{"type":"object","properties":{"name":{"type":"string"}}}'
  uischema='{"type":"Control","scope":"#/properties/name"}'
  data='{"name":"Ada"}'
  mode="system"
></jsonforms-vue-shadcn>
```

Object-valued inputs can also be assigned as JavaScript properties. The element
emits composed `change` and `handle-action` custom events.

Listen for `validity-change` before mounting the element to receive its initial
and subsequent validation states. Read `current`, `pending`, `valid`,
`errors`, and `additionalErrors` from the `JsonFormsValidityEvent` in
`event.detail[0]`.
An unresolved schema reports `current: false` and `valid: false`.
Additional errors remain available while schema validation is unavailable.
