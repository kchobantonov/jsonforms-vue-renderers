import { onScopeDispose, shallowRef, watch } from 'vue';

export function useDemoSubmitFeedback(exampleName: () => string | undefined) {
  const submitFeedback = shallowRef<{ message: string; complete: boolean }>();
  const closeSubmitFeedback = () => {
    submitFeedback.value = undefined;
  };
  watch(exampleName, closeSubmitFeedback);
  onScopeDispose(closeSubmitFeedback);

  function showSubmitFeedback(message: string) {
    const pending = { message, complete: false };
    submitFeedback.value = pending;
    return (message: string) => {
      if (submitFeedback.value !== pending) return false;
      submitFeedback.value = { message, complete: true };
      return true;
    };
  }

  return { submitFeedback, showSubmitFeedback, closeSubmitFeedback };
}
