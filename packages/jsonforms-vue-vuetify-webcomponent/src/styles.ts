import sharedExtendedRendererStyles from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import { webComponentPresentationStyles } from '@chobantonov/jsonforms-vue-extended-renderers';
import jsonFormsVuetifyStyles from '@chobantonov/jsonforms-vue-vuetify-extended-renderers/lib/jsonforms-vue-vuetify-extended.css?inline';
import jsonFormsVueVuetifyStyles from '@jsonforms/vue-vuetify/lib/jsonforms-vue-vuetify.css?inline';
import vuetifyStyles from 'vuetify/dist/vuetify.min.css?inline';
import vuetifyLabsStyles from 'vuetify/dist/vuetify-labs.min.css?inline';
import customVuetifyStyles from './styles/vuetify.scss?inline';

import materialDesignIconsStyles from '@mdi/font/css/materialdesignicons.css?url';
import fontAwesomeStyles from '@fortawesome/fontawesome-free/css/all.css?url';
import monacoEditorStylesUrl from 'monaco-editor/min/vs/editor/editor.main.css?url';

const vuetifyResetStyles = `
:host {
  box-sizing: border-box;
  overflow-y: scroll;
  /* All browsers without overlaying scrollbars */
  -webkit-text-size-adjust: 100%;
  /* Prevent adjustments of font size after orientation changes in iOS */
  word-break: normal;
  tab-size: 4;
}

:host {
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  -webkit-tap-highlight-color: rgba(0, 0, 0, 0);
  font-family: Roboto, sans-serif;
  font-size: 1rem;
  line-height: 1.5;
  overflow-x: hidden;
}

:host(.overflow-y-hidden) {
  overflow-y: hidden !important;
}

:host(.v-overlay-scroll-blocked) {
  position: fixed;
  top: var(--v-body-scroll-y);
  left: var(--v-body-scroll-x);
  width: 100%;
  height: 100%;
}

@layer vuetify-core {
  :host {
    --v-theme-background: 255,255,255;
    --v-theme-on-background: 0,0,0;
    --v-theme-surface: 255,255,255;
    --v-theme-on-surface: 0,0,0;
    --v-theme-overlay-multiplier: 1;
  }
}

:host {
  --v-scrollbar-offset: 0px;

  font-family: var(--v-body-font-family, 'Roboto', sans-serif);
  font-size: var(--v-font-size-root, '1rem');
}`;

const iconStyles = `
  @import url(${materialDesignIconsStyles});
  @import url(${fontAwesomeStyles});
  @import url('${monacoEditorStylesUrl}');
  `;

export const styles = [
  vuetifyResetStyles,
  vuetifyStyles,
  vuetifyLabsStyles,
  sharedExtendedRendererStyles,
  webComponentPresentationStyles,
  jsonFormsVuetifyStyles,
  jsonFormsVueVuetifyStyles,
  customVuetifyStyles,
  iconStyles,
];

export const bundledFonts = [iconStyles, sharedExtendedRendererStyles, jsonFormsVuetifyStyles].join(
  '\n',
);
