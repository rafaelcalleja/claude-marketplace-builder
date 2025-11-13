/**
 * Unit tests for matcher grouping algorithm
 * CRITICAL CORRECTNESS REQUIREMENT
 */

import type { Plugin } from '../../src/lib/types';

// Mock chalk before importing apply
jest.mock('chalk', () => ({
  default: {
    blue: (str: string) => str,
    green: (str: string) => str,
    yellow: (str: string) => str,
  },
  blue: (str: string) => str,
  green: (str: string) => str,
  yellow: (str: string) => str,
}));

import { mergeHooks } from '../../src/commands/apply';

describe('Matcher Grouping Algorithm', () => {
  it('should group hooks with same (event, matcher)', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        { id: 'test:SessionStart:0', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd1' }},
        { id: 'test:SessionStart:1', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd2' }}
      ]
    }];

    const result = mergeHooks(plugins);

    expect(result.hooks.SessionStart).toHaveLength(1);
    expect(result.hooks.SessionStart[0].hooks).toHaveLength(2);
    expect(result.hooks.SessionStart[0].matcher).toBe('Edit');
    expect(result.hooks.SessionStart[0].hooks[0].command).toBe('cmd1');
    expect(result.hooks.SessionStart[0].hooks[1].command).toBe('cmd2');
  });

  it('should separate hooks with different matchers', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        { id: 'test:SessionStart:0', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd1' }},
        { id: 'test:SessionStart:1', event: 'SessionStart', config: { type: 'command', matcher: 'Write', command: 'cmd2' }}
      ]
    }];

    const result = mergeHooks(plugins);

    expect(result.hooks.SessionStart).toHaveLength(2);

    // Find Edit matcher
    const editMatcher = result.hooks.SessionStart.find((m: any) => m.matcher === 'Edit');
    expect(editMatcher).toBeDefined();
    expect(editMatcher.hooks).toHaveLength(1);
    expect(editMatcher.hooks[0].command).toBe('cmd1');

    // Find Write matcher
    const writeMatcher = result.hooks.SessionStart.find((m: any) => m.matcher === 'Write');
    expect(writeMatcher).toBeDefined();
    expect(writeMatcher.hooks).toHaveLength(1);
    expect(writeMatcher.hooks[0].command).toBe('cmd2');
  });

  it('should normalize undefined matcher to empty string', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        { id: 'test:SessionStart:0', event: 'SessionStart', config: { type: 'command', command: 'cmd1' }},
        { id: 'test:SessionStart:1', event: 'SessionStart', config: { type: 'command', matcher: '', command: 'cmd2' }}
      ]
    }];

    const result = mergeHooks(plugins);

    // Should be grouped together (both normalized to '')
    expect(result.hooks.SessionStart).toHaveLength(1);
    expect(result.hooks.SessionStart[0].hooks).toHaveLength(2);
    // When matcher is empty, it should not be included in output
    expect(result.hooks.SessionStart[0].matcher).toBeUndefined();
  });

  it('should group hooks from different plugins with same (event, matcher)', () => {
    const plugins: Plugin[] = [
      {
        name: 'plugin1',
        source: '/plugin1',
        hooks: [
          { id: 'plugin1:SessionStart:0', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd1' }}
        ]
      },
      {
        name: 'plugin2',
        source: '/plugin2',
        hooks: [
          { id: 'plugin2:SessionStart:0', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd2' }}
        ]
      }
    ];

    const result = mergeHooks(plugins);

    expect(result.hooks.SessionStart).toHaveLength(1);
    expect(result.hooks.SessionStart[0].hooks).toHaveLength(2);
    expect(result.hooks.SessionStart[0].matcher).toBe('Edit');
    expect(result.hooks.SessionStart[0].hooks[0].command).toBe('cmd1');
    expect(result.hooks.SessionStart[0].hooks[1].command).toBe('cmd2');
  });

  it('should preserve extra fields from config', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        {
          id: 'test:SessionStart:0',
          event: 'SessionStart',
          config: {
            type: 'command',
            matcher: 'Edit',
            command: 'cmd1',
            timeout: 5000,
            customField: 'value'
          }
        }
      ]
    }];

    const result = mergeHooks(plugins);

    expect(result.hooks.SessionStart[0].hooks[0].timeout).toBe(5000);
    expect(result.hooks.SessionStart[0].hooks[0].customField).toBe('value');
  });

  it('should handle multiple events correctly', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        { id: 'test:SessionStart:0', event: 'SessionStart', config: { type: 'command', command: 'cmd1' }},
        { id: 'test:PreToolUse:1', event: 'PreToolUse', config: { type: 'command', matcher: 'Edit', command: 'cmd2' }}
      ]
    }];

    const result = mergeHooks(plugins);

    expect(Object.keys(result.hooks)).toHaveLength(2);
    expect(result.hooks.SessionStart).toBeDefined();
    expect(result.hooks.PreToolUse).toBeDefined();
  });

  it('should handle complex multi-plugin scenario', () => {
    // T034-T035: Test case for empty string vs undefined normalization + multi-plugin grouping
    const plugins: Plugin[] = [
      {
        name: 'plugin1',
        source: '/plugin1',
        hooks: [
          { id: 'plugin1:PreToolUse:0', event: 'PreToolUse', config: { type: 'command', matcher: 'Edit|Write', command: 'security-check' }},
          { id: 'plugin1:PreToolUse:1', event: 'PreToolUse', config: { type: 'command', matcher: 'Edit|Write', command: 'lint-check' }},
          { id: 'plugin1:SessionStart:0', event: 'SessionStart', config: { type: 'command', command: 'init-session' }}
        ]
      },
      {
        name: 'plugin2',
        source: '/plugin2',
        hooks: [
          { id: 'plugin2:PreToolUse:0', event: 'PreToolUse', config: { type: 'command', matcher: 'Edit|Write', command: 'format-check' }},
          { id: 'plugin2:SessionStart:0', event: 'SessionStart', config: { type: 'command', matcher: '', command: 'setup-env' }}
        ]
      }
    ];

    const result = mergeHooks(plugins);

    // PreToolUse: Should have 1 entry (all 3 hooks with same matcher)
    expect(result.hooks.PreToolUse).toHaveLength(1);
    expect(result.hooks.PreToolUse[0].matcher).toBe('Edit|Write');
    expect(result.hooks.PreToolUse[0].hooks).toHaveLength(3);

    // SessionStart: Should have 1 entry (both undefined/empty normalized to '')
    expect(result.hooks.SessionStart).toHaveLength(1);
    expect(result.hooks.SessionStart[0].matcher).toBeUndefined();
    expect(result.hooks.SessionStart[0].hooks).toHaveLength(2);
  });
});
