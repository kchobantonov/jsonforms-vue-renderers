import { watchPostEffect, type Ref } from 'vue';

type SelectFieldState = { required?: boolean; label?: unknown };

function applySelectFieldState(input: Element, state?: SelectFieldState) {
  if (state?.required !== undefined) input.setAttribute('aria-required', String(state.required));
  if (typeof state?.label === 'string') input.setAttribute('aria-label', state.label);
}

export function useSelectFeedback(
  select: Readonly<Ref<{ $el?: unknown } | null>>,
  invalid: () => boolean,
  describedBy: () => string | undefined,
  field?: () => SelectFieldState,
) {
  watchPostEffect((onCleanup) => {
    const root = select.value?.$el;
    if (!(root instanceof HTMLElement)) return;
    const input = root.querySelector('input[role="combobox"]');
    if (!input) return;
    // Ant Select puts ARIA attributes on the wrapper, outside the focused input.
    input.setAttribute('aria-invalid', String(invalid()));
    applySelectFieldState(input, field?.());
    const id = describedBy();
    if (!id) return;

    const updateDescription = (add: boolean) => {
      const ids = (input.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .filter((current) => current && current !== id);
      if (add) ids.push(id);
      if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
      else input.removeAttribute('aria-describedby');
    };

    updateDescription(true);
    onCleanup(() => updateDescription(false));
  });
}
