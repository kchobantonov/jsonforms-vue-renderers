import { createChoiceCardsRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button, Card, theme } from 'ant-design-vue';
import { computed } from 'vue';

export const choiceCardsRendererEntry = createChoiceCardsRendererEntry(
  () => {
    const { token } = theme.useToken();
    return computed(() => ({
      '--jsonforms-card-accent': token.value.colorPrimary,
      '--jsonforms-card-surface': token.value.colorBgContainer,
      '--jsonforms-card-foreground': token.value.colorText,
      '--jsonforms-card-error': token.value.colorErrorText,
    }));
  },
  {
    surface: Card,
    surfaceProps: { size: 'small' },
    button: Button,
    clearProps: { type: 'text', size: 'small', nativeType: 'button' },
    cancelProps: { nativeType: 'button' },
    confirmProps: { type: 'primary', nativeType: 'button' },
  },
);
