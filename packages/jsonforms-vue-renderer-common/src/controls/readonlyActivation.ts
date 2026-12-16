const activationKeys = new Set([' ', 'Enter']);

function preventActivation(event: Event) {
  event.preventDefault();
  event.stopPropagation();
}

export function readonlyActivationListeners(
  readonly: boolean,
  additionalKeys: readonly string[] = [],
) {
  if (!readonly) return;
  return {
    onClickCapture: preventActivation,
    onKeydownCapture(event: KeyboardEvent) {
      if (activationKeys.has(event.key) || additionalKeys.includes(event.key))
        preventActivation(event);
    },
  };
}
