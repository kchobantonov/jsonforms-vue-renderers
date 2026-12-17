import { examples } from '@chobantonov/jsonforms-extended-spec/examples';
import { createLocalizedExample, type DemoExample } from './definitions';
import { fontExampleId, remainingFontExample } from './fontExample';
import { onHandleAction as handleJobAction } from './job/actions';
import { bindPublishedTranslations } from './specLocalization';

export function createPublishedExamples(
  getLocale: () => string,
  localExamples: readonly DemoExample[],
): DemoExample[] {
  const byName = new Map(localExamples.map((example) => [example.name, example]));
  for (const { id, title, schema, uischema, uischemas, data, config, translations } of examples) {
    const name = `spec-${id}`;
    const metadata = { name, label: `Spec: ${title}`, source: 'spec' as const };
    const local = byName.get(name);
    if (local) {
      // Preserve the live locale getter and any host actions on the enhancement.
      Object.assign(local, metadata);
      continue;
    }
    const example = {
      ...metadata,
      ...bindPublishedTranslations({ schema, uischema }, translations),
      uischemas,
      data: id === fontExampleId ? remainingFontExample : data,
      config,
      onHandleAction: id === 'job-application' ? handleJobAction : undefined,
    };
    byName.set(name, createLocalizedExample(example, translations ?? {}, getLocale));
  }
  return [...byName.values()];
}
