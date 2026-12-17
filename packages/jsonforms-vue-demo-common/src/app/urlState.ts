import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from 'vue';

const examplePrefix = '/examples/';

function readHash() {
  const hash = window.location.hash.slice(1);
  const separator = hash.indexOf('?');
  const route = separator === -1 ? hash : hash.slice(0, separator);
  const query = separator === -1 ? '' : hash.slice(separator + 1);
  const encoded = route.startsWith(examplePrefix) ? route.slice(examplePrefix.length) : '';
  if (encoded.includes('/')) return { example: '', query };
  try {
    return { example: decodeURIComponent(encoded), query };
  } catch {
    return { example: encoded, query };
  }
}

function bindUrlState<T extends string | boolean | number>(
  read: () => T,
  write: (value: T) => void,
  refreshOn?: MediaQueryList,
) {
  const state = ref(read()) as Ref<T>;
  let reading = false;
  const sync = () => {
    const value = read();
    reading = true;
    state.value = value;
    reading = false;
  };

  // Flush synchronously so reading the browser's URL never schedules a later write.
  watch(
    state,
    (value) => {
      if (!reading) write(value);
    },
    { flush: 'sync' },
  );
  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
  refreshOn?.addEventListener('change', sync);
  if (getCurrentScope()) {
    onScopeDispose(() => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      refreshOn?.removeEventListener('change', sync);
    });
  }
  return state;
}

function writeHash(
  example: string,
  query: string,
  search = window.location.search,
  navigate = false,
) {
  const route = example ? examplePrefix + encodeURIComponent(example) : '';
  const hash = route || query ? `#${route}${query ? '?' + query : ''}` : '';
  const url = window.location.pathname + search + hash;
  if (navigate) window.history.pushState(window.history.state, '', url);
  else window.history.replaceState(window.history.state, '', url);
}

export function useHistoryHash(initialValue: string): Ref<string> {
  return bindUrlState(
    () => readHash().example || initialValue,
    (value) => {
      const { example, query } = readHash();
      if (value !== example) writeHash(value, query, window.location.search, true);
    },
  );
}

function readOption(key: string) {
  const { query } = readHash();
  return (
    new URLSearchParams(query).get(key) ?? new URLSearchParams(window.location.search).get(key)
  );
}

function writeOption(key: string, value: string | undefined) {
  const { example, query } = readHash();
  const params = new URLSearchParams(query);
  const search = new URLSearchParams(window.location.search);
  search.delete(key);
  if (value === undefined) params.delete(key);
  else params.set(key, value);
  writeHash(example, params.toString(), search.size ? `?${search}` : '');
}

export function useHistoryHashQuery<T extends string | boolean | number>(
  key: string,
  initialValue: T,
): Ref<T> {
  return bindUrlState(
    () => {
      const value = readOption(key);
      if (value === null) return initialValue;
      if (typeof initialValue === 'boolean') return (value === 'true') as T;
      if (typeof initialValue === 'number') {
        const number = Number.parseFloat(value);
        return Number.isFinite(number) ? (number as T) : initialValue;
      }
      return value as T;
    },
    (value) => writeOption(key, value === initialValue ? undefined : String(value)),
  );
}

const demoTabs = [
  ['demo', 'demo'],
  ['schema', 'schema'],
  ['uischema', 'uiSchema'],
  ['uischemas', 'uiSchemas'],
  ['i18n', 'internationalization'],
  ['config', 'config'],
  ['data', 'data'],
] as const;

export function useDemoActiveTab() {
  const read = () => {
    const value = readOption('active-tab');
    return (
      demoTabs.find(
        ([tab, name], index) => name === value || tab === value || String(index) === value,
      )?.[0] ?? 'demo'
    );
  };
  return bindUrlState<string>(read, (tab) => {
    const name = demoTabs.find(([key]) => key === tab)?.[1];
    writeOption('active-tab', name === 'demo' ? undefined : name);
  });
}

export function useDemoDrawer() {
  const wide = window.matchMedia?.('(min-width: 1280px)');
  const defaultOpen = () => wide?.matches ?? true;
  return bindUrlState(
    () => {
      const option = readOption('drawer');
      return option === null ? defaultOpen() : option === 'true';
    },
    (open) => writeOption('drawer', open === defaultOpen() ? undefined : String(open)),
    wide,
  );
}
