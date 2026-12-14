// @vitest-environment jsdom
import { expect, it } from 'vite-plus/test';
import { nextTick } from 'vue';
import { useHistoryHash, useHistoryHashQuery } from '../src/app/urlState';

it('opens the example route and writes it without losing query state', async () => {
  window.history.replaceState(
    {},
    '',
    '/demo?campaign=spring&form-only=true#/examples/Readonly%20Fields?drawer=false',
  );
  const example = useHistoryHash('');
  const formOnly = useHistoryHashQuery('form-only', false);
  expect(example.value).toBe('Readonly Fields');
  expect(formOnly.value).toBe(true);

  formOnly.value = false;
  await nextTick();
  expect(window.location.search + window.location.hash).toBe(
    '?campaign=spring#/examples/Readonly%20Fields?drawer=false',
  );

  example.value = 'Array / choices';
  await nextTick();
  expect(window.location.hash).toBe('#/examples/Array%20%2F%20choices?drawer=false');
});

it.each(['#Readonly%20Fields', '#/Readonly%20Fields', '#/examples/first/second'])(
  'does not select an example for %s',
  (hash) => {
    window.history.replaceState({}, '', `/demo${hash}`);
    expect(useHistoryHash('').value).toBe('');
  },
);
