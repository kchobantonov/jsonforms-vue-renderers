// @vitest-environment jsdom
import { expect, it, vi } from 'vite-plus/test';
import { effectScope, nextTick, ref } from 'vue';
import { useDemoEditorTabs } from '../src/app/demoOptions';
import {
  useDemoActiveTab,
  useDemoDrawer,
  useHistoryHash,
  useHistoryHashQuery,
} from '../src/app/urlState';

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

it('restores browser route and preferences without writing into the history entry', () => {
  window.history.replaceState({}, '', '/demo#/examples/First?read-only=true');
  const scope = effectScope();
  scope.run(() => {
    const example = useHistoryHash('');
    const readonly = useHistoryHashQuery('read-only', false);
    expect(example.value).toBe('First');
    expect(readonly.value).toBe(true);

    example.value = 'Second / Example';
    expect(window.location.hash).toBe('#/examples/Second%20%2F%20Example?read-only=true');

    const restored = '/demo?read-only=true#/examples/First?read-only=false&active-tab=uiSchemas';
    window.history.replaceState({ fixture: true }, '', restored);
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(example.value).toBe('First');
    expect(readonly.value).toBe(false);
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(restored);
    expect(window.history.state).toEqual({ fixture: true });
  });
  scope.stop();
});

it('follows the current viewport unless the URL specifies a drawer state', () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', () => media);
  const scope = effectScope();
  const resize = (wide: boolean) => {
    media.matches = wide;
    media.dispatchEvent(new Event('change'));
  };
  const route = '/demo?campaign=spring#/examples/Fixture?read-only=true';
  const currentRoute = () => window.location.href.slice(window.location.origin.length);
  try {
    window.history.replaceState({}, '', route);
    const drawer = scope.run(useDemoDrawer)!;
    expect(drawer.value).toBe(true);
    resize(false);
    expect(drawer.value).toBe(false);
    expect(currentRoute()).toBe(route);

    drawer.value = true;
    const explicit = `${route}&drawer=true`;
    expect(currentRoute()).toBe(explicit);
    resize(true);
    resize(false);
    expect(drawer.value).toBe(true);
    expect(currentRoute()).toBe(explicit);

    drawer.value = false;
    expect(currentRoute()).toBe(route);
    resize(true);
    expect(drawer.value).toBe(true);
    window.history.replaceState({}, '', `${route}&drawer=false`);
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(drawer.value).toBe(false);
    resize(false);
    resize(true);
    expect(drawer.value).toBe(false);
  } finally {
    scope.stop();
    vi.unstubAllGlobals();
  }
});

it.each(['uiSchemas', 'uischemas', '3'])(
  'reads the tab from %s and writes canonical values',
  (value) => {
    window.history.replaceState(
      {},
      '',
      `/demo?active-tab=data#/examples/Fixture?active-tab=${value}`,
    );
    const scope = effectScope();
    scope.run(() => {
      const tab = useDemoActiveTab();
      expect(tab.value).toBe('uischemas');
      tab.value = 'i18n';
      expect(window.location.search).toBe('');
      expect(window.location.hash).toBe('#/examples/Fixture?active-tab=internationalization');

      window.history.replaceState({}, '', '/demo#/examples/Fixture?active-tab=uiSchema');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      expect(tab.value).toBe('uischema');

      tab.value = 'demo';
      expect(window.location.hash).toBe('#/examples/Fixture');
    });
    scope.stop();
  },
);

it('falls back to the demo for a Data route while the split layout is active', async () => {
  window.history.replaceState({}, '', '/demo#/examples/Main?active-tab=data');
  const scope = effectScope();
  try {
    const { activeTab, layout, tabs } = scope.run(() => {
      const activeTab = useDemoActiveTab();
      expect(activeTab.value).toBe('data');
      const layout = ref('demo-and-data');
      return { activeTab, layout, tabs: useDemoEditorTabs(layout, activeTab) };
    })!;
    await nextTick();
    expect(activeTab.value).toBe('demo');
    expect(tabs.value.some(({ key }) => key === 'data')).toBe(false);

    layout.value = '';
    activeTab.value = 'data';
    await nextTick();
    expect(activeTab.value).toBe('data');

    layout.value = 'demo-and-data';
    await nextTick();
    expect(activeTab.value).toBe('demo');
    expect(window.location.hash).toBe('#/examples/Main');
  } finally {
    scope.stop();
  }
});
