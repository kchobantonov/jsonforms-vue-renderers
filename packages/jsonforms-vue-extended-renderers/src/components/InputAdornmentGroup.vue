<template>
  <span v-if="entries.length" class="jsonforms-input-adornment-group" :data-adornment-group="edge">
    <span v-for="(entry, index) in entries" :key="index" class="jsonforms-input-adornment">
      <span
        v-bind="entry.attributes"
        :aria-describedby="entry.tooltip ? entry.tooltipId : undefined"
        :tabindex="entry.tooltip ? 0 : undefined"
        @focus="showTooltip"
        @pointerenter="showTooltip"
        @blur="leaveTooltip"
        @pointerleave="leaveTooltip"
        @keydown.esc="hideTooltip"
        @click.stop
        >{{ entry.text }}</span
      >
      <span
        v-if="entry.tooltip"
        :id="entry.tooltipId"
        popover="manual"
        role="tooltip"
        class="jsonforms-input-adornment-tooltip"
        >{{ entry.tooltip }}</span
      >
    </span>
  </span>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, useId } from 'vue';
import type { InputAdornment } from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{ entries: InputAdornment[]; edge: 'start' | 'end' }>();
const translate = useTranslator();
const id = useId();
const tooltipId = (index: number) => `${id}-adornment-${index}`;
const icons = new Map([
  ['information', 'ⓘ'],
  ['lock', '🔒︎'],
  ['schedule', '◷'],
]);
type DisplayAdornment = {
  text: string;
  attributes?: Record<string, string>;
  tooltip?: string;
  tooltipId?: string;
};
function localize(i18n: string | undefined, part: string, fallback: string) {
  return i18n ? translate.value(`${i18n}.${part}`, fallback) : fallback;
}

function describeIcon(entry: Extract<InputAdornment, { label: string }>): DisplayAdornment {
  const label = localize(entry.i18n, 'label', entry.label);
  return {
    text: icons.get(entry.icon) ?? label,
    attributes: { role: 'img', 'aria-label': label },
  };
}

function describeAdornment(
  entry: Exclude<InputAdornment, { decorative: true }>,
  index: number,
): DisplayAdornment {
  const text =
    entry.kind === 'icon'
      ? describeIcon(entry)
      : { text: localize(entry.i18n, 'text', entry.text) };
  return {
    ...text,
    tooltip: entry.tooltip ? localize(entry.i18n, 'tooltip', entry.tooltip) : undefined,
    tooltipId: tooltipId(index),
  };
}

const entries = computed(() =>
  props.entries.flatMap((entry, index): DisplayAdornment[] => {
    if (entry.kind === 'text' || !entry.decorative) return [describeAdornment(entry, index)];
    const icon = icons.get(entry.icon);
    return icon ? [{ text: icon, attributes: { 'aria-hidden': 'true' } }] : [];
  }),
);

function showTooltip(event: Event) {
  const anchor = event.currentTarget as HTMLElement;
  const tooltip = anchor.nextElementSibling as HTMLElement | null;
  if (!tooltip) return;
  tooltip.showPopover();
  const { left, bottom, top } = anchor.getBoundingClientRect();
  const { width, height } = tooltip.getBoundingClientRect();
  tooltip.style.left = `${Math.max(8, Math.min(left, window.innerWidth - width - 8))}px`;
  tooltip.style.top = `${bottom + height + 8 <= window.innerHeight ? bottom + 4 : Math.max(8, top - height - 4)}px`;
}

function hideTooltip(event: Event) {
  const tooltip = (event.currentTarget as HTMLElement).nextElementSibling as HTMLElement | null;
  if (!tooltip?.matches(':popover-open')) return;
  if (event.type === 'keydown') event.stopPropagation();
  tooltip.hidePopover();
}

function leaveTooltip(event: Event) {
  if (!(event.currentTarget as HTMLElement).matches(':focus, :hover')) hideTooltip(event);
}
</script>

<style scoped>
.jsonforms-input-adornment-group {
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
  color: inherit;
  font-size: 0.875em;
  min-inline-size: 0;
  max-inline-size: 100%;
}
.jsonforms-input-adornment {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
[tabindex] {
  cursor: help;
}
.jsonforms-input-adornment-tooltip {
  inset: auto;
  margin: 0;
  max-inline-size: min(15rem, calc(100vw - 1rem));
  padding: 0.4rem 0.6rem;
  border: 1px solid color-mix(in srgb, currentColor 25%, transparent);
  border-radius: 0.35rem;
  background: var(
    --jsonforms-adornment-tooltip-background,
    var(--ant-color-bg-elevated, var(--jsonforms-shadcn-surface, Canvas))
  );
  color: var(
    --jsonforms-adornment-tooltip-foreground,
    var(--ant-color-text, var(--jsonforms-shadcn-text, CanvasText))
  );
  font: inherit;
  overflow-wrap: anywhere;
}
.jsonforms-input-adornment-tooltip:is(.v-field *) {
  --jsonforms-adornment-tooltip-background: rgb(var(--v-theme-surface));
  --jsonforms-adornment-tooltip-foreground: rgb(var(--v-theme-on-surface));
}
</style>
