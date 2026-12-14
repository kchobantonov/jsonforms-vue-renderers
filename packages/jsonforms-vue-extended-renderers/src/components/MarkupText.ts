import { computed, defineComponent, h, type Component, type PropType } from 'vue';
import {
  markdownPresentation,
  textParamNodes,
  type TextParamSubstitution,
  presentationWarning,
  watchUIDiagnostics,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';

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
    const model = computed(() => {
      const settings = props.config?.jsonformsExtended?.markup;
      const local = props.options?.markup;
      const markdown = settings?.markdown;
      const diagnostics: UIDiagnostic[] = [];
      const typography = (props.options?.typography ?? settings?.typography) !== false;
      if (local === 'markdown' && markdown?.enabled !== false) {
        const result = markdownPresentation(props.text, {
          profile: markdown?.profile,
          allowImages: markdown?.allowImages,
          allowHtml: markdown?.allowHtml,
          urlPolicy: props.config?.jsonformsExtended?.security?.urlPolicy,
          interactive: props.interactive,
          substitutions: props.substitutions,
        });
        return { ...result, typography };
      }
      if (local === 'markdown')
        diagnostics.push(
          presentationWarning('markup.disabled', 'Markdown is disabled by the form configuration.'),
        );
      else if (local !== undefined && local !== 'plain')
        diagnostics.push(
          presentationWarning(
            'markup.unsupported',
            'The requested markup language is unsupported.',
          ),
        );
      return { nodes: textParamNodes(props.text, props.substitutions), diagnostics, typography };
    });
    watchUIDiagnostics(() => model.value.diagnostics);
    return () => {
      const { nodes, typography } = model.value;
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
