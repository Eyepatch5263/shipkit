import { describe, expect, it } from 'vitest';
import { executeTool } from '../src/lib/tools/execute';

describe('Nginx Config Generator', () => {
  it('generates a reverse-proxy block with validated upstream, bounded defaults, and production warning', async () => {
    const output = await executeTool('nginx-config-generator', { mode: 'proxy', domain: '*.example.com', upstream: 'app:3000' });

    expect(output).toContain('server_name *.example.com;');
    expect(output).toContain('proxy_pass http://app:3000;');
    expect(output).toContain('proxy_connect_timeout 5s;');
    expect(output).toContain('proxy_read_timeout 60s;');
    expect(output).toContain('Add TLS');
  });

  it('generates a static-site server with an SPA fallback', async () => {
    const output = await executeTool('nginx-config-generator', { mode: 'static', domain: 'example.com' });

    expect(output).toContain('root /usr/share/nginx/html;');
    expect(output).toContain('try_files $uri $uri/ /index.html;');
    expect(output).toContain('server_tokens off;');
  });

  it('rejects unknown modes and directive-like hostnames', async () => {
    await expect(executeTool('nginx-config-generator', { mode: 'custom', domain: 'example.com', upstream: 'app:3000' })).rejects.toThrow('Choose either a reverse proxy or static-site');
    for (const domain of ['example.com; return 200', 'bad$name.example', 'bad..example']) {
      await expect(executeTool('nginx-config-generator', { mode: 'proxy', domain, upstream: 'app:3000' })).rejects.toThrow('Enter a valid hostname');
    }
  });

  it('rejects malformed or out-of-range upstream ports', async () => {
    for (const upstream of ['app:0', 'app:65536', 'app:3000; return 200', 'bad..host:3000']) {
      await expect(executeTool('nginx-config-generator', { mode: 'proxy', domain: 'example.com', upstream })).rejects.toThrow('Upstream must be a hostname');
    }
  });
});
