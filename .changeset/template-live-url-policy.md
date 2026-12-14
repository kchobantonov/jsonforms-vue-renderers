---
'@chobantonov/jsonforms-vue-extended-renderers': patch
---

Apply the live form URL policy to rendered Ractive and Vue template attributes. Tightening the policy removes blocked URLs while preserving the mounted template and delegated draft. Relaxing it restores eligible URLs when form data is unchanged.
