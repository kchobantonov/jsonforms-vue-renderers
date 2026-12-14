---
'@chobantonov/jsonforms-vue-extended-renderers': patch
---

Resolve mixed-tree property and item editors against referenced `allOf` branches and matching property patterns. Respect declared and required keys, inherited read-only constraints, property names, and collection limits when editing the selected node. Guard isolated clear operations with the same rules as removing a node.
