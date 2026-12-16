import { inject, watch, type InjectionKey, type WatchSource } from 'vue';

export type UIDiagnostic = {
  code: string;
  message: string;
  severity: 'warning';
  details?: Record<string, unknown>;
};
export const UIDiagnosticKey: InjectionKey<(diagnostic: UIDiagnostic) => void> =
  Symbol('jsonforms-ui-diagnostic');

export function watchUIDiagnostics(
  source: WatchSource<UIDiagnostic[]>,
  keyFor: (diagnostic: UIDiagnostic) => string = (diagnostic) => diagnostic.code,
) {
  const report = inject(UIDiagnosticKey, undefined);
  let active = new Set<string>();
  watch(
    source,
    (diagnostics) => {
      const next = new Set<string>();
      for (const diagnostic of diagnostics) {
        const key = keyFor(diagnostic);
        if (!active.has(key) && !next.has(key)) {
          if (report) report(diagnostic);
          else console.warn(diagnostic.code, diagnostic.message);
        }
        next.add(key);
      }
      active = next;
    },
    { immediate: true },
  );
}

export function presentationWarning(code: string, message: string): UIDiagnostic {
  return { code, message, severity: 'warning' };
}
