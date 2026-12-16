import { computed, defineComponent, h, type Component, type PropType } from 'vue';
import {
  markdownPresentation,
  textParamNodes,
  type TextParamSubstitution,
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';

function plainMarkupDiagnostics(request: unknown) {
  if (request === undefined || request === 'plain') return [];
  if (request === 'markdown') {
    return [
      presentationWarning('markup.disabled', 'Markdown is disabled by the form configuration.'),
    ];
  }
  return [
    presentationWarning('markup.unsupported', 'The requested markup language is unsupported.'),
  ];
}

export default defineComponent({
  props: {
    text: { type: String, default: '' },
    options: Object as PropType<Record<string, unknown>>,
    config: Object as PropType<Record<string, any>>,
    typography: [Object, Function] as PropType<Component>,
    typographyClass: String,
    interactive: { type: Boolean, default: true },
    substitutions: Array as PropType<readonly TextParamSubstitution[]>,
  },
  setup(props) {
    const config = computed(() => props.config?.jsonformsExtended);
    const typographyEnabled = computed(
      () => (props.options?.typography ?? config.value?.markup?.typography) !== false,
    );
    const model = computed(() => {
      const request = props.options?.markup;
      const { markup, security } = config.value ?? {};
      const { enabled, profile, allowImages, allowHtml } = markup?.markdown ?? {};
      if (request === 'markdown' && enabled !== false) {
        return markdownPresentation(props.text, {
          profile,
          allowImages,
          allowHtml,
          urlPolicy: security?.urlPolicy,
          interactive: props.interactive,
          substitutions: props.substitutions,
        });
      }
      return {
        nodes: textParamNodes(props.text, props.substitutions),
        diagnostics: plainMarkupDiagnostics(request),
      };
    });
    watchUIDiagnostics(() => model.value.diagnostics);
    return () => {
      const { nodes } = model.value;
      const typography = typographyEnabled.value;
      const element = typography && props.typography ? props.typography : 'div';
      const classes = typography
        ? ['jsonforms-markup-typography', props.typographyClass]
        : undefined;
      return typeof element === 'string'
        ? h(element, { class: classes }, nodes)
        : h(element, { class: classes }, { default: () => nodes });
    };
  },
});
