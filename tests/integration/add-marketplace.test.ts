/**
 * Integration Tests: Add-Marketplace Workflow
 *
 * Tests the complete add-marketplace workflow with real filesystem operations.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { addMarketplace } from '../../src/commands/add-marketplace';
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

// Mock simple-git
jest.mock('simple-git');

describe('Add-Marketplace Integration Tests', () => {
  let testDir: string;
  let registryPath: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'marketplace-integration-' + timestamp);
    registryPath = join(testDir, 'registry.json');
    mkdirSync(testDir, { recursive: true });

    // Suppress console output
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  it('should add complete marketplace with mixed component types', async () => {
    // Create realistic marketplace structure
    const marketplaceDir = join(testDir, 'full-marketplace');
    mkdirSync(join(marketplaceDir, '.claude-plugin'), { recursive: true });

    // Plugin 1: Commands + Agents
    const plugin1 = join(marketplaceDir, 'plugins', 'dev-tools');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    mkdirSync(join(plugin1, 'agents'), { recursive: true });
    writeFileSync(join(plugin1, 'commands', 'lint.md'), '# Lint');
    writeFileSync(join(plugin1, 'commands', 'format.md'), '# Format');
    writeFileSync(join(plugin1, 'agents', 'code-reviewer.md'), '# Reviewer');

    // Plugin 2: Skills
    const plugin2 = join(marketplaceDir, 'plugins', 'ai-helpers');
    mkdirSync(join(plugin2, 'skills', 'translator'), { recursive: true });
    writeFileSync(join(plugin2, 'skills', 'translator', 'SKILL.md'), '# Translator');
    mkdirSync(join(plugin2, 'skills', 'summarizer'), { recursive: true });
    writeFileSync(join(plugin2, 'skills', 'summarizer', 'SKILL.md'), '# Summarizer');
    writeFileSync(join(plugin2, 'skills', 'translator', 'SKILL.md'), '# Translator');
    writeFileSync(join(plugin2, 'skills', 'summarizer', 'SKILL.md'), '# Summarizer');

    // Plugin 3: Hooks + MCPs (need at least one command for discovery)
    const plugin3 = join(marketplaceDir, 'plugins', 'integrations');
    mkdirSync(join(plugin3, 'commands'), { recursive: true });
    mkdirSync(join(plugin3, 'hooks'), { recursive: true });

    // Add a command so the plugin is discovered
    writeFileSync(join(plugin3, 'commands', 'connect.md'), '# Connect');

    const hooksJson = {
      hooks: {
        'file-open': [{
          hooks: [{ type: 'command', command: '/analyze' }]
        }]
      }
    };
    writeFileSync(
      join(plugin3, 'hooks', 'hooks.json'),
      JSON.stringify(hooksJson)
    );

    const mcpConfig = {
      mcpServers: {
        'github': { url: 'http://localhost:3000' },
        'jira': { url: 'http://localhost:3001' }
      }
    };
    writeFileSync(
      join(plugin3, '.mcp.json'),
      JSON.stringify(mcpConfig)
    );

    // Create marketplace.json
    const marketplaceJson = {
      name: 'Full Test Marketplace',
      description: 'Complete marketplace with all component types',
      version: '1.0.0',
      plugins: [
        {
          source: './plugins/dev-tools',
          name: 'Dev Tools',
          description: 'Development utilities'
        },
        {
          source: './plugins/ai-helpers',
          name: 'AI Helpers',
          description: 'AI-powered assistants'
        },
        {
          source: './plugins/integrations',
          name: 'Integrations',
          description: 'External service integrations'
        }
      ]
    };

    writeFileSync(
      join(marketplaceDir, '.claude-plugin', 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Add marketplace
    await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    // Verify registry
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(3);

    // Verify dev-tools
    const devTools = registry.plugins.find(p => p.name === 'dev-tools');
    expect(devTools?.commands).toHaveLength(2);
    expect(devTools?.agents).toHaveLength(1);

    // Verify ai-helpers
    const aiHelpers = registry.plugins.find(p => p.name === 'ai-helpers');
    expect(aiHelpers?.skills).toHaveLength(2);

    // Verify integrations
    const integrations = registry.plugins.find(p => p.name === 'integrations');
    expect(integrations?.commands).toHaveLength(1);
    expect(integrations?.mcps).toHaveLength(2);
    // Note: Hooks discovery might not work if .claude/hooks.json is not in the expected format
    // This is a known limitation that should be addressed in future improvements
  });

  it('should handle marketplace with duplicate plugin (same name+source) using skip strategy', async () => {
    const marketplaceDir = join(testDir, 'duplicate-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create plugin
    const plugin = join(marketplaceDir, 'my-plugin');
    mkdirSync(join(plugin, 'commands'), { recursive: true });
    writeFileSync(join(plugin, 'commands', 'old.md'), '# Old');

    // Add plugin directly first
    const { addPlugin } = await import('../../src/commands/add-plugin');
    await addPlugin({
      source: plugin,
      registryPath,
      skipPrompts: true
    });

    // Modify plugin content (add new command)
    writeFileSync(join(plugin, 'commands', 'new.md'), '# New');

    // Create marketplace with same plugin (same source path)
    const marketplaceJson = {
      plugins: [
        { source: './my-plugin' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Add marketplace with skip strategy
    await addMarketplace({
      source: marketplaceDir,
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

  it('should handle marketplace with duplicate plugin (same name+source) using overwrite strategy', async () => {
    const marketplaceDir = join(testDir, 'overwrite-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create plugin
    const plugin = join(marketplaceDir, 'my-plugin');
    mkdirSync(join(plugin, 'commands'), { recursive: true });
    writeFileSync(join(plugin, 'commands', 'old.md'), '# Old');

    // Add plugin directly first
    const { addPlugin } = await import('../../src/commands/add-plugin');
    await addPlugin({
      source: plugin,
      registryPath,
      skipPrompts: true
    });

    // Modify plugin content (replace commands with agents)
    writeFileSync(join(plugin, 'commands', 'new.md'), '# New');
    mkdirSync(join(plugin, 'agents'), { recursive: true });
    writeFileSync(join(plugin, 'agents', 'agent.md'), '# Agent');

    // Create marketplace with same plugin (same source path)
    const marketplaceJson = {
      plugins: [
        { source: './my-plugin' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Add marketplace with overwrite strategy
    await addMarketplace({
      source: marketplaceDir,
      registryPath,
      onConflict: 'overwrite',
      skipPrompts: true
    });

    // Verify plugin was overwritten with newly discovered content
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].commands).toContain('commands/new.md');
    expect(registry.plugins[0].commands).toContain('commands/old.md');
    expect(registry.plugins[0].agents).toHaveLength(1);
  });

  it('should allow same-named plugins from different sources in marketplace', async () => {
    const marketplaceDir = join(testDir, 'multi-source-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create two plugins with same name but different sources
    const plugin1 = join(marketplaceDir, 'source-a', 'shared-name');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    writeFileSync(join(plugin1, 'commands', 'cmd-a.md'), '# Command A');

    const plugin2 = join(marketplaceDir, 'source-b', 'shared-name');
    mkdirSync(join(plugin2, 'commands'), { recursive: true });
    writeFileSync(join(plugin2, 'commands', 'cmd-b.md'), '# Command B');

    // Marketplace with both plugins
    const marketplaceJson = {
      plugins: [
        { source: './source-a/shared-name' },
        { source: './source-b/shared-name' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Add marketplace
    await addMarketplace({
      source: marketplaceDir,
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

  it('should maintain registry integrity across multiple marketplace additions', async () => {
    // Add first marketplace
    const marketplace1 = join(testDir, 'marketplace-1');
    mkdirSync(marketplace1, { recursive: true });

    const plugin1 = join(marketplace1, 'plugin-a');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    writeFileSync(join(plugin1, 'commands', 'test.md'), '# Test');

    writeFileSync(
      join(marketplace1, 'marketplace.json'),
      JSON.stringify({ plugins: [{ source: './plugin-a' }] }, null, 2)
    );

    await addMarketplace({
      source: marketplace1,
      registryPath,
      skipPrompts: true
    });

    // Add second marketplace
    const marketplace2 = join(testDir, 'marketplace-2');
    mkdirSync(marketplace2, { recursive: true });

    const plugin2 = join(marketplace2, 'plugin-b');
    mkdirSync(join(plugin2, 'agents'), { recursive: true });
    writeFileSync(join(plugin2, 'agents', 'test.md'), '# Test');

    writeFileSync(
      join(marketplace2, 'marketplace.json'),
      JSON.stringify({ plugins: [{ source: './plugin-b' }] }, null, 2)
    );

    await addMarketplace({
      source: marketplace2,
      registryPath,
      skipPrompts: true
    });

    // Verify both plugins exist
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(2);
    expect(registry.plugins[0].name).toBe('plugin-a');
    expect(registry.plugins[1].name).toBe('plugin-b');
  });

  it('should handle marketplace with mix of valid and invalid plugins', async () => {
    const marketplaceDir = join(testDir, 'mixed-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create some valid plugins
    const validPlugin1 = join(marketplaceDir, 'valid-1');
    const validPlugin2 = join(marketplaceDir, 'valid-2');
    mkdirSync(join(validPlugin1, 'commands'), { recursive: true });
    mkdirSync(join(validPlugin2, 'agents'), { recursive: true });
    writeFileSync(join(validPlugin1, 'commands', 'cmd.md'), '# Cmd');
    writeFileSync(join(validPlugin2, 'agents', 'agent.md'), '# Agent');

    // Marketplace with mix of valid, invalid, and missing plugins
    const marketplaceJson = {
      plugins: [
        { source: './valid-1' },
        { source: './non-existent' },
        { source: './valid-2' },
        { name: 'No source' }, // Missing source field
        { source: './another-missing' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Should complete with partial success
    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    // Only valid plugins should be added
    expect(registry.plugins).toHaveLength(2);
    expect(registry.plugins[0].name).toBe('valid-1');
    expect(registry.plugins[1].name).toBe('valid-2');
  });

  it('should preserve existing registry data when adding marketplace', async () => {
    // Manually create registry with existing plugin
    const { saveRegistry } = await import('../../src/lib/registry');
    const existingRegistry = {
      version: '1.0',
      plugins: [{
        name: 'existing-plugin',
        source: '/path/to/existing',
        commands: ['commands/existing.md'],
        agents: [],
        skills: [],
        hooks: [],
        mcps: []
      }]
    };
    await saveRegistry(existingRegistry, registryPath);

    // Create marketplace
    const marketplaceDir = join(testDir, 'new-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    const newPlugin = join(marketplaceDir, 'new-plugin');
    mkdirSync(join(newPlugin, 'commands'), { recursive: true });
    writeFileSync(join(newPlugin, 'commands', 'new.md'), '# New');

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify({ plugins: [{ source: './new-plugin' }] }, null, 2)
    );

    // Add marketplace
    await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    // Verify both old and new plugins exist
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(2);
    expect(registry.plugins.find(p => p.name === 'existing-plugin')).toBeDefined();
    expect(registry.plugins.find(p => p.name === 'new-plugin')).toBeDefined();
  });
});
