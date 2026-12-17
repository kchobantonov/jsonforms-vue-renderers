import { computed, type Ref } from 'vue';

export function useSignatureFeedbackId(
  wrapper: Readonly<
    Ref<{ id: string; description?: string; errors?: string; persistentHint?: boolean }>
  >,
) {
  return computed(() => {
    const { id, description, errors, persistentHint } = wrapper.value;
    return errors || (persistentHint && description) ? `${id}-signature-feedback` : undefined;
  });
}
