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
                @change="onChange"
                @validity-change="$emit('validity-change', $event)"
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
  parseMode,
  toBoolean,
  useWebComponentChrome,
  useWebComponentForm,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  type FormContext,
  FormContextKey,
  getLightDarkTheme,
  HandleActionEmitterKey,
  type JsonFormsProps,
  ResolvedJsonForms,
  vuetifyRenderersWithExtensions,
  vuetifyExtendedCells,
  type VuetifyConfig,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { type ValidationMode } from '@jsonforms/core';
import { useMediaQuery } from '@vueuse/core';
import {
  computed,
  defineComponent,
  effectScope,
  getCurrentInstance,
  markRaw,
  type PropType,
  toRef,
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
    dark: { type: String, default: undefined },
    /** Shared dark/light contract across renderer sets: "system" | "dark" | "light". */
    mode: { type: String, default: undefined },
    rtl: { type: String, default: 'false' },
    vuetifyOptions: {
      type: [Object as PropType<VuetifyOptions>, String] as any,
      validator: isValidVuetifyOptions,
    },
    customStyle: {
      type: String,
    },
  },
  setup(props, { emit }) {
    const app = getCurrentInstance()?.appContext.app;
    const vuetifyOptions = computed<VuetifyOptions | undefined>(() => {
      const options = normalizeJson(props.vuetifyOptions);
      return options && typeof options === 'object' && !Array.isArray(options)
        ? options
        : undefined;
    });
    const locale = computed(() => props.locale ?? vuetifyOptions.value?.locale?.locale ?? 'en');
    const dark = computed(() => {
      const mode = parseMode(props.mode ?? vuetifyOptions.value?.['color-schema']);
      return toBoolean(props.dark) ?? (mode === 'system' ? undefined : mode === 'dark');
    });

    const appStore = createAppStore({
      dark: dark.value,
      locale: locale.value,
      rtl: toBoolean(props.rtl) ?? false,
      vuetifyOptions: vuetifyOptions.value ?? {},
    });

    // Configure Vuetify and other plugins here
    app!.use(buildVuetify(appStore));

    const renderers = markRaw(vuetifyRenderersWithExtensions);
    const cells = markRaw([...vuetifyExtendedCells]);

    // The shared composable owns the JsonForms state, context (uidata) and i18n.
    const localeRef = computed(() => appStore.locale);
    const { state, context } = useWebComponentForm({
      props,
      renderers,
      cells,
      locale: localeRef,
      onUIDiagnostic: (diagnostic) => emit('ui-diagnostic', diagnostic),
    });

    const themeInstance = useTheme();
    const isPreferredDark = useMediaQuery('(prefers-color-scheme: dark)');

    const theme = computed(() => {
      const preferDark = dark.value ?? isPreferredDark.value;
      const options = appStore.vuetifyOptions.theme;
      const defaultTheme = typeof options === 'object' ? options.defaultTheme : undefined;
      const themes = themeInstance.themes.value;
      return getLightDarkTheme(
        preferDark,
        defaultTheme === 'system' || !defaultTheme ? (preferDark ? 'dark' : 'light') : defaultTheme,
        (name) => Object.prototype.hasOwnProperty.call(themes, name),
        (name) => themes[name].dark ?? false,
      );
    });

    const stylesheetId = computed(() =>
      typeof appStore.vuetifyOptions.theme === 'object'
        ? (appStore.vuetifyOptions.theme.stylesheetId ?? 'vuetify-theme-stylesheet')
        : 'vuetify-theme-stylesheet',
    );

    const stylesheetNonce = computed(() =>
      typeof appStore.vuetifyOptions.theme === 'object'
        ? appStore.vuetifyOptions.theme.cspNonce
        : undefined,
    );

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

    const onChange = (event: any) => {
      emit('change', event);
    };

    // ===== Vuetify-specific watchers =====
    watch(
      () => props.rtl,
      (v) => (appStore.rtl = toBoolean(v) ?? false),
    );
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
        themeInstance.global.name.value = theme.value;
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
      onChange,
      context,
    };
  },
  provide() {
    return {
      [HandleActionEmitterKey]: this.$root!.$emit,
      [FormContextKey]: toRef(this, 'context'),
    };
  },
});
</script>
