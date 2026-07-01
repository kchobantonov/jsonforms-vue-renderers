import { ref, watch, type Ref } from 'vue';

export function useHistoryHash(initialValue: string): Ref<string> {
  const data = ref(initialValue);

  const updateDataFromHash = () => {
    const hashAndQuery = window.location.hash.slice(1);
    const [hash] = hashAndQuery.split('?');
    if (hash) {
      try {
        data.value = decodeURIComponent(hash);
      } catch (error) {
        console.error('Error parsing hash:', error);
      }
    }
  };

  updateDataFromHash();

  watch(data, (newValue) => {
    const encodedData = encodeURIComponent(newValue);
    const currentHash = window.location.hash.slice(1);
    const [, currentQueryString] = currentHash.split('?');
    window.history.replaceState(
      null,
      '',
      `#${encodedData}${currentQueryString ? '?' + currentQueryString : ''}`,
    );
  });

  return data;
}

export function useHistoryHashQuery<T extends string | boolean | number>(
  queryParam: string,
  initialValue: T,
): Ref<T> {
  const data = ref<T>(initialValue) as Ref<T>;

  const updateDataFromHash = () => {
    const hashAndQuery = window.location.hash.slice(1);
    const [, query] = hashAndQuery.split('?');
    const searchParams = new URLSearchParams(query);
    try {
      const value = searchParams.has(queryParam)
        ? searchParams.get(queryParam)
        : `${initialValue}`;
      if (typeof initialValue === 'boolean') {
        data.value = (value === 'true') as T;
      } else if (typeof initialValue === 'number') {
        data.value = (value ? parseFloat(value) : 0) as T;
      } else {
        data.value = (value ?? '') as T;
      }
    } catch (error) {
      console.error('Error parsing hash query:', error);
    }
  };

  updateDataFromHash();

  watch(data, (newValue) => {
    const encodedData = encodeURIComponent(newValue);
    const hashAndQuery = window.location.hash.slice(1);
    const [hash, query] = hashAndQuery.split('?');
    const searchParams = new URLSearchParams(query);
    if (newValue === initialValue) {
      searchParams.delete(queryParam);
    } else {
      searchParams.set(queryParam, encodedData);
    }
    window.history.replaceState(
      null,
      '',
      `#${hash}${searchParams.size > 0 ? '?' + searchParams : ''}`,
    );
  });

  return data;
}

export function useLocalStorage<T>(key: string, initialValue: T): Ref<T> {
  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initialValue : (JSON.parse(raw) as T);
    } catch {
      return initialValue;
    }
  };

  const data = ref(read()) as Ref<T>;

  watch(
    data,
    (newValue) => {
      try {
        localStorage.setItem(key, JSON.stringify(newValue));
      } catch {
        // ignore storage write errors
      }
    },
    { deep: true },
  );

  return data;
}
