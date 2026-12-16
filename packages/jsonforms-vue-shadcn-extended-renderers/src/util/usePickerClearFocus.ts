import type { Ref } from 'vue';

export function usePickerClearFocus(
  open: Readonly<Ref<boolean>>,
  canClear: Readonly<Ref<boolean>>,
  clear: () => void,
) {
  let clearedInput: HTMLElement | null = null;

  function clearAndFocus(input: HTMLElement | null) {
    if (!canClear.value) return;
    if (open.value) clearedInput = input;
    else input?.focus();
    clear();
  }

  function focusAfterClear(event: Event) {
    const target = clearedInput;
    clearedInput = null;
    if (!target?.isConnected) return;
    event.preventDefault();
    target.focus();
  }

  return { clearAndFocus, focusAfterClear };
}
