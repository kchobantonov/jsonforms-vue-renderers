export {
  JSON_FORMS_PRIMEVUE_TAG,
  JsonFormsPrimeVueElement,
  registerJsonFormsPrimeVue,
} from './register';
// Parsing/host helpers now live in the shared package so every renderer set
// uses the same contract. Re-exported here to keep the public API stable.
export {
  createTranslator,
  dispatchHostEvent,
  parseBoolean,
  parseData,
  parseJson,
  parseMode,
  type JsonInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
