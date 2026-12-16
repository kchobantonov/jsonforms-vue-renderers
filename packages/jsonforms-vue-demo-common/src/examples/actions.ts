import type { ActionEvent } from '@chobantonov/jsonforms-vue-extended-renderers';

export type DemoActionEvent = ActionEvent & {
  showSubmitFeedback?: (message: string) => (message: string) => boolean;
};

export type DemoActionHandler = (event: DemoActionEvent) => void | Promise<void>;

export const isObjectRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null;
};

const getRequestedLocale = (params: Record<string, unknown>): string | undefined => {
  if (typeof params.lang === 'string') {
    return params.lang;
  }

  return typeof params.locale === 'string' ? params.locale : undefined;
};

export const changeLang = (event: DemoActionEvent) => {
  const nextLocale = getRequestedLocale(event.params);
  if (!nextLocale) return;

  const { setDemoLocale, appStore } = event.context;
  if (typeof setDemoLocale === 'function') {
    setDemoLocale(nextLocale);
  } else if (!setLegacyLocale(appStore, nextLocale)) {
    const root = event.$el.getRootNode();
    if (root instanceof ShadowRoot && root.host instanceof HTMLElement) {
      root.host.setAttribute('locale', nextLocale);
    }
  }
};

function setLegacyLocale(store: unknown, locale: string) {
  const appStore = isObjectRecord(store) ? store : undefined;
  const jsonforms = appStore && isObjectRecord(appStore.jsonforms) ? appStore.jsonforms : undefined;
  if (!jsonforms) return false;
  const current = jsonforms.locale;
  if (isObjectRecord(current) && 'value' in current) current.value = locale;
  else jsonforms.locale = locale;
  return true;
}
