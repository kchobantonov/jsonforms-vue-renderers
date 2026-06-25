<template>
  <Suspense>
    <div>
      <dynamic-element
        tag="style"
        type="text/css"
        :id="stylesheetId"
        :nonce="stylesheetNonce"
      >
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
                <!-- Place custom content inside <div slot="form-header"></div> within <vuetify-json-forms> to fill this slot -->
              </slot-element>

              <resolved-json-forms
                part="json-forms"
                :state="state as JsonFormsProps"
                :vuetify-config="vuetifyConfig"
                @change="onChange"
              ></resolved-json-forms>

              <slot-element name="form-footer">
                <!-- Place custom content inside <div slot="form-footer"></div> within <vuetify-json-forms> to fill this slot -->
              </slot-element>
            </v-sheet>
          </v-defaults-provider>
        </v-theme-provider>
      </v-locale-provider>
    </div>
  </Suspense>
</template>

<script lang="ts">
import {
  defaultVuetifyOptions,
  isValidVuetifyOptions,
  type VuetifyOptions,
} from '@/plugins/options';
import buildVuetify from '@/plugins/vuetify';
import { useAppStore } from '@/store';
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
  vuetifyExtendedRenderers,
  type VuetifyConfig,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { type ValidationMode } from '@jsonforms/core';
import { extendedVuetifyRenderers } from '@jsonforms/vue-vuetify';
import { useMediaQuery } from '@vueuse/core';
import {
  computed,
  defineComponent,
  getCurrentInstance,
  markRaw,
  type PropType,
  toRef,
  watch,
} from 'vue';
import { useTheme } from 'vuetify';
import {
  VDefaultsProvider,
  VLocaleProvider,
  VSheet,
  VThemeProvider,
} from 'vuetify/components';
import { createTheme } from 'vuetify/lib/composables/theme.mjs';

