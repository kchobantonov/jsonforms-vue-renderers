<template>
  <Suspense>
    <div>
      <dynamic-element tag="style" type="text/css" :id="stylesheetId" :nonce="stylesheetNonce">
        {{ vuetifyThemeCss }}
      </dynamic-element>

      <slot-element name="styles"></slot-element>

      <dynamic-element tag="style" type="text/css" :nonce="stylesheetNonce">
        {{ customStyleToUse }}
      </dynamic-element>

      <v-locale-provider :rtl="appStore.rtl" :locale="appStore.locale">
        <v-theme-provider :theme="theme">
          <v-defaults-provider :defaults="appStore.vuetifyOptions.defaults">
            <v-sheet>
              <slot-element name="form-header">
                <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-vuetify> to fill this slot -->
              </slot-element>

              <resolved-json-forms
                part="json-forms"
                :state="state as JsonFormsProps"
                :vuetify-config="vuetifyConfig"
                @change="emitFormEvent('change', $event)"
                @validity-change="emitFormEvent('validity-change', $event)"
              ></resolved-json-forms>

              <slot-element name="form-footer">
                <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-vuetify> to fill this slot -->
              </slot-element>
            </v-sheet>
          </v-defaults-provider>
        </v-theme-provider>
      </v-locale-provider>
    </div>
  </Suspense>
</template>

