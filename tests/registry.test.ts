import { describe, expect, it } from 'vitest';
import { categories, toolById, tools } from '../src/lib/tools/registry';

describe('tool registry',()=>{
  it('has 35 unique tools and six categories',()=>{
    expect(tools).toHaveLength(35); expect(categories).toHaveLength(6);
    expect(new Set(tools.map(t=>t.slug)).size).toBe(35);
  });
  it('resolves all related links',()=>{
    for(const t of tools) for(const related of t.related) expect(toolById.has(related)).toBe(true);
  });
});
