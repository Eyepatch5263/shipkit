import { describe, expect, it } from 'vitest';
import { validatePublicUrl } from '../src/lib/server/public-target';

describe('public target validation', () => {
  it('accepts a public IP literal without performing DNS lookup', async () => {
    await expect(validatePublicUrl('https://1.1.1.1')).resolves.toMatchObject({
      hostname: '1.1.1.1',
      addresses: ['1.1.1.1'],
      port: 443,
    });
  });

  it('rejects local and reserved IP addresses', async () => {
    await expect(validatePublicUrl('http://127.0.0.1')).rejects.toThrow('private, reserved, or non-public');
    await expect(validatePublicUrl('http://192.168.1.10')).rejects.toThrow('private, reserved, or non-public');
  });

  it('rejects unsupported schemes, credentials, and non-standard ports', async () => {
    await expect(validatePublicUrl('file:///etc/passwd')).rejects.toThrow('Only HTTP and HTTPS');
    await expect(validatePublicUrl('https://user:pass@example.com')).rejects.toThrow('credentials');
    await expect(validatePublicUrl('https://example.com:8443')).rejects.toThrow('standard ports');
  });
});
