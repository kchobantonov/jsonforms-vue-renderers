import { useHost } from 'vue';
import { dispatchHostEvent } from './parse';

type FormEventName = 'change' | 'validity-change' | 'handle-action' | 'ui-diagnostic';

export function useWebComponentEvents() {
  const host = useHost();
  return (type: FormEventName, payload: unknown) => {
    // Keep Vue's existing one-argument tuple for host listeners.
    dispatchHostEvent(host, type, [payload]);
  };
}