export default defineComponent({
  name: 'VuetifyJsonForms',
  components: {
    ResolvedJsonForms,
    VThemeProvider,
    VLocaleProvider,
    VDefaultsProvider,
    VSheet,
    DynamicElement,
    SlotElement: SlotElementComponent,
  },
  emits: ['change', 'handle-action'],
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
    additionalErrors: {
      type: [Array, String] as any,
      validator: jsonArrayValidator,
    },
    uidata: {
      type: [Object, String] as any,
      validator: jsonObjectValidator,
    },
    readonly: { type: String, default: 'false' },
    validationMode: {
      type: String as PropType<ValidationMode>,
      default: 'ValidateAndShow',
      validator: (v: string) =>
        v === 'ValidateAndShow' ||
        v === 'ValidateAndHide' ||
        v === 'NoValidation',
    },
    locale: { type: String, default: 'en' },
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
    const vuetifyOptions: VuetifyOptions | null | undefined = normalizeJson(
      props.vuetifyOptions,
    ) as VuetifyOptions | null | undefined;

    // Resolve the initial dark state with precedence:
    //   explicit `dark` (deprecated) > `mode` > vuetifyOptions color-schema.
    const resolveDark = (
      darkAttr: string | undefined,
      modeAttr: string | undefined,
    ): boolean | undefined => {
      let dark = toBoolean(darkAttr);
      if (dark === undefined && modeAttr !== undefined) {
        const mode = parseMode(modeAttr);
        if (mode === 'dark') dark = true;
        else if (mode === 'light') dark = false;
      }
      if (dark === undefined) {
        const colorSchema = vuetifyOptions?.['color-schema'];
        if (colorSchema === 'dark') dark = true;
        else if (colorSchema === 'light') dark = false;
      }
      return dark;
    };

    const dark = resolveDark(props.dark, props.mode);

    const appStore = useAppStore({
      dark,
      vuetifyOptions: vuetifyOptions ?? {},
    });

    // Configure Vuetify and other plugins here
    app!.use(buildVuetify(appStore));

    appStore.rtl = toBoolean(props.rtl) ?? false;
    appStore.locale = props.locale ?? vuetifyOptions?.locale?.locale ?? 'en';

    const renderers = markRaw([
      ...extendedVuetifyRenderers,
      ...vuetifyExtendedRenderers,
    ]);

    // The shared composable owns the JsonForms state, context (uidata) and i18n.
    const localeRef = computed(() => appStore.locale);
    const { state, context } = useWebComponentForm({
      props,
      renderers,
      locale: localeRef,
    });

    const themeInstance = useTheme();
    const isPreferredDark = useMediaQuery('(prefers-color-scheme: dark)');

    const theme = computed(() => {
      // add props as deps as well
      if (typeof props.vuetifyOptions === 'object') {
        const opts = props.vuetifyOptions as VuetifyOptions;
        if (typeof opts.theme === 'object') {
          // add defaultTheme as deps, only touching is needed
          opts.theme.defaultTheme;
        }
      }

      let dark = appStore.dark ?? isPreferredDark.value;
      let defaultTheme = dark ? 'dark' : 'light';
      if (
        typeof appStore.vuetifyOptions.theme === 'object' &&
        appStore.vuetifyOptions.theme.defaultTheme
      ) {
        defaultTheme = appStore.vuetifyOptions.theme.defaultTheme;
      }

      if (defaultTheme === 'system') {
        defaultTheme = isPreferredDark.value ? 'dark' : 'light';
      }
      const exists = (themeName: string) =>
        themeName in themeInstance.themes.value;

      return getLightDarkTheme(dark, defaultTheme, exists);
    });

    const stylesheetId = computed(() =>
      typeof appStore.vuetifyOptions.theme === 'object'
        ? (appStore.vuetifyOptions.theme.stylesheetId ??
          'vuetify-theme-stylesheet')
        : 'vuetify-theme-stylesheet',
    );

    const stylesheetNonce = computed(() =>
      typeof appStore.vuetifyOptions.theme === 'object'
        ? appStore.vuetifyOptions.theme.cspNonce
        : undefined,
    );

    const customStyleToUse = computed(() => props.customStyle);
    const vuetifyThemeCss = computed(() => {
      let css = themeInstance?.styles.value ?? '';
      if (css.startsWith(':root {'))
        css = ':host {' + css.slice(':root {'.length);
      return css;
    });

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
      fontStyleId: 'vuetify-json-forms-fonts',
      customFontStyleId: 'vuetify-json-forms-fonts-custom',
    });

    const onChange = (event: any) => {
      emit('change', event);
    };

    // ===== Vuetify-specific watchers =====
    watch(
      () => props.rtl,
      (v) => (appStore.rtl = toBoolean(v) ?? false),
    );
    watch(
      () => props.locale,
      (v) => {
        appStore.locale = v ?? vuetifyOptions?.locale?.locale ?? 'en';
      },
    );

    const applyModeOrDark = (
      darkAttr: string | undefined,
      modeAttr: string | undefined,
    ) => {
      appStore.dark = resolveDark(darkAttr, modeAttr);
    };

    watch(
      () => props.dark,
      (dark, oldDark) => {
        if (dark !== oldDark) {
          applyModeOrDark(dark, props.mode);
        }
      },
    );
    watch(
      () => props.mode,
      (mode, oldMode) => {
        // only `mode` drives dark when the deprecated `dark` attr is unset
        if (mode !== oldMode && toBoolean(props.dark) === undefined) {
          applyModeOrDark(props.dark, mode);
        }
      },
    );
    watch(
      () => props.vuetifyOptions,
      (vuetifyOptions, oldVuetifyOptions) => {
        if (vuetifyOptions?.locale !== oldVuetifyOptions?.locale) {
          appStore.locale =
            props.locale ?? vuetifyOptions?.locale?.locale ?? 'en';
        }

        if (
          toBoolean(props.dark) === undefined &&
          props.mode === undefined &&
          vuetifyOptions?.['color-schema'] !==
            oldVuetifyOptions?.['color-schema']
        ) {
          const colorSchema = vuetifyOptions?.['color-schema'];

          if (colorSchema === 'dark') {
            appStore.dark = true;
          } else if (colorSchema === 'light') {
            appStore.dark = false;
          }
        }

        appStore.vuetifyOptions = {
          ...defaultVuetifyOptions,
          ...vuetifyOptions,
        };

        if (vuetifyOptions.theme) {
          const newThemeInstance = createTheme(appStore.vuetifyOptions.theme);

          themeInstance.themes.value = newThemeInstance.themes.value;
          themeInstance.global.name.value = theme.value;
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
