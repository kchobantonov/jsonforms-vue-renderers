import type { ActionEvent } from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { changeLang } from '@chobantonov/jsonforms-vue-demo-common';

const toggleDarkMode = (event: ActionEvent) => {
  const { toggleDemoMode, vuetify } = event.context;
  if (typeof toggleDemoMode === 'function') toggleDemoMode();
  else if (vuetify) vuetify.dark = !vuetify.dark;
};

const callbacks = new Map([
  ['changeLang', changeLang],
  ['toggleDarkMode', toggleDarkMode],
]);

export const onHandleAction = (customEvent: ActionEvent | CustomEvent) => {
  const event: ActionEvent =
    customEvent instanceof CustomEvent ? customEvent.detail[0] : customEvent;
  const callback = callbacks.get(event.action);
  if (callback) event.callback = callback;
};
