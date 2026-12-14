import { describe, expect, it, vi } from 'vitest';
import { cloneDemoValue } from '../src/app/clone';

describe('cloneDemoValue', () => {
  it('deeply clones example values while preserving rule functions', () => {
    const validate = vi.fn(() => true);
    const example = {
      uischema: {
        rule: {
          condition: { validate },
        },
      },
      data: { dead: false },
    };

    const cloned = cloneDemoValue(example);

    expect(cloned).not.toBe(example);
    expect(cloned.uischema).not.toBe(example.uischema);
    expect(cloned.uischema.rule.condition.validate).toBe(validate);
    expect(cloned.uischema.rule.condition.validate({})).toBe(true);
  });
});
