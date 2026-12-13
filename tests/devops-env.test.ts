import { describe, expect, it } from 'vitest';
import { executeTool } from '../src/lib/tools/execute';

const input = `# service settings\nAPP_NAME=ShipKit # displayed name\nEMPTY=\nAPI_NOTE="a value with # and spaces"\nOWNER='Ada\'s project'`;

describe('Environment Variable Formatter', () => {
  it('formats .env values, preserves empty strings, and removes trailing comments', async () => {
    const output = await executeTool('env-formatter', { input, format: 'env' });

    expect(output).toContain('APP_NAME=ShipKit');
    expect(output).toContain('EMPTY=""');
    expect(output).toContain('API_NOTE="a value with # and spaces"');
    expect(output).toContain("OWNER=\"Ada's project\"");
    expect(output).not.toContain('displayed name');
  });

  it('writes shell exports with quoted values that preserve single quotes literally', async () => {
    const output = await executeTool('env-formatter', { input, format: 'export' });

    expect(output).toContain("export OWNER='Ada'\\''s project'");
    expect(output).toContain("export API_NOTE='a value with # and spaces'");
  });

  it('converts parsed assignments to JSON and YAML without losing values', async () => {
    const json = await executeTool('env-formatter', { input, format: 'json' });
    const yaml = await executeTool('env-formatter', { input, format: 'yaml' });

    expect(JSON.parse(json)).toMatchObject({ APP_NAME: 'ShipKit', EMPTY: '', API_NOTE: 'a value with # and spaces', OWNER: "Ada's project" });
    expect(yaml).toContain('API_NOTE: "a value with # and spaces"');
    expect(yaml).toContain("OWNER: Ada's project");
  });

  it('rejects duplicate keys and malformed or unclosed assignments', async () => {
    await expect(executeTool('env-formatter', { input: 'A=one\nA=two', format: 'env' })).rejects.toThrow('duplicate key A');
    await expect(executeTool('env-formatter', { input: 'not-an-assignment', format: 'env' })).rejects.toThrow('Line 1: use KEY=value');
    await expect(executeTool('env-formatter', { input: 'A="unclosed', format: 'env' })).rejects.toThrow('quoted value for A is not closed');
  });

  it('rejects unsupported formats and oversized environment text', async () => {
    await expect(executeTool('env-formatter', { input: 'A=b', format: 'toml' })).rejects.toThrow('Choose a supported output format');
    await expect(executeTool('env-formatter', { input: 'A'.repeat(1_000_001), format: 'env' })).rejects.toThrow('maximum 1 MB');
  });
});
