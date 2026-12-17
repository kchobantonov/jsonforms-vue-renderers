<script lang="ts">
import { defineComponent, h } from 'vue';

const allowedSlotAttributes = new Set([
  'name',
  'slot',
  'id',
  'class',
  'style',
  'title',
  'aria-label',
  'aria-describedby',
  'role',
]);

function isAllowedSlotAttribute(key: string) {
  const attribute = key.toLowerCase();
  if (allowedSlotAttributes.has(attribute)) return true;
  if (import.meta.env.DEV) {
    const kind = attribute.startsWith('on') ? 'Event handler' : 'Irrelevant attribute';
    console.warn(`[SlotElement] ${kind} "${key}" was blocked.`);
  }
  return false;
}

export default defineComponent({
  name: 'slot-element',
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    return () => {
      const safeAttrs = Object.fromEntries(
        Object.entries(attrs).filter(([key]) => isAllowedSlotAttribute(key)),
      );
      return h('slot', safeAttrs, slots.default?.());
    };
  },
});
</script>
