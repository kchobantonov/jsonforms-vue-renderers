import { ref, watch, type Ref } from 'vue';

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

function writeHash(example: string, query: string, search = window.location.search) {
  const route = example ? examplePrefix + encodeURIComponent(example) : '';
  const hash = route || query ? `#${route}${query ? '?' + query : ''}` : '';
  window.history.replaceState(window.history.state, '', window.location.pathname + search + hash);
}

export function useHistoryHash(initialValue: string): Ref<string> {
  const example = ref(readHash().example || initialValue);
  watch(example, (value) => writeHash(value, readHash().query));
  return example;
}

export function useHistoryHashQuery<T extends string | boolean | number>(
  key: string,
  initialValue: T,
): Ref<T> {
  const hashParams = new URLSearchParams(readHash().query);
  const value = hashParams.get(key) ?? new URLSearchParams(window.location.search).get(key);
  let initial = initialValue;
  if (value !== null) {
    if (typeof initialValue === 'boolean') initial = (value === 'true') as T;
    else if (typeof initialValue === 'number') initial = (value ? parseFloat(value) : 0) as T;
    else initial = value as T;
  }
  const state = ref(initial) as Ref<T>;

  watch(state, (value) => {
    const { example, query } = readHash();
    const params = new URLSearchParams(query);
    const search = new URLSearchParams(window.location.search);
    search.delete(key);
    if (value === initialValue) params.delete(key);
    else params.set(key, String(value));
    writeHash(example, params.toString(), search.size ? `?${search}` : '');
  });
  return state;
}
