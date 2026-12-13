import { describe, expect, it } from 'vitest';
import { validateSchema } from '../src/lib/tools/processors/data';

const schema = JSON.stringify({
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  required: ['name'],
  properties: { name: { type: 'string' }, age: { type: 'integer' } },
  additionalProperties: false,
});

describe('JSON Schema Validator', () => {
  it('accepts a document that matches a Draft-07 schema', () => {
    expect(validateSchema(schema, '{"name":"Ada","age":36}')).toMatch(/Valid document.*Draft-07/);
  });

  it('reports all common issues with JSON paths and keywords', () => {
    const result = validateSchema(schema, '{"age":"old","extra":true}');
    expect(result).toContain('3 issues found');
    expect(result).toContain('$.name — is required [required]');
    expect(result).toContain('$.age — must be integer [type]');
    expect(result).toContain('unexpected property “extra” [additionalProperties]');
  });

  it('identifies whether the schema or document contains malformed JSON', () => {
    expect(() => validateSchema('{ bad', '{}')).toThrow(/Schema is not valid JSON/);
    expect(() => validateSchema('{}', '{ bad')).toThrow(/Document is not valid JSON/);
  });

  it('rejects schemas with invalid keyword values instead of silently ignoring them', () => {
    expect(() => validateSchema('{"type":"not-a-json-type"}', '{}')).toThrow(/Schema is not supported or is invalid/);
  });

  it('does not attempt to resolve remote references', () => {
    expect(() => validateSchema('{"$ref":"https://example.com/schema.json"}', '{}')).toThrow(/not supported or is invalid/);
  });

  it('bounds schema and input sizes', () => {
    expect(() => validateSchema(' '.repeat(256_001), '{}')).toThrow(/schema is too large/);
    expect(() => validateSchema('true', ' '.repeat(1_000_001))).toThrow(/document is too large/);
  });
});
