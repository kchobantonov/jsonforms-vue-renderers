import type { ArrayChoiceButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { XIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

export const arrayChoiceButtons = {
  component: Button,
  add: { type: 'button', variant: 'outline', size: 'sm' },
  compact: { type: 'button', variant: 'ghost', size: 'icon-xs' },
  feedback: { type: 'button', variant: 'destructive', size: 'sm' },
  closeIcon: XIcon,
} satisfies ArrayChoiceButtons;
