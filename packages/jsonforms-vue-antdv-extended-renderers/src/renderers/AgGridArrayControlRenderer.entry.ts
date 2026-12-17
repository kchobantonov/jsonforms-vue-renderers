import {
  antdvGridCollectionComponents,
  useAntdvArrayControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { createAgGridRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { Alert, theme } from 'ant-design-vue';
import { computed, defineComponent, h } from 'vue';

const FilterNotice = defineComponent({
  props: { message: String },
  setup(props, { slots }) {
    return () =>
      h(Alert, { message: props.message, type: 'info', role: 'status' }, { action: slots.default });
  },
});

export const entry = createAgGridRendererEntry({
  ...antdvGridCollectionComponents,
  Alert: FilterNotice,
  AddIcon: PlusOutlined,
  RemoveIcon: DeleteOutlined,
  addButtonProps: { htmlType: 'button', type: 'primary' },
  removeButtonProps: { htmlType: 'button', danger: true },
  usePresentation(input) {
    const { appliedOptions, antdvProps, styles } = useAntdvArrayControl(input);
    const { token } = theme.useToken();
    const colors = computed(() => ({
      '--ag-background-color': token.value.colorBgContainer,
      '--ag-foreground-color': token.value.colorText,
      '--ag-header-background-color': token.value.colorFillAlter,
      '--ag-border-color': token.value.colorBorderSecondary,
      '--ag-accent-color': token.value.colorPrimary,
    }));
    return {
      appliedOptions,
      styles,
      colors,
      buttonOptions: antdvProps,
      gridOptions: () => antdvProps('AgGrid'),
    };
  },
});
