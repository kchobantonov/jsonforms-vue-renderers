import type { RowDetailButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { defineComponent, h } from 'vue';
import { VBtn, VIcon } from 'vuetify/components';
import { useIcons } from '../icons';
import DetailActionHint from './DetailActionHint.vue';
import RowDetailButton from './RowDetailButton.vue';

function windowIcon(name: 'window_maximize' | 'window_restore') {
  return defineComponent({
    setup() {
      const icons = useIcons();
      return () => h(VIcon, { icon: icons.current.value[name] });
    },
  });
}

export const detailButtons = {
  component: VBtn,
  trigger: { type: 'button', size: 'small', variant: 'outlined' },
  rowAction: RowDetailButton,
  panelToggle: RowDetailButton,
  cancel: { type: 'button', variant: 'text' },
  apply: { type: 'button', color: 'primary', variant: 'flat' },
  remove: { type: 'button', color: 'error', variant: 'text' },
  hint: DetailActionHint,
  header: {
    props: { type: 'button', icon: true, variant: 'text', size: 'small' },
    maximize: windowIcon('window_maximize'),
    restore: windowIcon('window_restore'),
    close: () => h(VIcon, { icon: '$close' }),
    resize: () => h(VIcon, { icon: 'mdi-resize-bottom-right' }),
  },
} satisfies RowDetailButtons;
