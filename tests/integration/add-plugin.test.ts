/**
 * Integration Tests: Add-Plugin Workflow
 *
 * Tests the complete add-plugin workflow with real filesystem operations.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { addPlugin } from '../../src/commands/add-plugin';
import { loadRegistry } from '../../src/lib/registry';
import { existsSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import type { SimpleGit } from 'simple-git';

// Mock chalk to avoid ESM issues
jest.mock('chalk', () => {
  const chalkMock = {
    blue: jest.fn((str: string) => str),
    green: jest.fn((str: string) => str),
    cyan: jest.fn((str: string) => str),
    yellow: jest.fn((str: string) => str),
    red: jest.fn((str: string) => str),
  };
  return { default: chalkMock, ...chalkMock };
});

// Mock simple-git for integration tests
jest.mock('simple-git');
import simpleGit from 'simple-git';
const mockSimpleGit = simpleGit as unknown as jest.MockedFunction<typeof simpleGit>;

describe('Add-Plugin Integration Tests', () => {
  let testDir: string;
  let pluginsDir: string;
  let registryPath: string;

  beforeEach(() => {
    // Create temporary test environment
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'add-plugin-integration-' + timestamp);
    pluginsDir = join(testDir, 'plugins');
    registryPath = join(testDir, 'registry.json');
    mkdirSync(pluginsDir, { recursive: true });

    // Suppress console output
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    // Cleanup
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  it('should add a local plugin and create registry from scratch', async () => {
    // Create a local plugin
    const localPluginDir = join(testDir, 'local-plugins');
    const pluginPath = join(localPluginDir, 'my-plugin');
    mkdirSync(join(pluginPath, 'commands'), { recursive: true });
    mkdirSync(join(pluginPath, 'agents'), { recursive: true });

    writeFileSync(join(pluginPath, 'commands', 'test.md'), '# Test Command');
    writeFileSync(join(pluginPath, 'agents', 'helper.md'), '# Helper Agent');

    // Add plugin (registry doesn't exist yet)
    await addPlugin({
      source: pluginPath,
      registryPath,
      skipPrompts: true
    });

    // Verify registry was created
    expect(existsSync(registryPath)).toBe(true);

    // Load and verify registry
    const registry = await loadRegistry(registryPath);
    expect(registry.version).toBe('1.0');
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].name).toBe('my-plugin');
    expect(registry.plugins[0].commands).toHaveLength(1);
    expect(registry.plugins[0].agents).toHaveLength(1);
  });

  it('should add multiple plugins sequentially', async () => {
    const localPluginsDir = join(testDir, 'local-plugins');

    // Create first plugin
    const plugin1 = join(localPluginsDir, 'plugin-1');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    writeFileSync(join(plugin1, 'commands', 'cmd1.md'), '# Command 1');

    // Create second plugin
    const plugin2 = join(localPluginsDir, 'plugin-2');
    mkdirSync(join(plugin2, 'agents'), { recursive: true });
    writeFileSync(join(plugin2, 'agents', 'agent2.md'), '# Agent 2');

    // Add first plugin
    await addPlugin({
      source: plugin1,
      registryPath,
      skipPrompts: true
    });

    // Add second plugin
    await addPlugin({
      source: plugin2,
      registryPath,
      skipPrompts: true
    });

    // Verify both plugins in registry
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(2);
    expect(registry.plugins[0].name).toBe('plugin-1');
    expect(registry.plugins[1].name).toBe('plugin-2');
  });

  it('should handle conflict (same name+source) with skip strategy', async () => {
    const localPluginsDir = join(testDir, 'local-plugins');

    // Create plugin
    const pluginPath = join(localPluginsDir, 'my-plugin');
    mkdirSync(join(pluginPath, 'commands'), { recursive: true });
    writeFileSync(join(pluginPath, 'commands', 'old.md'), '# Old Command');

    // Add plugin first time
    await addPlugin({
      source: pluginPath,
      registryPath,
      skipPrompts: true
    });

    // Modify plugin content (add new command)
    writeFileSync(join(pluginPath, 'commands', 'new.md'), '# New Command');

    // Try to add same plugin again with skip strategy
    await addPlugin({
      source: pluginPath,
      registryPath,
      onConflict: 'skip',
      skipPrompts: true
    });

    // Verify original plugin is kept (not re-discovered)
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].commands).toContain('commands/old.md');
    expect(registry.plugins[0].commands).not.toContain('commands/new.md');
  });

  it('should handle conflict (same name+source) with overwrite strategy', async () => {
    const localPluginsDir = join(testDir, 'local-plugins');

    // Create plugin
    const pluginPath = join(localPluginsDir, 'my-plugin');
    mkdirSync(join(pluginPath, 'commands'), { recursive: true });
    writeFileSync(join(pluginPath, 'commands', 'old.md'), '# Old Command');

    // Add plugin first time
    await addPlugin({
      source: pluginPath,
      registryPath,
      skipPrompts: true
    });

    // Modify plugin content (add agent)
    mkdirSync(join(pluginPath, 'agents'), { recursive: true });
    writeFileSync(join(pluginPath, 'agents', 'new.md'), '# New Agent');
    writeFileSync(join(pluginPath, 'commands', 'new.md'), '# New Command');

    // Try to add same plugin again with overwrite strategy
    await addPlugin({
      source: pluginPath,
      registryPath,
      onConflict: 'overwrite',
      skipPrompts: true
    });

    // Verify plugin was overwritten with newly discovered content
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].commands).toContain('commands/old.md');
    expect(registry.plugins[0].commands).toContain('commands/new.md');
    expect(registry.plugins[0].agents).toHaveLength(1);
    expect(registry.plugins[0].agents).toContain('agents/new.md');
  });

  it('should allow same-named plugins from different sources', async () => {
    const localPluginsDir = join(testDir, 'local-plugins');

    // Create two plugins with same name but different sources
    const plugin1 = join(localPluginsDir, 'source-a', 'shared-name');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    writeFileSync(join(plugin1, 'commands', 'cmd-a.md'), '# Command A');

    const plugin2 = join(localPluginsDir, 'source-b', 'shared-name');
    mkdirSync(join(plugin2, 'commands'), { recursive: true });
    writeFileSync(join(plugin2, 'commands', 'cmd-b.md'), '# Command B');

    // Add both plugins
    await addPlugin({
      source: plugin1,
      registryPath,
      skipPrompts: true
    });

    await addPlugin({
      source: plugin2,
      registryPath,
      skipPrompts: true
    });

    // Both should coexist (different sources)
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(2);
    expect(registry.plugins[0].name).toBe('shared-name');
    expect(registry.plugins[1].name).toBe('shared-name');
    expect(registry.plugins[0].source).not.toBe(registry.plugins[1].source);
  });

  it('should add plugin from mocked git URL', async () => {
    // Mock git clone
    const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
      .mockImplementation(async (_repo: string, localPath: string) => {
        // Simulate git clone by creating plugin structure
        mkdirSync(join(localPath, 'commands'), { recursive: true });
        mkdirSync(join(localPath, 'skills', 'skill1'), { recursive: true });
        writeFileSync(join(localPath, 'skills', 'skill1', 'SKILL.md'), '# Skill 1');
        writeFileSync(join(localPath, 'commands', 'git-cmd.md'), '# Git Command');
      });

    mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

    // Add plugin from git URL
    await addPlugin({
      source: 'https://github.com/user/test-plugin.git',
      pluginDir: pluginsDir,
      registryPath,
      skipPrompts: true
    });

    // Verify clone was called
    expect(mockClone).toHaveBeenCalled();

    // Verify plugin was added to registry
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].name).toBe('test-plugin');
    expect(registry.plugins[0].commands).toHaveLength(1);
    expect(registry.plugins[0].skills).toHaveLength(1);
  });

  it('should preserve registry formatting and structure', async () => {
    const localPluginsDir = join(testDir, 'local-plugins');

    // Create plugin
    const pluginPath = join(localPluginsDir, 'format-test');
    mkdirSync(join(pluginPath, 'commands'), { recursive: true });
    writeFileSync(join(pluginPath, 'commands', 'test.md'), '# Test');

    // Add plugin
    await addPlugin({
      source: pluginPath,
      registryPath,
      skipPrompts: true
    });

    // Read registry file directly
    const registryContent = readFileSync(registryPath, 'utf-8');
    const parsed = JSON.parse(registryContent);

    // Verify structure
    expect(parsed).toHaveProperty('version');
    expect(parsed).toHaveProperty('plugins');
    expect(Array.isArray(parsed.plugins)).toBe(true);

    // Verify formatting (should be pretty-printed)
    expect(registryContent).toContain('\n');
    expect(registryContent).toMatch(/  "version"/); // 2-space indentation
  });

  it('should handle complex plugin with all component types', async () => {
    const localPluginsDir = join(testDir, 'local-plugins');
    const pluginPath = join(localPluginsDir, 'complex-plugin');

    // Create comprehensive plugin structure
    mkdirSync(join(pluginPath, 'commands', 'subdir'), { recursive: true });
    mkdirSync(join(pluginPath, 'agents'), { recursive: true });
    mkdirSync(join(pluginPath, 'skills', 'skill1'), { recursive: true });
    writeFileSync(join(pluginPath, 'skills', 'skill1', 'SKILL.md'), '# Skill 1');
    mkdirSync(join(pluginPath, 'skills', 'skill2'), { recursive: true });
    writeFileSync(join(pluginPath, 'skills', 'skill2', 'SKILL.md'), '# Skill 2');
    mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

    writeFileSync(join(pluginPath, 'commands', 'cmd1.md'), '# Cmd 1');
    writeFileSync(join(pluginPath, 'commands', 'subdir', 'cmd2.md'), '# Cmd 2');
    writeFileSync(join(pluginPath, 'agents', 'agent1.md'), '# Agent 1');

    const hooksData = {
      hooks: {
        Event1: [
          {
            matcher: '',
            hooks: [{ type: 'command', command: '/cmd1' }]
          }
        ],
        Event2: [
          {
            matcher: '',
            hooks: [{ type: 'command', command: '/cmd2' }]
          }
        ]
      }
    };
    writeFileSync(
      join(pluginPath, 'hooks', 'hooks.json'),
      JSON.stringify(hooksData)
    );

    const mcpConfig = {
      mcpServers: {
        'server1': {},
        'server2': {},
        'server3': {}
      }
    };
    writeFileSync(
      join(pluginPath, '.mcp.json'),
      JSON.stringify(mcpConfig)
    );

    // Add plugin
    await addPlugin({
      source: pluginPath,
      registryPath,
      skipPrompts: true
    });

    // Verify all components were discovered and added
    const registry = await loadRegistry(registryPath);
    const plugin = registry.plugins[0];

    expect(plugin.commands).toHaveLength(2);
    expect(plugin.agents).toHaveLength(1);
    expect(plugin.skills).toHaveLength(2);
    expect(plugin.hooks).toHaveLength(2);
    expect(plugin.mcps).toHaveLength(3);
  });
});