<script lang="ts">
import { bundledFonts } from '../styles';
import {
  defaultVuetifyOptions,
  isValidVuetifyOptions,
  resolveVuetifyTheme,
  type VuetifyOptions,
} from '../plugins/options';
import buildVuetify from '../plugins/vuetify';
import { createAppStore } from '../store';
import {
  DynamicElement,
  SlotElementComponent,
  jsonArrayValidator,
  jsonObjectValidator,
  normalizeJson,
  useWebComponentChrome,
  useWebComponentEvents,
  useWebComponentForm,
  useWebComponentPresentation,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  getLightDarkTheme,
  type JsonFormsProps,
  ResolvedJsonForms,
  vuetifyRenderersWithExtensions,
  vuetifyExtendedCells,
  type VuetifyConfig,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { type ValidationMode } from '@jsonforms/core';
import {
  computed,
  defineComponent,
  effectScope,
  getCurrentInstance,
  markRaw,
  type PropType,
  watch,
} from 'vue';
import { useTheme } from 'vuetify';
import { VDefaultsProvider, VLocaleProvider, VSheet, VThemeProvider } from 'vuetify/components';
import { createTheme } from 'vuetify/lib/composables/theme.mjs';

export default defineComponent({
  name: 'JsonFormsVuetify',
  components: {
    ResolvedJsonForms,
    VThemeProvider,
    VLocaleProvider,
    VDefaultsProvider,
    VSheet,
    DynamicElement,
    SlotElement: SlotElementComponent,
  },
  emits: ['change', 'handle-action', 'ui-diagnostic', 'validity-change'],
  props: {
    data: { type: [Object, String, Number, Array, null] as any }, // remove Boolean since it is a specially treated by the webcomponent
    schema: {
      type: [Object, String] as any,
      validator: jsonObjectValidator,
    },
    uischema: {
      type: [Object, String] as any,
      validator: jsonObjectValidator,
    },
    schemaUrl: { type: String },
    ajv: { type: Object as PropType<JsonFormsProps['ajv']> },
    config: {
      type: [Object, String] as any,
      validator: jsonObjectValidator,
    },
    uischemas: {
      type: [Array, String] as any,
      validator: jsonArrayValidator,
    },
    translations: {
      type: [Object, String] as any,
      validator: jsonObjectValidator,
    },
    interpolationContext: {
      type: [Object, String] as any,
      validator: jsonObjectValidator,
    },
    additionalErrors: {
      type: [Array, String] as any,
      validator: jsonArrayValidator,
    },
    uidata: {
      type: [Object, String] as any,
      validator: jsonObjectValidator,
    },
    readonly: { type: [Boolean, String], default: 'false' },
    validationMode: {
      type: String as PropType<ValidationMode>,
      default: 'ValidateAndShow',
      validator: (v: string) =>
        v === 'ValidateAndShow' || v === 'ValidateAndHide' || v === 'NoValidation',
    },
    locale: { type: String },
    // `dark` is kept as a deprecated alias for the shared `mode` contract.
    dark: { type: [String, Boolean], default: undefined },
    /** Shared dark/light contract across renderer sets: "system" | "dark" | "light". */
    mode: { type: [String, Boolean], default: undefined },
    rtl: { type: [String, Boolean], default: 'false' },
    vuetifyOptions: {
      type: [Object as PropType<VuetifyOptions>, String] as any,
      validator: isValidVuetifyOptions,
    },
    customStyle: {
      type: String,
    },
  },
  setup(props) {
    const emitFormEvent = useWebComponentEvents();
    const app = getCurrentInstance()?.appContext.app;
    const vuetifyOptions = computed<VuetifyOptions | undefined>(() => {
      const options = normalizeJson(props.vuetifyOptions);
      return options && typeof options === 'object' && !Array.isArray(options)
        ? options
        : undefined;
    });
    const locale = computed(() => props.locale ?? vuetifyOptions.value?.locale?.locale ?? 'en');
    const {
      darkOverride: dark,
      effectiveDark,
      rtlEnabled,
    } = useWebComponentPresentation(props, () => vuetifyOptions.value?.['color-schema']);

    const appStore = createAppStore({
      dark: dark.value,
      locale: locale.value,
      rtl: rtlEnabled.value,
      vuetifyOptions: vuetifyOptions.value ?? {},
    });

    // Configure Vuetify and other plugins here
    app!.use(buildVuetify(appStore));

    const renderers = markRaw(vuetifyRenderersWithExtensions);
    const cells = markRaw([...vuetifyExtendedCells]);

    // The shared composable owns the JsonForms state, context (uidata) and i18n.
    const localeRef = computed(() => appStore.locale);
    const { state } = useWebComponentForm({
      props,
      renderers,
      cells,
      locale: localeRef,
      emit: emitFormEvent,
    });

    const themeInstance = useTheme();
    const themeOptions = computed(() => {
      const options = appStore.vuetifyOptions.theme;
      return typeof options === 'object' ? options : undefined;
    });

    const preferredTheme = computed(() => themeOptions.value?.defaultTheme ?? 'system');
    const theme = computed(() => {
      const preferDark = effectiveDark.value;
      if (preferredTheme.value === 'system') return preferDark ? 'dark' : 'light';
      const themes = themeInstance.computedThemes.value;
      return getLightDarkTheme(
        preferDark,
        preferredTheme.value,
        (name) => Object.prototype.hasOwnProperty.call(themes, name),
        (name) => themes[name].dark,
      );
    });

    watch(theme, (name) => void themeInstance.change(name, false), { immediate: true });

    const stylesheetId = computed(
      () => themeOptions.value?.stylesheetId ?? 'vuetify-theme-stylesheet',
    );

    const stylesheetNonce = computed(() => themeOptions.value?.cspNonce);

    const customStyleToUse = computed(() => props.customStyle);
    const vuetifyThemeCss = computed(() =>
      (themeInstance.styles.value ?? '').replace(/^([\t ]*):root(?=\s*\{)/gm, '$1:host'),
    );

    const vuetifyConfig = computed<VuetifyConfig>(() => ({
      components: appStore.vuetifyOptions.components ?? {},
      directives: appStore.vuetifyOptions.directives ?? {},
      defaults: appStore.vuetifyOptions.defaults ?? {},
      theme: theme.value,
      rtl: appStore.rtl,
    }));

    // Font extraction + slot security in the shadow DOM (shared).
    useWebComponentChrome({
      customStyle: () => props.customStyle,
      fontNamespace: 'jsonforms-vue-vuetify',
      bundledFonts,
    });

    // ===== Vuetify-specific watchers =====
    watch(rtlEnabled, (rtl) => (appStore.rtl = rtl));
    watch(locale, (value) => (appStore.locale = value));
    watch(
      vuetifyOptions,
      (options) => {
        appStore.vuetifyOptions = {
          ...defaultVuetifyOptions,
          ...options,
        };
        const nextTheme = resolveVuetifyTheme(appStore.vuetifyOptions.theme, dark.value);
        // Vuetify subscribes to the browser color scheme when constructing a theme.
        // Keep that subscription scoped to extracting the replacement palette.
        const scope = effectScope(true);
        try {
          scope.run(() => {
            themeInstance.themes.value = createTheme(nextTheme).themes.value;
          });
        } finally {
          scope.stop();
        }
      },
      { deep: true },
    );

    return {
      appStore,
      state,
      theme,
      stylesheetId,
      stylesheetNonce,
      vuetifyConfig,
      customStyleToUse,
      vuetifyThemeCss,
      emitFormEvent,
    };
  },
});
</script>
