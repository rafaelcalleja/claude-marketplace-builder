import { describe, it, expect } from '@jest/globals';
import { Registry } from '../../src/lib/types';
import { filterRegistry } from '../../src/lib/registry';

/**
 * Test suite for MCP selection filtering
 * Ensures MCPs are correctly filtered when selected in the TUI
 */
describe('MCP Selection Filtering', () => {
  it('should filter MCPs correctly when selected', () => {
    // Given: A registry with a plugin containing MCPs
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path/to/plugin',
          commands: [],
          agents: [],
          skills: [],
          hooks: [],
          mcps: [
            {
              id: 'test-plugin:context7',
              name: 'context7',
              config: {
                command: 'npx',
                args: ['-y', '@upstash/context7-mcp@latest']
              }
            },
            {
              id: 'test-plugin:filesystem',
              name: 'filesystem',
              config: {
                command: 'npx',
                args: ['-y', '@modelcontextprotocol/server-filesystem']
              }
            }
          ]
        }
      ]
    };

    // When: User selects only the first MCP
    // Format: ${plugin.name}:mcp:${mcp.name}
    const selectedIds = new Set(['test-plugin:mcp:context7']);

    // Then: Active config should contain only that MCP
    const activeConfig = filterRegistry(registry, selectedIds);

    expect(activeConfig.plugins).toHaveLength(1);
    expect(activeConfig.plugins[0].mcps).toHaveLength(1);
    expect(activeConfig.plugins[0].mcps![0].name).toBe('context7');
    expect(activeConfig.plugins[0].commands).toHaveLength(0);
    expect(activeConfig.plugins[0].hooks).toHaveLength(0);
  });

  it('should filter multiple MCPs independently', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path',
          commands: [],
          agents: [],
          skills: [],
          hooks: [],
          mcps: [
            {
              id: 'test-plugin:mcp1',
              name: 'mcp1',
              config: { command: 'cmd1' }
            },
            {
              id: 'test-plugin:mcp2',
              name: 'mcp2',
              config: { command: 'cmd2' }
            },
            {
              id: 'test-plugin:mcp3',
              name: 'mcp3',
              config: { command: 'cmd3' }
            }
          ]
        }
      ]
    };

    // Select first and third MCP only
    const selectedIds = new Set([
      'test-plugin:mcp:mcp1',
      'test-plugin:mcp:mcp3'
    ]);

    const activeConfig = filterRegistry(registry, selectedIds);

    expect(activeConfig.plugins[0].mcps).toHaveLength(2);
    expect(activeConfig.plugins[0].mcps![0].name).toBe('mcp1');
    expect(activeConfig.plugins[0].mcps![1].name).toBe('mcp3');
  });

  it('should exclude plugin when no MCPs match selection', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path',
          commands: [],
          agents: [],
          skills: [],
          hooks: [],
          mcps: [
            {
              id: 'test-plugin:mcp1',
              name: 'mcp1',
              config: { command: 'cmd' }
            }
          ]
        }
      ]
    };

    // Select a non-existent MCP
    const selectedIds = new Set(['non-existent:mcp:mcp1']);

    const activeConfig = filterRegistry(registry, selectedIds);

    // Plugin should be excluded since no components match
    expect(activeConfig.plugins).toHaveLength(0);
  });

  it('should handle MCP selection with mixed component types', () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: '/path',
          commands: ['commands/cmd1.md'],
          agents: [],
          skills: [],
          hooks: [],
          mcps: [
            {
              id: 'test-plugin:mcp1',
              name: 'mcp1',
              config: { command: 'cmd' }
            }
          ]
        }
      ]
    };

    // Select both command and MCP
    const selectedIds = new Set([
      'test-plugin:command:commands/cmd1.md',
      'test-plugin:mcp:mcp1'
    ]);

    const activeConfig = filterRegistry(registry, selectedIds);

    expect(activeConfig.plugins[0].commands).toHaveLength(1);
    expect(activeConfig.plugins[0].mcps).toHaveLength(1);
    expect(activeConfig.plugins[0].mcps![0].name).toBe('mcp1');
  });
});
