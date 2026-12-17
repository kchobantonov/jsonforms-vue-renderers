// @vitest-environment jsdom
import type { JsonFormsProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import { expect, it, vi } from 'vitest';
import { createApp, nextTick, ref } from 'vue';
import { watchDemoElementData } from '../src/app/formElementInputs';
import { createDemoFormHost } from '../src/app/demoFormHost';

it('forwards nested host edits and skips equal data echoed by the form', async () => {
  const data = ref({ applicant: { name: 'Ada' } });
  const update = vi.fn();
  const stop = watchDemoElementData(() => data.value, update);
  try {
    data.value.applicant.name = 'Grace';
    await nextTick();
    expect(update).toHaveBeenCalledExactlyOnceWith({ applicant: { name: 'Grace' } });

    data.value = { applicant: { name: 'Grace' } };
    await nextTick();
    expect(update).toHaveBeenCalledTimes(1);
  } finally {
    stop();
  }
});

it('writes nested data changes to the active demo element and sends the latest values after remount', async () => {
  const writes = vi.fn();
  const tag = 'demo-form-input-test';
  customElements.define(
    tag,
    class extends HTMLElement {
      set data(value: unknown) {
        writes(JSON.stringify(value));
      }
    },
  );
  const form = ref<JsonFormsProps>({ data: { applicant: { name: 'Ada' } }, renderers: [] });
  const enabled = ref(true);
  const dark = ref(false);
  const host = createDemoFormHost({
    form,
    directForm: { render: () => null },
    webComponent: { tag, enabled, header: { render: () => null }, customStyle: '' },
    mode: ref('system'),
    dark,
    rtl: ref(false),
    onChange: vi.fn(),
    onValidityChange: vi.fn(),
    onElementAction: vi.fn(),
  });
  const root = document.createElement('div');
  const app = createApp(host);
  app.mount(root);
  try {
    expect(writes).toHaveBeenCalledExactlyOnceWith('{"applicant":{"name":"Ada"}}');
    form.value.data.applicant.name = 'Grace';
    await nextTick();
    expect(writes).toHaveBeenLastCalledWith('{"applicant":{"name":"Grace"}}');
    form.value.data = { applicant: { name: 'Grace' } };
    dark.value = true;
    await nextTick();
    expect(writes).toHaveBeenCalledTimes(2);

    enabled.value = false;
    await nextTick();
    form.value.data = 'null';
    form.value.schema = { type: 'string' };
    await nextTick();
    expect(writes).toHaveBeenCalledTimes(2);
    enabled.value = true;
    await nextTick();
    expect(writes).toHaveBeenCalledTimes(3);
    expect(writes).toHaveBeenLastCalledWith(JSON.stringify(JSON.stringify('null')));
    expect(root.querySelector(tag)).toHaveProperty('schema', { type: 'string' });
    form.value.schema = undefined;
    form.value.data = null;
    await nextTick();
    expect(writes).toHaveBeenLastCalledWith('null');
    expect(root.querySelector(tag)).toHaveProperty('schema', undefined);
  } finally {
    app.unmount();
  }
});
