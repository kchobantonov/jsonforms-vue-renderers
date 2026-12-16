import { describe, expect, it } from 'vitest';
import { parseEmbeddedFormDocument, serializeEmbeddedFormDocument } from '../src/app/formDocument';

describe('embedded editor form files', () => {
  it('round-trips all editor tabs, including null data and the i18n dictionary', () => {
    const parts = {
      schema: { type: 'object' },
      uischema: { type: 'VerticalLayout', elements: [] },
      uischemas: [
        { uischema: { type: 'VerticalLayout', name: 'details', elements: [] } },
        {
          match: { rank: 10, schemaPointer: '/title', equals: 'Address' },
          uischema: { type: 'Control', scope: '#/properties/postcode' },
        },
      ],
      config: { showUnfocusedDescription: false },
      data: null,
      i18n: { en: { title: 'Example' } },
    };
    const file = serializeEmbeddedFormDocument((part) => JSON.stringify(parts[part]));
    expect(parseEmbeddedFormDocument(file)).toEqual(parts);
    expect(parseEmbeddedFormDocument('{"data":false}')).toEqual({ data: false });
  });

  it('rejects unsupported external resources and executable import options', () => {
    expect(() =>
      parseEmbeddedFormDocument('{"schema":{},"resources":{"data":"other.json"}}'),
    ).toThrow('Embed');
    expect(() => parseEmbeddedFormDocument('{"i18n":{},"translations":{}}')).toThrow('i18n');
    expect(() =>
      parseEmbeddedFormDocument(
        '{"uischemas":[{"uischema":{"type":"Control","name":"demo"},"tester":"() => 1"}]}',
      ),
    ).toThrow('testers');
    expect(() =>
      parseEmbeddedFormDocument(
        '{"uischemas":[{"uischema":{"type":"Control"},"match":{"rank":10},"tester":"() => 1"}]}',
      ),
    ).toThrow('testers');
    expect(() =>
      parseEmbeddedFormDocument(
        '{"config":{"jsonformsExtended":{"security":{"allowScriptEvaluation":true}}}}',
      ),
    ).toThrow('script evaluation');
  });

  it.each([
    ['{"schema":0}', 'JSON Schema'],
    ['{"uischema":{"type":0}}', 'UI schema with a type'],
    ['{"uischemas":[{"uischema":{"type":"Control"}}]}', 'must have a name'],
    ['{"uischemas":[null]}', 'must have a name'],
    [
      '{"uischemas":[{"uischema":{"type":"Control","name":"details"},"match":{"rank":10,"schemaPointer":"/title~2"}}]}',
      'valid match',
    ],
    ['{"config":[]}', 'config part must be an object'],
    ['{"i18n":null}', 'i18n part must be an object'],
    ['{"model":{"data":{}}}', 'at least one embedded form part'],
  ])('rejects malformed embedded parts in %s', (file, message) => {
    expect(() => parseEmbeddedFormDocument(file)).toThrow(message);
  });

  it('keeps an explicit boolean schema and disregards unrelated metadata', () => {
    expect(parseEmbeddedFormDocument('{"schema":false,"data":null,"title":"Example"}')).toEqual({
      schema: false,
      data: null,
    });
  });

  it('omits empty tabs and identifies tabs with invalid JSON', () => {
    const file = serializeEmbeddedFormDocument((part) => (part === 'data' ? '0' : ''));
    expect(parseEmbeddedFormDocument(file)).toEqual({ data: 0 });
    expect(() => serializeEmbeddedFormDocument((part) => (part === 'data' ? '{' : ''))).toThrow(
      'data tab',
    );
  });
});
