/**
 * Integration Tests: End-to-End Workflow
 *
 * Tests the complete curator workflow: discover → add → verify
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { discoverPlugins } from '../../src/commands/discover';
import { addPlugin } from '../../src/commands/add-plugin';
import { loadRegistry } from '../../src/lib/registry';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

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

describe('End-to-End Integration Tests', () => {
  let testDir: string;
  let pluginsDir: string;
  let registryPath: string;

  beforeEach(() => {
    // Create temporary test environment
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'e2e-test-' + timestamp);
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

  it('should complete full workflow: discover → add → verify', async () => {
    // Step 1: Create a plugin in a source directory
    const sourceDir = join(testDir, 'source-plugins', 'awesome-plugin');
    mkdirSync(join(sourceDir, 'commands'), { recursive: true });
    mkdirSync(join(sourceDir, 'agents'), { recursive: true });
    mkdirSync(join(sourceDir, 'skills', 'refactoring'), { recursive: true });
    writeFileSync(join(sourceDir, 'skills', 'refactoring', 'SKILL.md'), '# Refactoring');

    writeFileSync(join(sourceDir, 'commands', 'analyze.md'), '# Analyze');
    writeFileSync(join(sourceDir, 'commands', 'fix.md'), '# Fix');
    writeFileSync(join(sourceDir, 'agents', 'reviewer.md'), '# Reviewer');

    // Step 2: Discover the plugin
    const sourceParent = join(testDir, 'source-plugins');
    const discoveries = await discoverPlugins({ pluginDir: sourceParent });

    expect(discoveries).toHaveLength(1);
    expect(discoveries[0].plugin.name).toBe('awesome-plugin');
    expect(discoveries[0].plugin.commands).toHaveLength(2);

    // Step 3: Add plugin to registry
    await addPlugin({
      source: sourceDir,
      registryPath,
      skipPrompts: true
    });

    // Step 4: Verify registry was created correctly
    expect(existsSync(registryPath)).toBe(true);

    const registry = await loadRegistry(registryPath);
    expect(registry.version).toBe('1.0');
    expect(registry.plugins).toHaveLength(1);

    const plugin = registry.plugins[0];
    expect(plugin.name).toBe('awesome-plugin');
    expect(plugin.source).toBe(sourceDir);
    expect(plugin.commands).toHaveLength(2);
    expect(plugin.agents).toHaveLength(1);
    expect(plugin.skills).toHaveLength(1);
  });

  it('should handle multiple plugins end-to-end', async () => {
    const sourceDir = join(testDir, 'marketplace');

    // Create multiple plugins
    const plugins = [
      { name: 'code-tools', commands: ['lint', 'format'], agents: ['linter'] },
      { name: 'git-tools', commands: ['commit', 'push'], agents: [] },
      { name: 'test-tools', commands: [], agents: ['tester', 'mocker'] }
    ];

    for (const pluginDef of plugins) {
      const pluginPath = join(sourceDir, pluginDef.name);

      if (pluginDef.commands.length > 0) {
        mkdirSync(join(pluginPath, 'commands'), { recursive: true });
        for (const cmd of pluginDef.commands) {
          writeFileSync(join(pluginPath, 'commands', `${cmd}.md`), `# ${cmd}`);
        }
      }

      if (pluginDef.agents.length > 0) {
        mkdirSync(join(pluginPath, 'agents'), { recursive: true });
        for (const agent of pluginDef.agents) {
          writeFileSync(join(pluginPath, 'agents', `${agent}.md`), `# ${agent}`);
        }
      }
    }

    // Discover all plugins
    const discoveries = await discoverPlugins({ pluginDir: sourceDir });
    expect(discoveries).toHaveLength(3);

    // Add each plugin to registry
    for (const discovery of discoveries) {
      await addPlugin({
        source: discovery.plugin.source!,
        registryPath,
        skipPrompts: true
      });
    }

    // Verify final registry
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(3);

    const codeTools = registry.plugins.find(p => p.name === 'code-tools');
    expect(codeTools?.commands).toHaveLength(2);
    expect(codeTools?.agents).toHaveLength(1);

    const gitTools = registry.plugins.find(p => p.name === 'git-tools');
    expect(gitTools?.commands).toHaveLength(2);
    expect(gitTools?.agents).toHaveLength(0);

    const testTools = registry.plugins.find(p => p.name === 'test-tools');
    expect(testTools?.commands).toHaveLength(0);
    expect(testTools?.agents).toHaveLength(2);
  });

  it('should handle update workflow (discover → add → update)', async () => {
    const sourceDir = join(testDir, 'plugin-source', 'evolving-plugin');

    // Initial version
    mkdirSync(join(sourceDir, 'commands'), { recursive: true });
    writeFileSync(join(sourceDir, 'commands', 'v1.md'), '# V1 Command');

    // Add initial version
    await addPlugin({
      source: sourceDir,
      registryPath,
      skipPrompts: true
    });

    let registry = await loadRegistry(registryPath);
    expect(registry.plugins[0].commands).toHaveLength(1);

    // Update plugin (add more commands)
    writeFileSync(join(sourceDir, 'commands', 'v2.md'), '# V2 Command');
    mkdirSync(join(sourceDir, 'agents'), { recursive: true });
    writeFileSync(join(sourceDir, 'agents', 'helper.md'), '# Helper');

    // Discover updates
    const discoveries = await discoverPlugins({
      pluginDir: join(testDir, 'plugin-source')
    });
    expect(discoveries[0].plugin.commands).toHaveLength(2);
    expect(discoveries[0].plugin.agents).toHaveLength(1);

    // Add updated plugin (overwrite)
    await addPlugin({
      source: sourceDir,
      registryPath,
      onConflict: 'overwrite',
      skipPrompts: true
    });

    // Verify updates
    registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].commands).toHaveLength(2);
    expect(registry.plugins[0].agents).toHaveLength(1);
  });

  it('should handle realistic marketplace scenario', async () => {
    // Simulate adding plugins from a marketplace
    const marketplaceDir = join(testDir, 'marketplace');

    // Plugin 1: Full-featured plugin
    const plugin1 = join(marketplaceDir, 'superclaude');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    mkdirSync(join(plugin1, 'agents'), { recursive: true });
    mkdirSync(join(plugin1, 'skills', 'thinking'), { recursive: true });
    writeFileSync(join(plugin1, 'skills', 'thinking', 'SKILL.md'), '# Thinking');
    mkdirSync(join(plugin1, 'hooks'), { recursive: true });

    writeFileSync(join(plugin1, 'commands', 'analyze.md'), '# Analyze');
    writeFileSync(join(plugin1, 'commands', 'build.md'), '# Build');
    writeFileSync(join(plugin1, 'agents', 'expert.md'), '# Expert');

    const hooksData = {
      hooks: {
        UserPromptSubmit: [
          {
            matcher: '',
            hooks: [{ type: 'command', command: '/analyze' }]
          }
        ]
      }
    };
    writeFileSync(
      join(plugin1, 'hooks', 'hooks.json'),
      JSON.stringify(hooksData)
    );

    // Plugin 2: Simple plugin
    const plugin2 = join(marketplaceDir, 'simple-tools');
    mkdirSync(join(plugin2, 'commands'), { recursive: true });
    writeFileSync(join(plugin2, 'commands', 'help.md'), '# Help');

    // Plugin 3: Agent-only plugin
    const plugin3 = join(marketplaceDir, 'ai-agents');
    mkdirSync(join(plugin3, 'agents'), { recursive: true });
    writeFileSync(join(plugin3, 'agents', 'agent1.md'), '# Agent 1');
    writeFileSync(join(plugin3, 'agents', 'agent2.md'), '# Agent 2');
    writeFileSync(join(plugin3, 'agents', 'agent3.md'), '# Agent 3');

    // Discover all
    const discoveries = await discoverPlugins({ pluginDir: marketplaceDir });
    expect(discoveries).toHaveLength(3);

    // Add all plugins
    for (const discovery of discoveries) {
      await addPlugin({
        source: discovery.plugin.source!,
        registryPath,
        skipPrompts: true
      });
    }

    // Verify comprehensive registry
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(3);

    // Count total components
    let totalCommands = 0;
    let totalAgents = 0;
    let totalSkills = 0;
    let totalHooks = 0;

    for (const plugin of registry.plugins) {
      totalCommands += plugin.commands?.length || 0;
      totalAgents += plugin.agents?.length || 0;
      totalSkills += plugin.skills?.length || 0;
      totalHooks += plugin.hooks?.length || 0;
    }

    expect(totalCommands).toBe(3); // analyze, build, help
    expect(totalAgents).toBe(4); // expert, agent1, agent2, agent3
    expect(totalSkills).toBe(1); // thinking
    expect(totalHooks).toBe(1); // UserPromptSubmit hook
  });

  it('should maintain data integrity across operations', async () => {
    const sourceDir = join(testDir, 'plugins-source');

    // Add first plugin
    const plugin1 = join(sourceDir, 'plugin-1');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    writeFileSync(join(plugin1, 'commands', 'test.md'), '# Test');

    await addPlugin({
      source: plugin1,
      registryPath,
      skipPrompts: true
    });

    // Verify
    let registry = await loadRegistry(registryPath);
    const originalVersion = registry.version;
    const originalPlugin = JSON.stringify(registry.plugins[0]);

    // Add second plugin
    const plugin2 = join(sourceDir, 'plugin-2');
    mkdirSync(join(plugin2, 'agents'), { recursive: true });
    writeFileSync(join(plugin2, 'agents', 'test.md'), '# Test');

    await addPlugin({
      source: plugin2,
      registryPath,
      skipPrompts: true
    });

    // Verify data integrity
    registry = await loadRegistry(registryPath);

    // Version should not change
    expect(registry.version).toBe(originalVersion);

    // First plugin should be unchanged
    expect(JSON.stringify(registry.plugins[0])).toBe(originalPlugin);

    // Second plugin should be added
    expect(registry.plugins).toHaveLength(2);
    expect(registry.plugins[1].name).toBe('plugin-2');
  });
});
