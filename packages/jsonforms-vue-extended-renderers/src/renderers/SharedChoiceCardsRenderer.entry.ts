import type { ControlElement, JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { defineComponent, h, type CSSProperties, type Ref } from 'vue';
import { choiceCardsTester } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ChoiceCardsAppearance } from '../components/choiceCardsAppearance';
import SharedChoiceCardsRenderer from './SharedChoiceCardsRenderer.vue';

export const choiceCardsRendererEntry: JsonFormsRendererRegistryEntry = {
  tester: choiceCardsTester,
  renderer: SharedChoiceCardsRenderer,
};

export function createChoiceCardsRendererEntry(
  useTheme: () => Readonly<Ref<CSSProperties>>,
  appearance?: ChoiceCardsAppearance,
): JsonFormsRendererRegistryEntry {
  return {
    tester: choiceCardsTester,
    renderer: defineComponent({
      props: rendererProps<ControlElement>(),
      setup(props) {
        const theme = useTheme();
        return () => h(SharedChoiceCardsRenderer, { ...props, theme: theme.value, appearance });
      },
    }),
  };
}
