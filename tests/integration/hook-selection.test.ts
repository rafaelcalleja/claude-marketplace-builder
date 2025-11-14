import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { writeFileSync, readFileSync, unlinkSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { Registry } from '../../src/lib/types';

/**
 * Integration test for hook selection workflow
 *
 * This test demonstrates the complete end-to-end flow of:
 * 1. Creating a registry with hooks
 * 2. Simulating hook selection via the TUI (using the filter function)
 * 3. Verifying the active-config.json is generated correctly
 */
describe('Hook Selection Integration', () => {
  const testDir = join(__dirname, '../fixtures/hook-selection-test');
  const registryPath = join(testDir, 'registry.json');
  const activeConfigPath = join(testDir, 'active-config.json');

  beforeEach(() => {
    // Create test directory
    if (!existsSync(testDir)) {
      mkdirSync(testDir, { recursive: true });
    }

    // Create test registry with multiple plugins and hooks
    const registry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'security-guidance',
          source: '/test/path/security',
          commands: ['commands/security-check.md'],
          agents: [],
          skills: [],
          hooks: [
            {
              id: 'security-guidance:PreToolUse:0',
              event: 'PreToolUse',
              config: {
                type: 'command',
                matcher: 'Edit',
                command: 'python hooks/check-edit.py'
              }
            },
            {
              id: 'security-guidance:PostToolUse:1',
              event: 'PostToolUse',
              config: {
                type: 'command',
                command: 'python hooks/log-usage.py'
              }
            }
          ],
          mcps: []
        },
        {
          name: 'output-style',
          source: '/test/path/output',
          commands: [],
          agents: [],
          skills: [],
          hooks: [
            {
              id: 'output-style:PreToolUse:0',
              event: 'PreToolUse',
              config: {
                type: 'command',
                matcher: 'Write',
                command: 'node hooks/format-output.js'
              }
            }
          ],
          mcps: []
        }
      ]
    };

    writeFileSync(registryPath, JSON.stringify(registry, null, 2));
  });

  afterEach(() => {
    // Cleanup
    if (existsSync(activeConfigPath)) unlinkSync(activeConfigPath);
    if (existsSync(registryPath)) unlinkSync(registryPath);
  });

  /**
   * Helper function to simulate the filter logic from select-blessed-v3.ts
   */
  function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
    const filtered: Registry = {
      version: registry.version,
      plugins: []
    };

    for (const plugin of registry.plugins) {
      const filteredPlugin = {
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
        hooks: plugin.hooks?.filter((hook) =>
          selectedIds.has(hook.id)
        ) || [],
        mcps: plugin.mcps?.filter(mcp =>
          selectedIds.has(mcp.id)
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

  it('should generate correct active-config when selecting only one hook', () => {
    // Given: A registry with multiple plugins and hooks
    const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as Registry;

    // When: User selects only one specific hook from the TUI
    const selectedIds = new Set(['security-guidance:PreToolUse:0']);
    const activeConfig = filterRegistry(registry, selectedIds);

    // Then: Active config should contain only that hook
    expect(activeConfig.plugins).toHaveLength(1);
    expect(activeConfig.plugins[0].name).toBe('security-guidance');
    expect(activeConfig.plugins[0].hooks).toHaveLength(1);
    expect(activeConfig.plugins[0].hooks?.[0]?.id).toBe('security-guidance:PreToolUse:0');
    expect(activeConfig.plugins[0].hooks?.[0]?.event).toBe('PreToolUse');
    expect(activeConfig.plugins[0].hooks?.[0]?.config.matcher).toBe('Edit');

    // No other components should be included
    expect(activeConfig.plugins[0].commands).toHaveLength(0);
    expect(activeConfig.plugins[0].mcps).toHaveLength(0);
  });

  it('should handle selection of hooks from multiple plugins', () => {
    const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as Registry;

    // Select hooks from both plugins
    const selectedIds = new Set([
      'security-guidance:PostToolUse:1',
      'output-style:PreToolUse:0'
    ]);
    const activeConfig = filterRegistry(registry, selectedIds);

    // Both plugins should be included
    expect(activeConfig.plugins).toHaveLength(2);

    // First plugin
    const securityPlugin = activeConfig.plugins.find(p => p.name === 'security-guidance');
    // expect(securityPlugin).toBeDefined(); - REDUNDANTE: toHaveLength ya verifica que existe
    expect(securityPlugin?.hooks).toHaveLength(1);
    expect(securityPlugin?.hooks?.[0]?.id).toBe('security-guidance:PostToolUse:1');

    // Second plugin
    const outputPlugin = activeConfig.plugins.find(p => p.name === 'output-style');
    // expect(outputPlugin).toBeDefined(); - REDUNDANTE: toHaveLength ya verifica que existe
    expect(outputPlugin?.hooks).toHaveLength(1);
    expect(outputPlugin?.hooks?.[0]?.id).toBe('output-style:PreToolUse:0');
  });

  it('should handle mixed selection of hooks and commands', () => {
    const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as Registry;

    // Select one hook and one command
    const selectedIds = new Set([
      'security-guidance:PreToolUse:0',
      'security-guidance:command:commands/security-check.md'
    ]);
    const activeConfig = filterRegistry(registry, selectedIds);

    expect(activeConfig.plugins).toHaveLength(1);
    expect(activeConfig.plugins[0].hooks).toHaveLength(1);
    expect(activeConfig.plugins[0].commands).toHaveLength(1);
    expect(activeConfig.plugins[0].commands?.[0]).toBe('commands/security-check.md');
  });

  it('should write valid active-config.json to disk', () => {
    const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as Registry;

    const selectedIds = new Set(['security-guidance:PreToolUse:0']);
    const activeConfig = filterRegistry(registry, selectedIds);

    // Write to disk
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Verify file was created and is valid JSON
    expect(existsSync(activeConfigPath)).toBe(true);

    const writtenConfig = JSON.parse(readFileSync(activeConfigPath, 'utf-8')) as Registry;
    expect(writtenConfig.plugins).toHaveLength(1);
    expect(writtenConfig.plugins[0].hooks).toHaveLength(1);
  });

  it('should preserve hook structure with id, event, and config', () => {
    const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as Registry;

    const selectedIds = new Set(['security-guidance:PreToolUse:0']);
    const activeConfig = filterRegistry(registry, selectedIds);

    const hook = activeConfig.plugins[0].hooks?.[0];
    // expect(hook).toBeDefined(); - REDUNDANTE: hook?.id ya verifica que existe

    // Verify complete hook structure
    expect(hook?.id).toBe('security-guidance:PreToolUse:0');
    expect(hook?.event).toBe('PreToolUse');
    // expect(hook?.config).toBeDefined(); - REDUNDANTE: hook?.config.type ya verifica que existe
    expect(hook?.config.type).toBe('command');
    expect(hook?.config.matcher).toBe('Edit');
    expect(hook?.config.command).toBe('python hooks/check-edit.py');
  });
});
