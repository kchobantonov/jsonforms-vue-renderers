import { useAttrs } from 'vue';

export function useTextValue(props: Readonly<{ modelValue?: string | number }>) {
  const attrs = useAttrs();
  return () => props.modelValue ?? (attrs.value as string | number | undefined);
}
