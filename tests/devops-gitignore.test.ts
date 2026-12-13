import { describe, expect, it } from 'vitest';
import { executeTool } from '../src/lib/tools/execute';

describe('.gitignore Generator', () => {
  it('combines rules for selected stacks and keeps the env example template trackable', async () => {
    const output = await executeTool('gitignore-generator', { stack: 'node\nnext\nmacos' });

    expect(output).toContain('node_modules/');
    expect(output).toContain('!.env.example');
    expect(output).toContain('.next/');
    expect(output).toContain('.DS_Store');
  });

  it('normalizes aliases and removes duplicate selections', async () => {
    const output = await executeTool('gitignore-generator', { stack: 'node.js, node, ts, golang' });

    expect(output).toContain('# node\n');
    expect(output).toContain('# typescript\n');
    expect(output).toContain('# go\n');
    expect(output.match(/# node\n/g)).toHaveLength(1);
  });

  it('provides useful rules for additional language and framework presets', async () => {
    const output = await executeTool('gitignore-generator', { stack: 'django java rust php' });

    expect(output).toContain('staticfiles/');
    expect(output).toContain('*.class');
    expect(output).toContain('/target/');
    expect(output).toContain('/vendor/');
  });

  it('rejects empty selections and unsupported stacks rather than returning partial output', async () => {
    await expect(executeTool('gitignore-generator', { stack: '' })).rejects.toThrow('Choose at least one language or framework.');
    await expect(executeTool('gitignore-generator', { stack: 'node rust-lang' })).rejects.toThrow('Unsupported selection(s): rust-lang');
  });
});
