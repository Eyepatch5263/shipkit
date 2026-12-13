import { describe, expect, it } from 'vitest';
import { executeTool } from '../src/lib/tools/execute';
import { defaultsFor, fieldsForTool } from '../src/lib/tools/forms';
import type { ToolValues } from '../src/lib/tools/types';

describe('Dockerfile Generator', () => {
  it('defaults the UI to the Node.js preset and offers distinct preset values', () => {
    const fields = fieldsForTool('dockerfile-generator');
    const values = defaultsFor(fields);

    expect(values.preset).toBe('node');
    expect(fields[0]?.options?.map(option => option.value)).toEqual(['node', 'python', 'static']);
  });

  it('generates a multi-stage Node.js image with a non-root runtime', async () => {
    const output = await executeTool('dockerfile-generator', { preset: 'node' });

    expect(output).toContain('FROM node:22-alpine AS build');
    expect(output).toContain('RUN npm ci');
    expect(output).toContain('npm run build && npm prune --omit=dev');
    expect(output).toContain('USER node');
    expect(output).toContain('CMD ["npm", "start"]');
  });

  it('generates a Python image for an app entry point and dedicated unprivileged user', async () => {
    const output = await executeTool('dockerfile-generator', { preset: 'python' });

    expect(output).toContain('FROM python:3.12-slim');
    expect(output).toContain('COPY requirements.txt ./');
    expect(output).toContain('COPY --chown=app:app . .');
    expect(output).toContain('USER app');
    expect(output).toContain('CMD ["python", "app.py"]');
    expect(output).not.toContain('http.server');
  });

  it('generates a static-site image that copies the expected build directory', async () => {
    const output = await executeTool('dockerfile-generator', { preset: 'static' });

    expect(output).toContain('FROM nginx:alpine');
    expect(output).toContain('COPY ./dist/ /usr/share/nginx/html/');
    expect(output).toContain('EXPOSE 80');
  });

  it('accepts the existing visible preset labels but rejects unknown values', async () => {
    await expect(executeTool('dockerfile-generator', { preset: 'Python production' })).resolves.toContain('FROM python:3.12-slim');
    await expect(executeTool('dockerfile-generator', { preset: 'Unknown runtime' } as ToolValues)).rejects.toThrow('Choose a supported preset: node, python, or static.');
  });
});
