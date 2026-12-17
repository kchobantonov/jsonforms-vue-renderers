<template>
  <StyleProvider :container="shadowRoot">
    <ConfigProvider
      :theme="themeConfig"
      :direction="rtlEnabled ? 'rtl' : 'ltr'"
      :get-popup-container="getPopupContainer"
    >
      <div
        ref="root"
        class="jsonforms-antdv-webcomponent"
        :class="{ dark: effectiveDark }"
        :dir="rtlEnabled ? 'rtl' : 'ltr'"
      >
        <SlotElement name="styles"></SlotElement>

        <DynamicElement tag="style" type="text/css">
          {{ props.customStyle }}
        </DynamicElement>

        <SlotElement name="form-header">
          <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-antdv> to fill this slot -->
        </SlotElement>

        <ResolvedJsonForms
          part="json-forms"
          :state="state"
          @change="emit('change', $event)"
          @validity-change="emit('validity-change', $event)"
          @handle-action="emit('handle-action', $event)"
        />

        <SlotElement name="form-footer">
          <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-antdv> to fill this slot -->
        </SlotElement>
      </div>
    </ConfigProvider>
  </StyleProvider>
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
  antdvExtendedRenderers,
  antdvExtendedCells,
  ResolvedJsonForms,
} from '@chobantonov/jsonforms-vue-antdv-extended-renderers';
import { antdvCells, antdvRenderers } from '@chobantonov/jsonforms-vue-antdv-renderers';
import type { ValidationMode } from '@jsonforms/core';
import { ConfigProvider, StyleProvider, theme as antdTheme } from 'ant-design-vue';
import { computed, markRaw, ref, useShadowRoot } from 'vue';

type HostProps = Omit<WebComponentHostProps, 'validationMode'> & {
  validationMode?: ValidationMode;
};
const props = withDefaults(defineProps<HostProps>(), webComponentHostDefaults);

defineEmits(['change', 'handle-action', 'ui-diagnostic', 'validity-change']);
const emit = useWebComponentEvents();

const root = ref<HTMLElement>();
const shadowRoot = useShadowRoot() ?? undefined;

const renderers = markRaw([...antdvRenderers, ...antdvExtendedRenderers]);
const cells = markRaw([...antdvExtendedCells, ...antdvCells]);
const { state } = useWebComponentForm({ props, renderers, cells, emit });
const { rtlEnabled, effectiveDark } = useWebComponentPresentation(props);

const themeConfig = computed(() => ({
  algorithm: effectiveDark.value ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
}));
const getPopupContainer = (triggerNode?: HTMLElement) =>
  root.value ?? triggerNode?.parentElement ?? document.body;

useWebComponentChrome({
  customStyle: () => props.customStyle,
  fontNamespace: 'jsonforms-vue-antdv',
  bundledFonts,
});
</script>

<style>
:host {
  display: block;
}

.jsonforms-antdv-webcomponent {
  box-sizing: border-box;
  min-width: 0;
  color-scheme: light;
  color: rgba(0, 0, 0, 0.88);
  background: #ffffff;
}

.jsonforms-antdv-webcomponent.dark {
  color-scheme: dark;
  color: rgba(255, 255, 255, 0.88);
  background: #141414;
}

.jsonforms-resolving-schema {
  padding: 1rem;
  color: rgba(0, 0, 0, 0.45);
}

.jsonforms-antdv-webcomponent.dark .jsonforms-resolving-schema {
  color: rgba(255, 255, 255, 0.45);
}
</style>
