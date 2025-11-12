/**
 * Unit Tests for filterRegistry() - Basic Filtering Logic
 * Tests T003-T007: Foundation tests for registry filtering
 *
 * ⚠️ TDD APPROACH: These tests should FAIL initially (no implementation exists yet)
 */

import { Registry, Plugin } from '../../src/types';

// Mock filterRegistry function (will be imported from actual implementation later)
// For now, this is a placeholder that will make tests FAIL
function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
  throw new Error('filterRegistry() not implemented yet - TDD RED phase');
}

describe('filterRegistry() - Basic Filtering Logic', () => {

  // T003: Verify filtering with 2 selected components
  test('T003: should filter registry with 2 selected components', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin-a',
          source: '/path/to/plugin-a',
          commands: ['cmd1.md', 'cmd2.md'],
          agents: ['agent1.md'],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };

    const selectedIds = new Set([
      'plugin-a:command:cmd1.md',
      'plugin-a:agent:agent1.md'
    ]);

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins).toHaveLength(1);
    expect(result.plugins[0].commands).toEqual(['cmd1.md']);
    expect(result.plugins[0].agents).toEqual(['agent1.md']);
    expect(result.plugins[0].skills).toEqual([]);
  });

  // T004: Verify empty selection returns no plugins
  test('T004: should return empty plugins array when no selections', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin-a',
          commands: ['cmd1.md'],
          agents: [],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };

    const selectedIds = new Set<string>();
    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins).toEqual([]);
  });

  // T005: Verify version field preserved
  test('T005: should preserve version field from input registry', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: []
    };

    const selectedIds = new Set<string>();
    const result = filterRegistry(registry, selectedIds);

    expect(result.version).toBe('1.0');
  });

  // T006: Verify empty arrays for unselected types
  test('T006: should output empty arrays for unselected component types', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin-a',
          commands: ['cmd1.md'],
          agents: ['agent1.md'],
          skills: ['skill1'],
          hooks: [],
          mcps: []
        }
      ]
    };

    const selectedIds = new Set(['plugin-a:command:cmd1.md']);
    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins[0].commands).toEqual(['cmd1.md']);
    expect(result.plugins[0].agents).toEqual([]); // Empty, not undefined
    expect(result.plugins[0].skills).toEqual([]); // Empty, not undefined
    expect(result.plugins[0].hooks).toEqual([]);
    expect(result.plugins[0].mcps).toEqual([]);
  });

  // T007: Verify input registry not mutated
  test('T007: should not mutate input registry object', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin-a',
          commands: ['cmd1.md', 'cmd2.md'],
          agents: [],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };

    const originalPluginsLength = registry.plugins.length;
    const originalCommandsLength = registry.plugins[0].commands?.length || 0;

    const selectedIds = new Set(['plugin-a:command:cmd1.md']);
    filterRegistry(registry, selectedIds);

    // Input should remain unchanged
    expect(registry.plugins).toHaveLength(originalPluginsLength);
    expect(registry.plugins[0].commands).toHaveLength(originalCommandsLength);
  });
});
