import { describe, expect, it } from 'vitest';
import { formatJson, validateJson, minifyJson } from '../src/lib/tools/processors/data';

describe('JSON utilities', () => {
  it('formats valid JSON with the requested indentation', () => expect(formatJson('{"ready":true}', 2)).toBe(['{','  "ready": true','}'].join('\n')));
  it('reports invalid JSON rather than throwing from validation', () => expect(validateJson('{bad')).toMatch(/Invalid JSON/));
  it('minifies valid JSON without changing values', () => expect(minifyJson('{ "x": [1, 2] }')).toBe('{"x":[1,2]}'));
});
