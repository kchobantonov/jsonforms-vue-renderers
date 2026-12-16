import type { ActionEvent } from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { changeLang } from '@chobantonov/jsonforms-vue-demo-common';

const toggleDarkMode = (event: ActionEvent) => {
  const { toggleDemoMode, vuetify } = event.context;
  if (typeof toggleDemoMode === 'function') toggleDemoMode();
  else if (vuetify) vuetify.dark = !vuetify.dark;
};

export const onHandleAction = (customEvent: ActionEvent | CustomEvent) => {
  // if the event is sent via webcomponent then it will be of type CustomEvent otherwise it will be ActionEvent
  const event = customEvent instanceof CustomEvent ? customEvent.detail[0] : customEvent;

  if (event.action === 'changeLang') {
    event.callback = changeLang;
  } else if (event.action === 'toggleDarkMode') {
    event.callback = toggleDarkMode;
  }
};
