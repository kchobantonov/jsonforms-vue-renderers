import { createChoiceCardsRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn, VCard } from 'vuetify/components';
import { shallowRef } from 'vue';

export const choiceCardsRendererEntry = createChoiceCardsRendererEntry(
  () =>
    shallowRef({
      '--jsonforms-card-accent': 'rgb(var(--v-theme-primary))',
      '--jsonforms-card-error': 'rgb(var(--v-theme-error))',
    }),
  {
    surface: VCard,
    surfaceProps: { variant: 'outlined', class: 'pa-3' },
    button: VBtn,
    clearProps: { type: 'button', variant: 'text', size: 'small', density: 'compact' },
    cancelProps: { type: 'button', variant: 'text' },
    confirmProps: { type: 'button', color: 'primary' },
  },
);
