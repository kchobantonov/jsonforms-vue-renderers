import { afterEach, describe, expect, it } from 'vitest';
import { usePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import Lara from '@primeuix/themes/lara';
import Material from '@primeuix/themes/material';
import PrimeVue from 'primevue/config';
import { createApp, h, nextTick, type App } from 'vue';

describe('PrimeVue theme presets', () => {
  let app: App<Element> | undefined;
  let container: HTMLElement | undefined;

  afterEach(() => {
    app?.unmount();
    container?.remove();
    usePreset(Aura);
  });

  it('updates the PrimeVue runtime when the preset changes', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);

    app = createApp({
      render: () => h('div'),
    });
    app.use(PrimeVue, {
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.app-dark',
        },
      },
    });
    app.mount(container);
    await nextTick();

    const primevue = app.config.globalProperties.$primevue;
    expect(primevue.config.theme.preset).toEqual(Aura);

    usePreset(Lara);
    await nextTick();
    expect(primevue.config.theme.preset).toEqual(Lara);

    usePreset(Material);
    await nextTick();
    expect(primevue.config.theme.preset).toEqual(Material);
  });
});
