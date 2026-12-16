import type {
  ActionEvent,
  JsonFormsValidityEvent,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Translator } from '@jsonforms/core';
import isEqual from 'lodash/isEqual';
import { computed, shallowRef, watch } from 'vue';
import { isObjectRecord } from '../examples/actions';
import { additionalErrorsExampleName } from '../examples/spec/additional-errors';
import { cloneDemoValue } from './clone';

type HostError = JsonFormsValidityEvent['additionalErrors'][number];
type ServerErrorEntry = { error: HostError; subject: unknown };

const translations = new Map([
  ['That address is already registered.', 'specAdditionalErrors.server.email'],
  ['We could not reach this number.', 'specAdditionalErrors.server.phone'],
]);

function subjectAt(data: unknown, pointer: string): unknown {
  if (pointer === '') return data;
  if (!pointer.startsWith('/') || /~(?:[^01]|$)/.test(pointer)) return undefined;
  let subject = data;
  for (const segment of pointer.slice(1).split('/')) {
    const key = segment.replace(/~1/g, '/').replace(/~0/g, '~');
    if (!isObjectRecord(subject) || !Object.prototype.hasOwnProperty.call(subject, key)) {
      return undefined;
    }
    subject = subject[key];
  }
  return subject;
}

function isHostError(value: unknown): value is HostError {
  if (!isObjectRecord(value)) return false;
  return (
    typeof value.instancePath === 'string' &&
    typeof value.schemaPath === 'string' &&
    typeof value.keyword === 'string' &&
    isObjectRecord(value.params) &&
    (value.message === undefined || typeof value.message === 'string')
  );
}

export function useDemoServerErrors(binding: {
  example: () => string | undefined;
  data: () => unknown;
  translate: () => Translator | undefined;
}) {
  const entries = shallowRef<ServerErrorEntry[]>([]);
  watch(binding.example, () => (entries.value = []), { flush: 'sync' });
  watch(
    binding.data,
    (data) => {
      const matching = entries.value.filter(({ error, subject }) =>
        isEqual(subject, subjectAt(data, error.instancePath)),
      );
      if (matching.length !== entries.value.length) entries.value = matching;
    },
    { deep: true, flush: 'sync' },
  );

  const serverErrors = computed(() =>
    entries.value.map(({ error }) => {
      const key = translations.get(error.message ?? '');
      if (!key) return error;
      return { ...error, message: binding.translate()?.(key, error.message) ?? error.message };
    }),
  );

  function handleServerAction(event: ActionEvent) {
    if (binding.example() !== additionalErrorsExampleName) return false;
    if (event.action === 'clearServer') {
      event.callback = () => {
        entries.value = [];
      };
      return true;
    }
    if (event.action !== 'reportServer') return false;
    event.callback = ({ params }) => {
      const errors: unknown[] = Array.isArray(params.errors) ? params.errors : [];
      const data = binding.data();
      entries.value = errors.filter(isHostError).map((error) => ({
        error: cloneDemoValue(error),
        subject: cloneDemoValue(subjectAt(data, error.instancePath)),
      }));
    };
    return true;
  }

  return { serverErrors, handleServerAction };
}
