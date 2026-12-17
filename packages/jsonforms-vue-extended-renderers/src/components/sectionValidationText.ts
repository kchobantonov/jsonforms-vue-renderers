import type { Translator } from '@jsonforms/core';

export function sectionValidationText(translate: Translator, count?: number) {
  if (count === undefined)
    return translate('validation.containerHasErrors', 'This section contains errors');
  if (count === 1)
    return translate('validation.containerError', '1 error in this section', { count });
  return translate('validation.containerErrors', `${count} errors in this section`, { count });
}
