import { describe, expect, it } from 'vitest';
import { parseReportLinks } from '../src/lib/tools/report-links';

describe('Lighthouse report link parsing', () => {
  it('extracts clickable HTTP(S) Markdown links and preserves surrounding text', () => {
    expect(parseReportLinks('See [Optimize LCP](https://developer.chrome.com/docs/performance/insights/lcp-discovery) for details.')).toEqual([
      { text: 'See ' },
      { text: 'Optimize LCP', href: 'https://developer.chrome.com/docs/performance/insights/lcp-discovery' },
      { text: ' for details.' },
    ]);
  });

  it('handles multiple links and leaves unsafe or malformed destinations as plain text', () => {
    expect(parseReportLinks('[first](https://example.com) and [unsafe](javascript:alert(1))')).toEqual([
      { text: 'first', href: 'https://example.com/' },
      { text: ' and [unsafe](javascript:alert(1))' },
    ]);
  });
});
