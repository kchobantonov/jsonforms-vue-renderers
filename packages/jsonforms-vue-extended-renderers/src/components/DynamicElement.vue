<script lang="ts">
import { defineComponent, h, type PropType } from 'vue';

const allowedTags = [
  'div',
  'span',
  'p',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'aside',
  'ul',
  'ol',
  'li',
  'button',
  'a',
  'strong',
  'em',
  'small',
  'label',
  'slot',
  'style',
] as const;

const dangerousAttributes = new Set([
  // HTML injection
  'innerhtml',
  'outerhtml',
  'srcdoc',

  // Form manipulation
  'action',
  'formaction',
  'formenctype',
  'formmethod',
  'formtarget',

  // CSS injection
  'style',

  // Import/module related
  'import',
  'importmap',

  // Meta refresh
  'http-equiv',

  // Sandbox escaping
  'sandbox',
]);

type AllowedTag = (typeof allowedTags)[number];

function isAllowedTag(value: unknown): value is AllowedTag {
  return typeof value === 'string' && allowedTags.includes(value.toLowerCase() as AllowedTag);
}

const allowedUrlPrefixes = ['/', './', '../', 'http://', 'https://', 'mailto:', 'tel:', '#'];

function isSafeUrl(url: string): boolean {
  const lower = url.toLowerCase().trim();
  return allowedUrlPrefixes.some((prefix) => lower.startsWith(prefix));
}

function warn(message: string) {
  if ((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV) {
    console.warn(`[DynamicElement] ${message}`);
  }
}

function blockedAttribute(key: string, value: unknown) {
  const lower = key.toLowerCase();
  if (dangerousAttributes.has(lower)) return `Dangerous attribute "${key}" was blocked.`;
  if (lower.startsWith('on')) return `Event handler "${key}" was blocked.`;
  if ((lower === 'href' || lower === 'src') && typeof value === 'string' && !isSafeUrl(value)) {
    return `Unsafe URL blocked: ${value}`;
  }
}

function safeAttributes(attrs: Record<string, unknown>) {
  const allowed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    const reason = blockedAttribute(key, value);
    if (reason) warn(reason);
    else allowed[key] = value;
  }
  return allowed;
}

export default defineComponent({
  name: 'dynamic-element',
  inheritAttrs: false,
  props: {
    tag: {
      type: String as PropType<AllowedTag>,
      required: true,
      validator: isAllowedTag,
    },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const tag = typeof props.tag === 'string' ? props.tag.toLowerCase() : props.tag;

      if (!isAllowedTag(tag)) {
        warn(`Invalid tag "${props.tag}" was blocked.`);
        return null;
      }

      return h(
        tag,
        safeAttributes(attrs),
        Object.keys(slots).length
          ? Object.fromEntries(Object.entries(slots).map(([name, slotFn]) => [name, slotFn]))
          : undefined,
      );
    };
  },
});
</script>
