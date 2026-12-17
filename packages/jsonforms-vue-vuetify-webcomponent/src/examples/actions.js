// This module can also be copied as a standalone Job Application action script.
export const changeLang = (event) => {
  if (event.context.appStore) {
    // demo app
    event.context.appStore.jsonforms.locale = event.params.lang;
  } else if (event.$el.getRootNode() instanceof ShadowRoot) {
    // web component
    const form = event.$el.getRootNode().host;
    if (form) {
      form.setAttribute('locale', event.params.lang);
    }
  }
};

export const toggleDarkMode = (event) => {
  const { toggleDemoMode, vuetify } = event.context;
  if (typeof toggleDemoMode === 'function') toggleDemoMode();
  else if (vuetify) vuetify.dark = !vuetify.dark;
};

export const onChange = (customEvent) => {
  const [event] = customEvent.detail;
  console.log('Form state data:', event.data !== undefined ? JSON.stringify(event.data) : '');
  console.log('Form state errors:', event.errors !== undefined ? JSON.stringify(event.errors) : '');
};

export const onHandleAction = (customEvent) => {
  const event = customEvent instanceof CustomEvent ? customEvent.detail[0] : customEvent;

  if (event.action === 'changeLang') {
    event.callback = changeLang;
  } else if (event.action === 'toggleDarkMode') {
    event.callback = toggleDarkMode;
  }
};

export default { onChange, onHandleAction };
