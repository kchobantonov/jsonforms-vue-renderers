// @vitest-environment jsdom
import type { ActionEvent } from '@chobantonov/jsonforms-vue-extended-renderers';
import { expect, it } from 'vitest';
import { effectScope, ref } from 'vue';
import { useDemoServerErrors } from '../src/app/useDemoServerErrors';

it('withdraws server errors only when their decoded JSON Pointer values change', async () => {
  const scope = effectScope();
  try {
    const example = ref('spec-additional-errors');
    const data = ref({ 'a.b': { 'a/b~': 'old' }, contact: { phone: '555' } });
    const { handleServerAction, serverErrors } = scope.run(() =>
      useDemoServerErrors({
        example: () => example.value,
        data: () => data.value,
        translate: () => undefined,
      }),
    )!;
    const paths = ['/a.b/a~1b~0', '/contact/phone'];
    const event: ActionEvent = {
      action: 'reportServer',
      context: {},
      $el: document.body,
      params: {
        errors: paths.map((instancePath) => ({
          instancePath,
          schemaPath: '',
          keyword: 'server',
          params: {},
        })),
      },
    };
    expect(handleServerAction(event)).toBe(true);
    await event.callback?.(event);
    const visiblePaths = () => serverErrors.value.map(({ instancePath }) => instancePath);
    expect(visiblePaths()).toEqual(paths);
    data.value = { 'a.b': { 'a/b~': 'old' }, contact: { phone: '555' } };
    expect(visiblePaths()).toEqual(paths);
    data.value['a.b']['a/b~'] = 'revised';
    expect(visiblePaths()).toEqual(['/contact/phone']);
    data.value['a.b']['a/b~'] = 'old';
    expect(visiblePaths()).toEqual(['/contact/phone']);
    example.value = 'another-example';
    expect(visiblePaths()).toEqual([]);
    expect(handleServerAction(event)).toBe(false);
  } finally {
    scope.stop();
  }
});
