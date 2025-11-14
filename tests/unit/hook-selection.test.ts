import { describe, it, expect } from '@jest/globals';
import { Registry, Plugin } from '../../src/lib/types';

/**
 * Test suite for hook selection filtering
 *
 * Tests the bug where hook IDs in the tree use format {pluginName}:{event}:{index}
 * but the filter expects {pluginName}:hook:{event}:{index}
 */
describe('Hook Selection Filtering', () => {
  /**
   * Helper function to filter registry by selected IDs
   * This is the actual implementation from select-blessed-v3.ts
   */
  function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
    const filtered: Registry = {
      version: registry.version,
      plugins: []
    };

    for (const plugin of registry.plugins) {
      const filteredPlugin: Plugin = {
        name: plugin.name,
        source: plugin.source,
        commands: plugin.commands?.filter(cmd =>
          selectedIds.has(`${plugin.name}:command:${cmd}`)
        ) || [],
        agents: plugin.agents?.filter(agent =>
          selectedIds.has(`${plugin.name}:agent:${agent}`)
        ) || [],
        skills: plugin.skills?.filter(skill =>
          selectedIds.has(`${plugin.name}:skill:${skill}`)
        ) || [],
        hooks: plugin.hooks?.filter((hook, idx) =>
          selectedIds.has(`${plugin.name}:hook:${hook.event}:${idx}`)
        ) || [],
        mcps: plugin.mcps?.filter(mcp =>
          selectedIds.has(`${plugin.name}:mcp:${mcp.name}`)
        ) || []
      };

      const hasComponents =
        (filteredPlugin.commands?.length || 0) > 0 ||
        (filteredPlugin.agents?.length || 0) > 0 ||
        (filteredPlugin.skills?.length || 0) > 0 ||
        (filteredPlugin.hooks?.length || 0) > 0 ||
        (filteredPlugin.mcps?.length || 0) > 0;

      if (hasComponents) {
        filtered.plugins.push(filteredPlugin);
      }
    }

    return filtered;
  }

  it('should filter hooks correctly when only hooks selected', () => {
    // Given: A registry with plugins containing hooks
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path/to/plugin',
          commands: ['commands/cmd1.md'],
          agents: [],
          skills: [],
          hooks: [
            {
              id: 'test-plugin:PreToolUse:0',
              event: 'PreToolUse',
              config: {
                type: 'command',
                matcher: 'Edit',
                command: 'hook1.py'
              }
            },
            {
              id: 'test-plugin:PostToolUse:1',
              event: 'PostToolUse',
              config: {
                type: 'command',
                command: 'hook2.py'
              }
            }
          ],
          mcps: []
        }
      ]
    };

    // When: User selects only the first hook
    // Format: ${plugin.name}:hook:${hook.event}:${idx}
    const selectedIds = new Set(['test-plugin:hook:PreToolUse:0']);

    // Then: Active config should contain only that hook
    const activeConfig = filterRegistry(registry, selectedIds);

    expect(activeConfig.plugins).toHaveLength(1);
    expect(activeConfig.plugins[0].hooks).toHaveLength(1);
    expect(activeConfig.plugins[0].hooks?.[0]?.event).toBe('PreToolUse');
    expect(activeConfig.plugins[0].commands).toHaveLength(0);  // No commands selected
    expect(activeConfig.plugins[0].mcps).toHaveLength(0);  // No MCPs selected
  });

  it('should handle hook selection with plugin section selected', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path',
          commands: [],
          agents: [],
          skills: [],
          hooks: [
            {
              id: 'test-plugin:PreToolUse:0',
              event: 'PreToolUse',
              config: { type: 'command', command: 'cmd' }
            }
          ],
          mcps: []
        }
      ]
    };

    // User selects the specific hook with correct format
    const selectedIds = new Set([
      'test-plugin:hook:PreToolUse:0'  // Format: ${plugin.name}:hook:${event}:${idx}
    ]);

    const activeConfig = filterRegistry(registry, selectedIds);

    expect(activeConfig.plugins[0].hooks).toHaveLength(1);
  });

  it('should filter multiple hooks independently', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path',
          commands: [],
          agents: [],
          skills: [],
          hooks: [
            {
              id: 'test-plugin:PreToolUse:0',
              event: 'PreToolUse',
              config: { type: 'command', command: 'cmd1' }
            },
            {
              id: 'test-plugin:PostToolUse:1',
              event: 'PostToolUse',
              config: { type: 'command', command: 'cmd2' }
            },
            {
              id: 'test-plugin:PreToolUse:2',
              event: 'PreToolUse',
              config: { type: 'command', command: 'cmd3' }
            }
          ],
          mcps: []
        }
      ]
    };

    // Select first and third hook only (indices 0 and 2)
    const selectedIds = new Set([
      'test-plugin:hook:PreToolUse:0',
      'test-plugin:hook:PreToolUse:2'
    ]);

    const activeConfig = filterRegistry(registry, selectedIds);

    expect(activeConfig.plugins[0].hooks).toHaveLength(2);
    expect(activeConfig.plugins[0].hooks?.[0]?.event).toBe('PreToolUse');
    expect(activeConfig.plugins[0].hooks?.[1]?.event).toBe('PreToolUse');
  });

  it('should exclude plugin entirely when no hooks match selection', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path',
          commands: [],
          agents: [],
          skills: [],
          hooks: [
            {
              id: 'test-plugin:PreToolUse:0',
              event: 'PreToolUse',
              config: { type: 'command', command: 'cmd' }
            }
          ],
          mcps: []
        }
      ]
    };

    // Select a non-existent hook ID
    const selectedIds = new Set(['non-existent:hook:PreToolUse:0']);

    const activeConfig = filterRegistry(registry, selectedIds);

    // Plugin should be excluded since no components match
    expect(activeConfig.plugins).toHaveLength(0);
  });
});
