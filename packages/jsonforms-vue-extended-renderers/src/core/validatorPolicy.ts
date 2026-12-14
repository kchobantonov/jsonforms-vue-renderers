import { defaultMiddleware, type Middleware } from '@jsonforms/core';
import { presentationWarning, type UIDiagnostic } from '@chobantonov/jsonforms-vue-renderer-common';
import { allowsScriptEvaluation } from './scriptSecurity';

type Report = (diagnostic: UIDiagnostic) => void;
type ValidatorPolicy = { config: unknown; report: Report };

const warn: Report = ({ code, message }) => console.warn(code, message);
let policy: ValidatorPolicy | undefined;

// JSON Forms invokes its validator synchronously. Scope permission to this
// invocation so a compiled validator can be reused by independent forms.
export function runWithValidatorPolicy<T>(config: unknown, run: () => T, report: Report = warn): T {
  const previous = policy;
  policy = { config, report };
  try {
    return run();
  } finally {
    policy = previous;
  }
}

export function withValidatorPolicy(
  config: () => unknown,
  middleware: Middleware = defaultMiddleware,
  report?: Report,
): Middleware {
  return (state, action, reducer) =>
    runWithValidatorPolicy(config(), () => middleware(state, action, reducer), report);
}

export function allowsValidatorScript() {
  return allowsScriptEvaluation(policy?.config);
}

export function reportProviderIssue(code: string, message: string) {
  (policy?.report ?? warn)(presentationWarning(code, message));
}
