import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { executeTool } from '../src/lib/tools/execute';

type ComposeDocument = {
  services: Record<string, Record<string, unknown>>;
  volumes?: Record<string, unknown>;
};

async function generate(services: string, port = '3000') {
  const output = await executeTool('docker-compose-generator', { services, port });
  return YAML.parse(output) as ComposeDocument;
}

describe('Docker Compose Generator', () => {
  it('generates a valid app and Postgres stack with health-aware startup and an external password', async () => {
    const compose = await generate('app, postgres');
    const app = compose.services.app!;
    const postgres = compose.services.postgres!;

    expect(app.ports).toEqual(['3000:3000']);
    expect(app.depends_on).toEqual({ postgres: { condition: 'service_healthy' } });
    expect((app.environment as Record<string, string>).DATABASE_URL).toContain('${POSTGRES_PASSWORD:?');
    expect(postgres.healthcheck).toBeDefined();
    expect(compose.volumes).toHaveProperty('postgres_data');
  });

  it('maps the chosen host port and deduplicates services without depending on input order', async () => {
    const compose = await generate(' POSTGRES, app, app, redis ', '5432');

    expect(Object.keys(compose.services)).toEqual(['app', 'postgres', 'redis']);
    expect(compose.services.app!.ports).toEqual(['5432:3000']);
    expect((compose.services.app!.environment as Record<string, string>).REDIS_URL).toBe('redis://redis:6379');
    expect(compose.volumes).toHaveProperty('redis_data');
  });

  it('rejects empty and unsupported services instead of silently omitting them', async () => {
    await expect(executeTool('docker-compose-generator', { services: '', port: '3000' })).rejects.toThrow('Choose at least one service');
    await expect(executeTool('docker-compose-generator', { services: 'app, mariadb', port: '3000' })).rejects.toThrow('Unsupported service(s): mariadb');
  });

  it('rejects non-integer, zero, and out-of-range application ports', async () => {
    for (const port of ['abc', '0', '65536', '3000.5']) {
      await expect(executeTool('docker-compose-generator', { services: 'app', port })).rejects.toThrow('Application host port must be a whole number');
    }
  });

  it('includes a health check and persistent storage when Redis is selected', async () => {
    const compose = await generate('redis');

    expect(compose.services.redis!.healthcheck).toBeDefined();
    expect(compose.volumes).toHaveProperty('redis_data');
  });
});
