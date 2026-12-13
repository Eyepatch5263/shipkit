import dns from 'node:dns/promises';
import net from 'node:net';
import type { RequestOptions as HttpRequestOptions } from 'node:http';
import ipaddr from 'ipaddr.js';

const DNS_TIMEOUT_MS = 4_000;

export class PublicTargetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PublicTargetError';
  }
}

async function resolvePublicAddresses(hostname: string, deadlineAt?: number): Promise<string[]> {
  const budgetMs = Math.min(DNS_TIMEOUT_MS, deadlineAt === undefined ? DNS_TIMEOUT_MS : deadlineAt - Date.now());
  if (budgetMs <= 0) throw new PublicTargetError('The public target check exceeded its time limit.');

  // Resolve A and AAAA through one cancellable resolver with a hard wall-clock limit.
  const resolver = new dns.Resolver({ timeout: Math.min(2_000, budgetMs), tries: 1 });
  const cancelTimer = setTimeout(() => resolver.cancel(), budgetMs);
  try {
    const [ipv4, ipv6] = await Promise.allSettled([resolver.resolve4(hostname), resolver.resolve6(hostname)]);
    const addresses = [
      ...(ipv4.status === 'fulfilled' ? ipv4.value : []),
      ...(ipv6.status === 'fulfilled' ? ipv6.value : []),
    ];
    if (!addresses.length) throw new PublicTargetError('The hostname could not be resolved to a public address.');
    return addresses;
  } catch (error) {
    if (error instanceof PublicTargetError) throw error;
    throw new PublicTargetError('The hostname could not be resolved.');
  } finally {
    clearTimeout(cancelTimer);
  }
}

export async function validatePublicUrl(raw: string, deadlineAt?: number) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new PublicTargetError('Enter a valid public URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new PublicTargetError('Only HTTP and HTTPS URLs are allowed.');
  if (url.username || url.password) throw new PublicTargetError('URLs containing credentials are not allowed.');

  const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
  if (![80, 443].includes(port)) throw new PublicTargetError('Only standard ports 80 and 443 are allowed.');

  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local') || hostname.endsWith('.internal') || hostname.endsWith('.test') || hostname.endsWith('.home')) {
    throw new PublicTargetError('Local and internal hostnames are blocked.');
  }

  const addresses = net.isIP(hostname) ? [hostname] : await resolvePublicAddresses(hostname, deadlineAt);
  for (const address of addresses) {
    try {
      if (ipaddr.process(address).range() !== 'unicast') {
        throw new PublicTargetError('This hostname resolves to a private, reserved, or non-public IP address.');
      }
    } catch (error) {
      if (error instanceof PublicTargetError) throw error;
      throw new PublicTargetError('The hostname resolved to an unsupported IP address.');
    }
  }
  return { url, hostname, addresses, port };
}

export function pinnedLookup(addresses: string[]): NonNullable<HttpRequestOptions['lookup']> {
  return ((hostname: string, options: unknown, callback: unknown) => {
    const cb = (typeof options === 'function' ? options : callback) as (...args: unknown[]) => void;
    const answers = addresses.map((address) => ({ address, family: net.isIP(address) }));
    if (options && typeof options === 'object' && 'all' in options && (options as { all?: boolean }).all) cb(null, answers);
    else if (answers[0]) cb(null, answers[0].address, answers[0].family);
    else cb(new Error(`No verified address available for ${hostname}`));
  }) as NonNullable<HttpRequestOptions['lookup']>;
}
