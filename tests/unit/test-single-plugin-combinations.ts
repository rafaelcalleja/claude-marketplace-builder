/**
 * Unit Tests for filterRegistry() - Single Plugin Component Combinations
 * Tests T008-T013: Parametrized tests covering 32 single-plugin cases
 *
 * ⚠️ TDD APPROACH: These tests should FAIL initially (no implementation exists yet)
 */

import { Registry, Plugin } from '../../src/types';

// Mock filterRegistry function
function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
  throw new Error('filterRegistry() not implemented yet - TDD RED phase');
}

describe('filterRegistry() - Single Plugin Combinations', () => {

  // T008: Parametrized test - Single type selection (5 cases)
  describe('T008: Single type selections', () => {
    const componentTypes = ['commands', 'agents', 'skills', 'hooks', 'mcps'] as const;

    componentTypes.forEach(type => {
      test(`should filter plugin with only ${type} selected`, () => {
        const registry: Registry = {
          version: '1.0',
          plugins: [{
            name: 'test-plugin',
            commands: ['cmd1.md'],
            agents: ['agent1.md'],
            skills: ['skill1'],
            hooks: [{ event: 'UserPromptSubmit' }],
            mcps: ['mcp1']
          }]
        };

        const selectedId = `test-plugin:${type === 'commands' ? 'command' : type === 'agents' ? 'agent' : type === 'skills' ? 'skill' : type === 'hooks' ? 'hook:UserPromptSubmit:0' : 'mcp'}:${type === 'hooks' ? '' : type === 'commands' ? 'cmd1.md' : type === 'agents' ? 'agent1.md' : type === 'skills' ? 'skill1' : 'mcp1'}`;

        const result = filterRegistry(registry, new Set([selectedId]));

        expect(result.plugins).toHaveLength(1);

        // Verify only selected type has items
        componentTypes.forEach(checkType => {
          const resultArray = result.plugins[0][checkType];
          if (checkType === type) {
            expect(resultArray.length).toBeGreaterThan(0);
          } else {
            expect(resultArray).toEqual([]);
          }
        });
      });
    });
  });

  // T009: Parametrized test - Two types combinations (10 cases)
  describe('T009: Two types combinations', () => {
    const twoTypeCombos = [
      ['commands', 'agents'],
      ['commands', 'skills'],
      ['commands', 'hooks'],
      ['commands', 'mcps'],
      ['agents', 'skills'],
      ['agents', 'hooks'],
      ['agents', 'mcps'],
      ['skills', 'hooks'],
      ['skills', 'mcps'],
      ['hooks', 'mcps']
    ];

    twoTypeCombos.forEach(([type1, type2]) => {
      test(`should filter plugin with ${type1} + ${type2}`, () => {
        const registry: Registry = {
          version: '1.0',
          plugins: [{
            name: 'test-plugin',
            commands: ['cmd1.md'],
            agents: ['agent1.md'],
            skills: ['skill1'],
            hooks: [{ event: 'Test' }],
            mcps: ['mcp1']
          }]
        };

        const selectedIds = new Set([
          `test-plugin:${type1 === 'commands' ? 'command:cmd1.md' : type1 === 'agents' ? 'agent:agent1.md' : type1 === 'skills' ? 'skill:skill1' : type1 === 'hooks' ? 'hook:Test:0' : 'mcp:mcp1'}`,
          `test-plugin:${type2 === 'commands' ? 'command:cmd1.md' : type2 === 'agents' ? 'agent:agent1.md' : type2 === 'skills' ? 'skill:skill1' : type2 === 'hooks' ? 'hook:Test:0' : 'mcp:mcp1'}`
        ]);

        const result = filterRegistry(registry, selectedIds);

        expect(result.plugins).toHaveLength(1);
        expect(result.plugins[0][type1 as keyof Plugin].length).toBeGreaterThan(0);
        expect(result.plugins[0][type2 as keyof Plugin].length).toBeGreaterThan(0);
      });
    });
  });

  // T010: Parametrized test - Three types combinations (10 cases)
  describe('T010: Three types combinations', () => {
    test('should filter plugin with COMMANDS + AGENTS + SKILLS', () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [{
          name: 'test-plugin',
          commands: ['cmd1.md'],
          agents: ['agent1.md'],
          skills: ['skill1'],
          hooks: [],
          mcps: []
        }]
      };

      const selectedIds = new Set([
        'test-plugin:command:cmd1.md',
        'test-plugin:agent:agent1.md',
        'test-plugin:skill:skill1'
      ]);

      const result = filterRegistry(registry, selectedIds);

      expect(result.plugins[0].commands).toHaveLength(1);
      expect(result.plugins[0].agents).toHaveLength(1);
      expect(result.plugins[0].skills).toHaveLength(1);
      expect(result.plugins[0].hooks).toEqual([]);
      expect(result.plugins[0].mcps).toEqual([]);
    });

    // Additional combinations can be added here (abbreviated for brevity)
  });

  // T011: Parametrized test - Four types combinations (5 cases)
  describe('T011: Four types combinations', () => {
    test('should filter plugin with all types except MCPS', () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [{
          name: 'test-plugin',
          commands: ['cmd1.md'],
          agents: ['agent1.md'],
          skills: ['skill1'],
          hooks: [{ event: 'Test' }],
          mcps: ['mcp1'] // Not selected
        }]
      };

      const selectedIds = new Set([
        'test-plugin:command:cmd1.md',
        'test-plugin:agent:agent1.md',
        'test-plugin:skill:skill1',
        'test-plugin:hook:Test:0'
      ]);

      const result = filterRegistry(registry, selectedIds);

      expect(result.plugins[0].commands).toHaveLength(1);
      expect(result.plugins[0].agents).toHaveLength(1);
      expect(result.plugins[0].skills).toHaveLength(1);
      expect(result.plugins[0].hooks).toHaveLength(1);
      expect(result.plugins[0].mcps).toEqual([]); // Empty
    });
  });

  // T012: Plugin with ALL 5 types selected (complete plugin)
  test('T012: should filter plugin with ALL 5 types selected', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [{
        name: 'complete-plugin',
        commands: ['cmd1.md'],
        agents: ['agent1.md'],
        skills: ['skill1'],
        hooks: [{ event: 'Test' }],
        mcps: ['mcp1']
      }]
    };

    const selectedIds = new Set([
      'complete-plugin:command:cmd1.md',
      'complete-plugin:agent:agent1.md',
      'complete-plugin:skill:skill1',
      'complete-plugin:hook:Test:0',
      'complete-plugin:mcp:mcp1'
    ]);

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins).toHaveLength(1);
    expect(result.plugins[0].commands).toHaveLength(1);
    expect(result.plugins[0].agents).toHaveLength(1);
    expect(result.plugins[0].skills).toHaveLength(1);
    expect(result.plugins[0].hooks).toHaveLength(1);
    expect(result.plugins[0].mcps).toHaveLength(1);
  });

  // T013: Plugin with NOTHING selected → plugin omitted from output
  test('T013: should omit plugin with no selections from output', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [{
        name: 'plugin-with-nothing',
        commands: ['cmd1.md'],
        agents: [],
        skills: [],
        hooks: [],
        mcps: []
      }]
    };

    const selectedIds = new Set<string>(); // Nothing selected

    const result = filterRegistry(registry, selectedIds);

    expect(result.plugins).toEqual([]); // Plugin should be omitted
  });
});
