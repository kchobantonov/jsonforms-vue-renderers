import { shallowRef, watch, type Ref } from 'vue';

export function usePickerConfirmationDraft<T>(staged: Readonly<Ref<boolean>>, committed: () => T) {
  const model = shallowRef<Ref<T>>();
  function reset() {
    if (model.value) model.value.value = committed();
  }
  watch(staged, reset, { flush: 'sync' });
  return { model, reset };
}
