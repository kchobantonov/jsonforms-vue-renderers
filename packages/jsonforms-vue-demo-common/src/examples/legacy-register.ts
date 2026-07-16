import type { DemoExample } from './definitions.js';
import type { LegacyExampleDescription } from './legacy-types.js';

const registeredExamples = new Map<string, LegacyExampleDescription>();

export const registerExamples = (examples: LegacyExampleDescription[]): void => {
  examples.forEach((example) => registeredExamples.set(example.name, example));
};

export const getLegacyExamples = (): DemoExample[] =>
  Array.from(registeredExamples.values()).map(
    ({ name, label, note, input }) =>
      ({
        name,
        label,
        note,
        ...input,
      }) as DemoExample,
  );
