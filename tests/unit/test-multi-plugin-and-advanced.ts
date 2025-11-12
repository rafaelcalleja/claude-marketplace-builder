/**
 * Unit Tests for filterRegistry() - Multi-Plugin Combinations & Advanced Cases
 * Tests T014-T042: Multiple plugins, partial selections, hooks, metadata, empty arrays, file write
 *
 * ⚠️ TDD APPROACH: These tests should FAIL initially (no implementation exists yet)
 */

import { Registry } from '../../src/types';
import * as fs from 'fs';

// Mock functions
function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
  throw new Error('filterRegistry() not implemented yet - TDD RED phase');
}

function writeActiveConfig(config: Registry, filepath?: string): void {
  throw new Error('writeActiveConfig() not implemented yet - TDD RED phase');
}

describe('filterRegistry() - Multiple Plugins', () => {

  // T014-T021: Multiple plugin combinations
  test('T014: Plugin A (complete) + Plugin B (only COMMANDS)', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        { name: 'plugin-a', commands: ['a1.md'], agents: ['a1.md'], skills: [], hooks: [], mcps: [] },
        { name: 'plugin-b', commands: ['b1.md'], agents: ['b-agent.md'], skills: [], hooks: [], mcps: [] }
      ]
    };

    const selectedIds = new Set([
      'plugin-a:command:a1.md',
      'plugin-a:agent:a1.md',
      'plugin-b:command:b1.md' // Only command from B
    ]);

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins).toHaveLength(2);
    expect(result.plugins.find(p => p.name === 'plugin-a')?.commands).toHaveLength(1);
    expect(result.plugins.find(p => p.name === 'plugin-a')?.agents).toHaveLength(1);
    expect(result.plugins.find(p => p.name === 'plugin-b')?.commands).toHaveLength(1);
    expect(result.plugins.find(p => p.name === 'plugin-b')?.agents).toEqual([]);
  });

  test('T020: Plugin A (complete) + Plugin B (nothing) → only A in output', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        { name: 'plugin-a', commands: ['a.md'], agents: [], skills: [], hooks: [], mcps: [] },
        { name: 'plugin-b', commands: ['b.md'], agents: [], skills: [], hooks: [], mcps: [] }
      ]
    };

    const selectedIds = new Set(['plugin-a:command:a.md']);

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins).toHaveLength(1);
    expect(result.plugins[0].name).toBe('plugin-a');
  });
});

describe('filterRegistry() - 3+ Plugins', () => {

  // T022-T025: Three or more plugins
  test('T022: 3 plugins with mixed selections', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        { name: 'a', commands: ['a.md'], agents: ['a.md'], skills: ['a'], hooks: [], mcps: [] },
        { name: 'b', commands: ['b.md'], agents: [], skills: [], hooks: [], mcps: [] },
        { name: 'c', agents: ['c.md'], skills: ['c'], commands: [], hooks: [], mcps: [] }
      ]
    };

    const selectedIds = new Set([
      'a:command:a.md', 'a:agent:a.md', 'a:skill:a', // Complete A
      'b:command:b.md', // Only command from B
      'c:agent:c.md', 'c:skill:c' // Agent + Skill from C
    ]);

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins).toHaveLength(3);
  });

  test('T025: 10 plugins performance test (< 50ms)', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: Array.from({ length: 10 }, (_, i) => ({
        name: `plugin-${i}`,
        commands: [`cmd${i}.md`],
        agents: [],
        skills: [],
        hooks: [],
        mcps: []
      }))
    };

    const selectedIds = new Set(
      Array.from({ length: 10 }, (_, i) => `plugin-${i}:command:cmd${i}.md`)
    );

    const start = Date.now();
    filterRegistry(registry, selectedIds);
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(50); // Performance requirement
  });
});

