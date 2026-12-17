<template>
  <div
    class="jsonforms-shadcn-webcomponent"
    :class="{ dark: effectiveDark }"
    :dir="rtlEnabled ? 'rtl' : 'ltr'"
  >
    <SlotElement name="styles"></SlotElement>

    <DynamicElement tag="style" type="text/css">
      {{ props.customStyle }}
    </DynamicElement>

    <SlotElement name="form-header">
      <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-shadcn> to fill this slot -->
    </SlotElement>

    <ConfigProvider :dir="rtlEnabled ? 'rtl' : 'ltr'">
      <ResolvedJsonForms
        part="json-forms"
        :state="state"
        @change="emit('change', $event)"
        @validity-change="emit('validity-change', $event)"
        @handle-action="emit('handle-action', $event)"
      />
    </ConfigProvider>

    <SlotElement name="form-footer">
      <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-shadcn> to fill this slot -->
    </SlotElement>
  </div>
</template>

<script setup lang="ts">
import bundledFonts from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import {
  DynamicElement,
  SlotElementComponent as SlotElement,
  useWebComponentChrome,
  useWebComponentEvents,
  useWebComponentPresentation,
  useWebComponentForm,
  webComponentHostDefaults,
  type WebComponentHostProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ResolvedJsonForms,
  shadcnExtendedCells,
  shadcnExtendedRenderers,
} from '@chobantonov/jsonforms-vue-shadcn-extended-renderers';
import { shadcnCells, shadcnRenderers } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import type { ValidationMode } from '@jsonforms/core';
import { ConfigProvider } from 'reka-ui';
import { markRaw } from 'vue';

type HostProps = Omit<WebComponentHostProps, 'validationMode'> & {
  validationMode?: ValidationMode;
};
const props = withDefaults(defineProps<HostProps>(), webComponentHostDefaults);

defineEmits(['change', 'handle-action', 'ui-diagnostic', 'validity-change']);
const emit = useWebComponentEvents();

const renderers = markRaw([...shadcnRenderers, ...shadcnExtendedRenderers]);
const cells = markRaw([...shadcnExtendedCells, ...shadcnCells]);
const { state } = useWebComponentForm({ props, renderers, cells, emit });
const { rtlEnabled, effectiveDark } = useWebComponentPresentation(props);

useWebComponentChrome({
  customStyle: () => props.customStyle,
  fontNamespace: 'jsonforms-vue-shadcn',
  bundledFonts,
});
</script>

<style>
:host {
  display: block;
  min-width: 0;
  font: inherit;
}

:host,
:host *,
:host *::before,
:host *::after {
  box-sizing: border-box;
}

.jsonforms-shadcn-webcomponent {
  width: 100%;
  min-width: 0;
  --jsonforms-shadcn-wc-background: hsl(0 0% 100%);
  --jsonforms-shadcn-wc-surface: hsl(0 0% 100%);
  --jsonforms-shadcn-wc-field-background: hsl(0 0% 100%);
  --jsonforms-shadcn-wc-text: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-label-color: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-muted: hsl(215.4 16.3% 46.9%);
  --jsonforms-shadcn-wc-muted-background: hsl(210 40% 96.1%);
  --jsonforms-shadcn-wc-border: hsl(214.3 31.8% 91.4%);
  --jsonforms-shadcn-wc-ring: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-primary: hsl(222.2 47.4% 11.2%);
  --jsonforms-shadcn-wc-primary-foreground: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-danger: hsl(0 84.2% 60.2%);
  --jsonforms-shadcn-wc-danger-background: hsl(0 84.2% 60.2% / 0.1);
  color: var(--jsonforms-shadcn-text);
  background: var(--jsonforms-shadcn-surface);
}

.jsonforms-shadcn-webcomponent,
.jsonforms-shadcn-webcomponent
  :is(
    .jsonforms-shadcn-control,
    .jsonforms-shadcn-mixed,
    .jsonforms-shadcn-group,
    .jsonforms-shadcn-array-list,
    .jsonforms-shadcn-categorization,
    .jsonforms-shadcn-additional-properties
  ) {
  --jsonforms-shadcn-background: var(--jsonforms-shadcn-wc-background);
  --jsonforms-shadcn-surface: var(--jsonforms-shadcn-wc-surface);
  --jsonforms-shadcn-field-background: var(--jsonforms-shadcn-wc-field-background);
  --jsonforms-shadcn-text: var(--jsonforms-shadcn-wc-text);
  --jsonforms-shadcn-label-color: var(--jsonforms-shadcn-wc-label-color);
  --jsonforms-shadcn-muted: var(--jsonforms-shadcn-wc-muted);
  --jsonforms-shadcn-muted-background: var(--jsonforms-shadcn-wc-muted-background);
  --jsonforms-shadcn-border: var(--jsonforms-shadcn-wc-border);
  --jsonforms-shadcn-ring: var(--jsonforms-shadcn-wc-ring);
  --jsonforms-shadcn-primary: var(--jsonforms-shadcn-wc-primary);
  --jsonforms-shadcn-primary-foreground: var(--jsonforms-shadcn-wc-primary-foreground);
  --jsonforms-shadcn-danger: var(--jsonforms-shadcn-wc-danger);
  --jsonforms-shadcn-danger-background: var(--jsonforms-shadcn-wc-danger-background);
}

.jsonforms-shadcn-webcomponent.dark {
  color-scheme: dark;
  --jsonforms-shadcn-wc-background: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-surface: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-field-background: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-text: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-label-color: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-muted: hsl(215 20.2% 65.1%);
  --jsonforms-shadcn-wc-muted-background: hsl(217.2 32.6% 17.5%);
  --jsonforms-shadcn-wc-border: hsl(217.2 32.6% 17.5%);
  --jsonforms-shadcn-wc-ring: hsl(212.7 26.8% 83.9%);
  --jsonforms-shadcn-wc-primary: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-primary-foreground: hsl(222.2 47.4% 11.2%);
  --jsonforms-shadcn-button-background: var(--jsonforms-shadcn-wc-background);
}

.jsonforms-resolving-schema {
  padding: 1rem;
  color: var(--jsonforms-shadcn-muted);
}
</style>
