import { describe, expect, it } from 'vitest';
import { categories, legacyToolDestinations, toolById, tools } from '../src/lib/tools/registry';
import { legacyToolRedirect } from '../src/lib/tools/legacy-redirect';

describe('tool registry', () => {
  it('exposes one canonical catalog across five product collections', () => {
    expect(tools).toHaveLength(21);
    expect(categories).toHaveLength(5);
    expect(new Set(tools.map((tool) => tool.slug)).size).toBe(tools.length);
    expect(tools.every((tool) => tool.slug === tool.id)).toBe(true);
    expect(tools.every((tool) => !tool.seoTitle.includes('ShipKit'))).toBe(true);
  });
  it('includes the prioritized workflow studios and distinct standalone tools', () => {
    for (const id of ['website-audit-studio', 'json-studio', 'encoding-studio', 'date-time-toolkit', 'docker-toolkit', 'seo-generator', 'jwt-decoder', 'regex-tester', 'http-request-builder', 'curl-converter', 'webhook-tester', 'json-schema-validator']) {
      expect(toolById.has(id as never)).toBe(true);
    }
  });
  it('resolves all related links and preserves retired tool URLs through a studio redirect', () => {
    for (const tool of tools) for (const related of tool.related) expect(toolById.has(related)).toBe(true);
    expect(legacyToolDestinations['json-formatter']).toContain('/tools/json-studio');
    expect(legacyToolDestinations['http-header-checker']).toContain('/tools/website-audit-studio');
    expect(legacyToolDestinations['docker-compose-generator']).toContain('/tools/docker-toolkit');
  });
  it('preserves legacy query values and maps host to the audit URL before rendering', () => {
    const redirected = legacyToolRedirect(new URL('https://shipkit.test/tools/dns-lookup?host=example.com&source=legacy'));
    expect(redirected?.pathname).toBe('/tools/website-audit-studio');
    expect(redirected?.searchParams.get('section')).toBe('technical');
    expect(redirected?.searchParams.get('host')).toBe('example.com');
    expect(redirected?.searchParams.get('url')).toBe('https://example.com');
    expect(redirected?.searchParams.get('source')).toBe('legacy');
    const blankUrl = legacyToolRedirect(new URL('https://shipkit.test/tools/dns-lookup?host=example.com&url='));
    expect(blankUrl?.searchParams.get('url')).toBe('https://example.com');
  });
});
