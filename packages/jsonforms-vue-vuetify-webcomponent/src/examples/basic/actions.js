import { changeLang, onChange, toggleDarkMode } from '../actions.js';

const showRequiredAsterisk = (event) => {
  event.context.config.hideRequiredAsterisk = false;
};

const hideRequiredAsterisk = (event) => {
  event.context.config.hideRequiredAsterisk = true;
};

// note that at the moment showData is not use by the template - instead the template shows how to use the script instead
const showData = (event) => {
  const root = event.$el.getRootNode();
  const el = root.querySelector('#data');
  if (el) el.style.display = 'block';
};

const hideData = (event) => {
  const root = event.$el.getRootNode();
  const el = root.querySelector('#data');
  if (el) el.style.display = 'none';
};

const saveData = async (event) => {
  // use sleep function to simulate the REST call
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  const data = event.context.data;
  if (event.context.errors?.length || event.context.additionalErrors?.length) {
    const uidata = event.context.uidata;
    uidata.errorDialog.title = event.context.translate('Error', 'Error');
    uidata.errorDialog.text = event.context.translate(
      'You have errors. Fix those before saving data.',
      'You have errors. Fix those before saving data.',
    );
    uidata.errorDialog.show = true;
  } else {
    try {
      event.context.readonly = true;
      await sleep(4000);

      alert('Data Saved:' + JSON.stringify(data));
      event.context.data = {};
    } finally {
      event.context.readonly = false;
    }
  }
};

const callbacks = {
  showRequiredAsterisk,
  hideRequiredAsterisk,
  showData,
  hideData,
  saveData,
  changeLang,
  toggleDarkMode,
};

const onHandleAction = ({ detail: [event] }) => {
  if (Object.hasOwn(callbacks, event.action)) event.callback = callbacks[event.action];
};

export default { onChange, onHandleAction };
