import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, type Ref } from 'vue';
import {
  expandLocaleFormat,
  temporalFormatProfiles,
} from '@chobantonov/jsonforms-vue-renderer-common';

type FormatProfile = (typeof temporalFormatProfiles)[keyof typeof temporalFormatProfiles];
export type TemporalMode = keyof typeof temporalFormatProfiles;
type TemporalOptions = Partial<Record<FormatProfile['display'] | FormatProfile['save'], string>> & {
  ampm?: boolean;
  cancelLabel?: string;
  focus?: boolean;
  mask?: boolean;
  okLabel?: string;
  placeholder?: string;
  restrict?: boolean;
  showActions?: boolean;
  views?: unknown;
};

export function useTemporalPickerOptions(
  mode: TemporalMode,
  options: Readonly<Ref<TemporalOptions>>,
) {
  const profile = temporalFormatProfiles[mode];
  const formats = [...profile.formats];
  const form = useJsonForms();
  const translate = useTranslator();

  return computed(() => {
    const value = options.value;
    const cancelLabel = value.cancelLabel ?? 'Cancel';
    const okLabel = value.okLabel ?? 'OK';
    return {
      displayFormat: expandLocaleFormat(value[profile.display] ?? profile.defaultDisplay),
      saveFormat: value[profile.save] ?? profile.defaultSave,
      formats,
      placeholder: value.placeholder,
      views: value.views,
      autofocus: value.focus,
      mask: value.mask !== false,
      locale: form.i18n?.locale ?? 'en-US',
      ampm: value.ampm === true,
      restrict: value.restrict,
      showActions: value.showActions === true,
      cancelLabel: translate.value(cancelLabel, cancelLabel),
      okLabel: translate.value(okLabel, okLabel),
    };
  });
}
