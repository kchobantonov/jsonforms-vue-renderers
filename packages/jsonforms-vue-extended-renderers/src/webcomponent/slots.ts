/**
 * Framework-agnostic slot security for JSON Forms web components.
 *
 * Web components expose named slots (e.g. `styles`, `form-header`,
 * `form-footer`) into which a host page can project arbitrary light-DOM
 * content. To avoid that becoming an injection vector we validate the elements
 * assigned to each slot against an allow/deny policy and remove anything
 * dangerous. This logic is identical for every renderer set, so it lives here.
 */

/**
 * Tags that are never allowed in any slot, regardless of per-slot rules.
 */
export const DANGEROUS_TAGS: readonly string[] = [
  'SCRIPT',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'APPLET',
  'CANVAS', // Can be used for fingerprinting/malicious drawing
  'META', // Can redirect or change document behavior
  'BASE', // Can redirect or change document behavior
];

/**
 * Per-slot allow/deny policy. `allow` is a whitelist (anything not listed is
 * rejected); `deny` is a blacklist (only listed tags are rejected).
 */
export interface SlotRule {
  readonly allow?: readonly string[];
  readonly deny?: readonly string[];
}

export type SlotRules = Readonly<Record<string, SlotRule>>;

/**
 * Default policy shared by the renderer-set web components: the `styles` slot
 * accepts only `<style>`/`<link>`, while the header/footer slots reject them.
 */
export const defaultSlotRules: SlotRules = {
  styles: {
    allow: ['STYLE', 'LINK'],
  },
  'form-header': {
    deny: ['STYLE', 'LINK'],
  },
  'form-footer': {
    deny: ['STYLE', 'LINK'],
  },
};

/**
 * Validate the elements currently assigned to a slot, removing any that violate
 * the global dangerous-tag list or the slot's allow/deny rules. Exported so it
 * can be unit-tested independently of the DOM `slotchange` event.
 */
export const enforceSlotRules = (
  slot: HTMLSlotElement,
  rules: SlotRules = defaultSlotRules,
): void => {
  const rule = rules[slot.name];
  if (!rule) return;

  slot.assignedElements().forEach((el) => {
    if (DANGEROUS_TAGS.includes(el.tagName)) {
      console.error(
        `Security violation: <${el.tagName.toLowerCase()}> is not allowed in any slot. Element removed.`,
      );
      el.remove();
      return;
    }

    // Deny list check (highest priority)
    if (rule.deny && rule.deny.includes(el.tagName)) {
      console.error(
        `Denied: <${el.tagName.toLowerCase()}> removed from "${slot.name}".`,
      );
      el.remove();
      return;
    }

    if (rule.allow && !rule.allow.includes(el.tagName)) {
      console.error(
        `Consider using ${rule.allow.join(', ')} tags for ${slot.name} slot`,
      );
      el.remove();
      return;
    }
  });
};

/**
 * Attach a `slotchange` listener on the given shadow root that enforces the
 * slot rules whenever projected content changes. Returns a disposer that
 * removes the listener.
 */
export const installSlotSecurity = (
  root: ShadowRoot,
  rules: SlotRules = defaultSlotRules,
): (() => void) => {
  const handler = (e: Event) => {
    const slot = e.target;
    if (slot instanceof HTMLSlotElement && slot.name in rules) {
      enforceSlotRules(slot, rules);
    }
  };

  root.addEventListener('slotchange', handler);
  return () => root.removeEventListener('slotchange', handler);
};
