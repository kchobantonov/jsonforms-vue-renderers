import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import {
  applyControlValueOptions,
  defaultJsonFormsOptions,
  useControlAppliedOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';

describe('renderer options', () => {
  it('uses the Vuetify baseline defaults and preserves UI schema precedence', () => {
    const control = ref({
      config: {
        trim: true,
        placeholder: 'From config',
      },
      uischema: {
        type: 'Control',
        scope: '#',
        options: {
          restrict: false,
          placeholder: 'From UI schema',
        },
      },
    });

    const appliedOptions = useControlAppliedOptions({ control });

    expect(appliedOptions.value).toMatchObject({
      ...defaultJsonFormsOptions,
      trim: true,
      restrict: false,
      placeholder: 'From UI schema',
    });
  });

  it('enforces maxLength and trim at the value boundary', () => {
    expect(
      applyControlValueOptions(' abcdef ', { maxLength: 5 }, { restrict: true, trim: true }),
    ).toBe('abcde');
    expect(
      applyControlValueOptions('abcdef', { maxLength: 5 }, { restrict: false, trim: false }),
    ).toBe('abcdef');
    expect(applyControlValueOptions('😀x', { maxLength: 1 }, { restrict: true })).toBe('😀');
    expect(applyControlValueOptions('ab😀', { maxLength: 1 }, { restrict: true }, 'abc😀')).toBe(
      'ab😀',
    );
  });
});
