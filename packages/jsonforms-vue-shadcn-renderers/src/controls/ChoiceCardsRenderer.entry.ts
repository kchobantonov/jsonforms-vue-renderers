import { createChoiceCardsRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Field } from '@jsonforms-vue-shadcn-ui/field';
import { shallowRef } from 'vue';

export const choiceCardsRendererEntry = createChoiceCardsRendererEntry(
  () =>
    shallowRef({
      '--jsonforms-card-accent': 'var(--jsonforms-shadcn-primary)',
      '--jsonforms-card-error': 'var(--jsonforms-shadcn-danger)',
      '--jsonforms-card-surface': 'var(--jsonforms-shadcn-surface)',
    }),
  {
    surface: Field,
    surfaceProps: { class: 'jsonforms-shadcn-choice-card' },
    button: Button,
    clearProps: { type: 'button', size: 'icon-xs', variant: 'ghost' },
    cancelProps: { type: 'button', variant: 'outline' },
    confirmProps: { type: 'button' },
  },
);
