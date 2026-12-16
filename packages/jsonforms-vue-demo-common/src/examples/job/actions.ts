import { changeLang, isObjectRecord, type DemoActionEvent } from '../actions';

const oppositeMode = (mode: unknown) => (mode === 'dark' ? 'light' : 'dark');

function toggleLegacyMode(context: DemoActionEvent['context']): boolean {
  const { getFormModeOverride, setFormModeOverride } = context;
  if (typeof getFormModeOverride === 'function' && typeof setFormModeOverride === 'function') {
    setFormModeOverride(oppositeMode(getFormModeOverride()));
    return true;
  }
  const appStore = isObjectRecord(context.appStore) ? context.appStore : undefined;
  const modeStore = appStore && isObjectRecord(appStore.mode) ? appStore.mode : undefined;
  if (!modeStore || !('value' in modeStore)) return false;
  modeStore.value = oppositeMode(modeStore.value);
  return true;
}

const toggleMode = ({ context, $el }: DemoActionEvent) => {
  if (typeof context.toggleDemoMode === 'function') {
    context.toggleDemoMode();
    return;
  }
  if (toggleLegacyMode(context)) return;
  const rootNode = $el.getRootNode();
  if (rootNode instanceof ShadowRoot && rootNode.host instanceof HTMLElement) {
    const currentMode = rootNode.host.getAttribute('mode');
    rootNode.host.setAttribute('mode', oppositeMode(currentMode));
  }
};

export const onHandleAction = (event: DemoActionEvent) => {
  if (event.action === 'changeLang') {
    event.callback = changeLang;
  } else if (event.action === 'toggleMode') {
    event.callback = toggleMode;
  }
};
