import { computed, ref, watch, type Ref } from 'vue';

export function useDemoFormOverrides(
  exampleName: () => string | undefined,
  appLocale: Readonly<Ref<string>>,
  appDark: Readonly<Ref<boolean>>,
) {
  const localLocale = ref<string>();
  const localDark = ref<boolean>();
  const isFormLocal = computed(() => exampleName() === 'spec-job-application');

  watch(
    exampleName,
    () => {
      localLocale.value = undefined;
      localDark.value = undefined;
    },
    { flush: 'sync' },
  );

  return {
    isFormLocal,
    localLocale,
    localDark,
    locale: computed(() => localLocale.value ?? appLocale.value),
    dark: computed(() => localDark.value ?? appDark.value),
  };
}