describe('filterRegistry() - Partial Selections', () => {

  // T026-T028: Partial selection within component type
  test('T026: Plugin has 10 COMMANDS → select only 2', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [{
        name: 'plugin',
        commands: Array.from({ length: 10 }, (_, i) => `cmd${i}.md`),
        agents: [],
        skills: [],
        hooks: [],
        mcps: []
      }]
    };

    const selectedIds = new Set(['plugin:command:cmd0.md', 'plugin:command:cmd1.md']);

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins[0].commands).toHaveLength(2);
    expect(result.plugins[0].commands).toEqual(['cmd0.md', 'cmd1.md']);
  });
});

describe('filterRegistry() - Hooks Special Cases', () => {

  // T029-T030: Hooks with array index handling
  test('T029: Multiple hooks same event (UserPromptSubmit:0, UserPromptSubmit:1)', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [{
        name: 'plugin',
        commands: [],
        agents: [],
        skills: [],
        hooks: [
          { event: 'UserPromptSubmit', command: '/cmd1' },
          { event: 'UserPromptSubmit', command: '/cmd2' }
        ],
        mcps: []
      }]
    };

    const selectedIds = new Set(['plugin:hook:UserPromptSubmit:0']);

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins[0].hooks).toHaveLength(1);
    expect(result.plugins[0].hooks[0].command).toBe('/cmd1');
  });
});

describe('filterRegistry() - Metadata Preservation', () => {

  // T031-T035: Metadata and schema preservation
  test('T031: Plugin with relative source path → preserved', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [{
        name: 'plugin',
        source: './relative/path',
        commands: ['cmd.md'],
        agents: [],
        skills: [],
        hooks: [],
        mcps: []
      }]
    };

    const result = filterRegistry(registry, new Set(['plugin:command:cmd.md']));

    expect(result.plugins[0].source).toBe('./relative/path');
  });

  test('T034: Registry with version "1.0" → active-config with version "1.0"', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: []
    };

    const result = filterRegistry(registry, new Set());

    expect(result.version).toBe('1.0');
  });
});

describe('filterRegistry() - Empty Arrays', () => {

  // T036-T037: Empty arrays edge cases
  test('T036: Plugin without COMMANDS in registry → commands: [] in output', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [{
        name: 'plugin',
        agents: ['agent.md'],
        skills: [],
        hooks: [],
        mcps: []
        // Note: commands field not present
      }]
    };

    const result = filterRegistry(registry, new Set(['plugin:agent:agent.md']));

    expect(result.plugins[0].commands).toEqual([]);
    expect(result.plugins[0].commands).not.toBeUndefined();
  });
});

describe('writeActiveConfig() - File Write Operations', () => {

  // T038-T042: File write operations
  test('T038: should create file with correct content', () => {
    const config: Registry = {
      version: '1.0',
      plugins: []
    };

    writeActiveConfig(config, 'test-output.json');

    expect(fs.existsSync('test-output.json')).toBe(true);
    const content = JSON.parse(fs.readFileSync('test-output.json', 'utf-8'));
    expect(content.version).toBe('1.0');

    // Cleanup
    fs.unlinkSync('test-output.json');
  });

  test('T039: should use atomic write pattern (temp file + rename)', () => {
    const config: Registry = { version: '1.0', plugins: [] };

    // Mock to verify temp file creation
    const originalWriteFileSync = fs.writeFileSync;
    let tempFileCreated = false;

    fs.writeFileSync = jest.fn((path, data) => {
      if (path.toString().includes('.tmp')) {
        tempFileCreated = true;
      }
      return originalWriteFileSync(path, data);
    });

    writeActiveConfig(config, 'test.json');

    expect(tempFileCreated).toBe(true);

    // Restore
    fs.writeFileSync = originalWriteFileSync;
  });

  test('T042: should never write to registry.json', () => {
    const config: Registry = { version: '1.0', plugins: [] };

    const writeSpy = jest.spyOn(fs, 'writeFileSync');

    writeActiveConfig(config, 'active-config.json');

    const writeCallPaths = writeSpy.mock.calls.map(call => call[0]);
    expect(writeCallPaths).not.toContain('registry.json');

    writeSpy.mockRestore();
  });
});
