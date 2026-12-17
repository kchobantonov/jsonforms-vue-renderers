import {
  shadcnGridCollectionComponents,
  useShadcnArrayControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { createAgGridRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { PlusIcon, Trash2Icon } from '@lucide/vue';
import { Alert, AlertDescription } from '@jsonforms-vue-shadcn-ui/alert';
import { computed, defineComponent, h } from 'vue';

const FilterNotice = defineComponent({
  props: { message: String },
  setup(props, { slots }) {
    return () =>
      h(
        Alert,
        { role: 'status' },
        {
          default: () => [h(AlertDescription, null, () => props.message), slots.default?.()],
        },
      );
  },
});

export const entry = createAgGridRendererEntry({
  ...shadcnGridCollectionComponents,
  Alert: FilterNotice,
  AddIcon: PlusIcon,
  RemoveIcon: Trash2Icon,
  addButtonProps: { type: 'button', size: 'icon' },
  removeButtonProps: { type: 'button', size: 'icon', variant: 'destructive' },
  usePresentation(input) {
    const { appliedOptions, shadcnProps, styles } = useShadcnArrayControl(input);
    const colors = computed(() => ({
      '--ag-background-color': 'var(--jsonforms-shadcn-surface)',
      '--ag-foreground-color': 'var(--jsonforms-shadcn-text)',
      '--ag-header-background-color': 'var(--jsonforms-shadcn-muted-background)',
      '--ag-border-color': 'var(--jsonforms-shadcn-border)',
      '--ag-accent-color': 'var(--jsonforms-shadcn-primary)',
    }));
    return {
      appliedOptions,
      styles,
      colors,
      buttonOptions: shadcnProps,
      gridOptions: () => shadcnProps('AgGrid'),
    };
  },
});
