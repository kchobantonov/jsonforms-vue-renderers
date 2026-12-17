import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const profiles = {
  date: {
    options: { dateFormat: 'YYYY-MM-DD' },
    initial: '2026-01-05',
    compact: '20261104',
    partial: '202611',
    partialDisplay: '2026-11',
    display: '2026-11-04',
    stored: '2026-11-04',
  },
  time: {
    options: { timeFormat: 'HH:mm', timeSaveFormat: 'HH:mm:ss[Z]' },
    initial: '09:30:00Z',
    compact: '0950',
    partial: '095',
    partialDisplay: '09:5',
    display: '09:50',
    stored: '09:50:00Z',
  },
  'date-time': {
    options: { dateTimeFormat: 'YYYY-MM-DD HH:mm', dateTimeSaveFormat: 'YYYY-MM-DDTHH:mm:ss[Z]' },
    initial: '2026-01-05T09:30:00Z',
    compact: '202611041250',
    partial: '20261104125',
    partialDisplay: '2026-11-04 12:5',
    display: '2026-11-04 12:50',
    stored: '2026-11-04T12:50:00Z',
  },
};

export async function testTemporalMask(page, tag) {
  const presentations = ['control', 'table', 'ag-grid'];
  for (const [format, profile] of Object.entries(profiles)) {
    for (const presentation of presentations) {
      await verifyMask(page, tag, format, profile, presentation);
    }
  }
}

async function verifyMask(page, tag, format, profile, presentation) {
  const table = presentation !== 'control';
  const schema = {
    type: 'object',
    properties: {
      guided: { type: 'string', format, i18n: 'schedule.guided' },
      raw: { type: 'string', format },
    },
  };
  const initial = { guided: profile.initial, raw: profile.initial };
  const options = {
    guided: { ...profile.options, placeholder: 'Guided temporal entry' },
    raw: { ...profile.options, placeholder: 'Raw temporal entry', mask: false },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: table ? { type: 'array', items: schema } : schema,
    data: table ? [initial] : initial,
    locale: 'en',
    translations: { bg: { 'schedule.guided.label': 'Планиран час' } },
    uischema: table
      ? {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            variant: presentation === 'ag-grid' ? presentation : undefined,
            columnDefs: [{ field: 'guided' }, { field: 'raw', headerName: 'Raw schedule' }],
            cells: options,
          },
        }
      : {
          type: 'VerticalLayout',
          elements: Object.entries(options).map(([property, options]) => ({
            type: 'Control',
            scope: `#/properties/${property}`,
            options,
          })),
        },
  });
  const data = () =>
    form.evaluate((el, table) => (table ? el.latestData[0] : el.latestData), table);
  try {
    const guided = form.getByPlaceholder(options.guided.placeholder, { exact: true });
    if (table) {
      await guided.and(form.getByLabel('Guided', { exact: true })).waitFor({ timeout: 8000 });
      await form.evaluate((el) => (el.locale = 'bg'));
      await guided.and(form.getByLabel('Планиран час', { exact: true })).waitFor({ timeout: 8000 });
      await form.getByLabel('Raw schedule', { exact: true }).waitFor({ timeout: 8000 });
      await form.evaluate((el) => (el.locale = 'en'));
    }
    await guided.click();
    await guided.fill(profile.partial);
    assert.equal(
      await guided.inputValue(),
      profile.partialDisplay,
      `${tag} ${presentation} ${format} draft`,
    );
    assert.deepEqual(await data(), initial);

    await guided.fill(profile.compact);
    await guided.press('Tab');
    assert.equal(await guided.inputValue(), profile.display);
    assert.deepEqual(await data(), { ...initial, guided: profile.stored });

    const raw = form.getByPlaceholder(options.raw.placeholder, { exact: true });
    await raw.click();
    await raw.fill(profile.compact);
    await raw.press('Tab');
    assert.equal(await raw.inputValue(), profile.compact);
    assert.equal((await data()).raw, initial.raw);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
