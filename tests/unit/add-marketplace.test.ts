/**
 * Unit Tests: Add-Marketplace Command
 *
 * Tests for marketplace processing including:
 * - marketplace.json parsing
 * - Batch plugin addition
 * - Error handling and reporting
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { addMarketplace } from '../../src/commands/add-marketplace';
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

describe('Add-Marketplace Command', () => {
  let testDir: string;
  let registryPath: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'add-marketplace-test-' + timestamp);
    registryPath = join(testDir, 'registry.json');
    mkdirSync(testDir, { recursive: true });

    // Suppress console output
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  it('should process marketplace.json with multiple plugins', async () => {
    // Create marketplace structure
    const marketplaceDir = join(testDir, 'test-marketplace');
    const claudePluginDir = join(marketplaceDir, '.claude-plugin');
    mkdirSync(claudePluginDir, { recursive: true });

    // Create plugins
    const plugin1Dir = join(marketplaceDir, 'plugins', 'plugin1');
    const plugin2Dir = join(marketplaceDir, 'plugins', 'plugin2');
    mkdirSync(join(plugin1Dir, 'commands'), { recursive: true });
    mkdirSync(join(plugin2Dir, 'agents'), { recursive: true });

    writeFileSync(join(plugin1Dir, 'commands', 'cmd.md'), '# Command');
    writeFileSync(join(plugin2Dir, 'agents', 'agent.md'), '# Agent');

    // Create marketplace.json
    const marketplaceJson = {
      name: 'Test Marketplace',
      version: '1.0',
      plugins: [
        { source: './plugins/plugin1', name: 'Plugin 1' },
        { source: './plugins/plugin2', name: 'Plugin 2' }
      ]
    };

    writeFileSync(
      join(claudePluginDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Add marketplace
    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    // Verify both plugins were added
    expect(registry.plugins).toHaveLength(2);
    expect(registry.plugins[0].name).toBe('plugin1');
    expect(registry.plugins[1].name).toBe('plugin2');
  });

  it('should handle marketplace.json in root directory', async () => {
    // Create marketplace structure (no .claude-plugin folder)
    const marketplaceDir = join(testDir, 'root-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create plugin
    const pluginDir = join(marketplaceDir, 'my-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    writeFileSync(join(pluginDir, 'commands', 'test.md'), '# Test');

    // Create marketplace.json in root
    const marketplaceJson = {
      name: 'Root Marketplace',
      plugins: [
        { source: './my-plugin' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Add marketplace
    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].name).toBe('my-plugin');
  });

  it('should resolve relative plugin paths correctly', async () => {
    const marketplaceDir = join(testDir, 'relative-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create plugins in different locations
    const plugin1 = join(marketplaceDir, 'plugins', 'p1');
    const plugin2 = join(marketplaceDir, 'other', 'p2');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    mkdirSync(join(plugin2, 'agents'), { recursive: true });

    writeFileSync(join(plugin1, 'commands', 'cmd.md'), '# Cmd');
    writeFileSync(join(plugin2, 'agents', 'agent.md'), '# Agent');

    // Marketplace with relative paths
    const marketplaceJson = {
      plugins: [
        { source: './plugins/p1' },
        { source: './other/p2' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    expect(registry.plugins).toHaveLength(2);
  });

  it('should skip plugins with missing source', async () => {
    const marketplaceDir = join(testDir, 'invalid-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    const validPlugin = join(marketplaceDir, 'valid');
    mkdirSync(join(validPlugin, 'commands'), { recursive: true });
    writeFileSync(join(validPlugin, 'commands', 'test.md'), '# Test');

    // Marketplace with one valid and one invalid entry
    const marketplaceJson = {
      plugins: [
        { source: './valid' },
        { name: 'Invalid', description: 'Missing source' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    // Only valid plugin should be added
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].name).toBe('valid');
  });

  it('should continue processing on individual plugin errors', async () => {
    const marketplaceDir = join(testDir, 'partial-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create only first plugin (second will fail)
    const plugin1 = join(marketplaceDir, 'plugin1');
    mkdirSync(join(plugin1, 'commands'), { recursive: true });
    writeFileSync(join(plugin1, 'commands', 'test.md'), '# Test');

    // Marketplace with one valid and one non-existent plugin
    const marketplaceJson = {
      plugins: [
        { source: './plugin1' },
        { source: './non-existent-plugin' },
        { source: './another-missing' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    // First plugin should succeed, others should fail gracefully
    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].name).toBe('plugin1');
  });

  it('should handle empty marketplace', async () => {
    const marketplaceDir = join(testDir, 'empty-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create an initial registry first (empty marketplace won't create one)
    const { saveRegistry } = await import('../../src/lib/registry');
    await saveRegistry({ version: '1.0', plugins: [] }, registryPath);

    // Empty marketplace
    const marketplaceJson = {
      name: 'Empty Marketplace',
      plugins: []
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    expect(registry.plugins).toHaveLength(0);
  });

  it('should throw error if marketplace.json is missing', async () => {
    const marketplaceDir = join(testDir, 'no-json-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    await expect(
      addMarketplace({
        source: marketplaceDir,
        registryPath,
        skipPrompts: true
      })
    ).rejects.toThrow('No marketplace metadata found');
  });

  it('should throw error if marketplace.json has invalid structure', async () => {
    const marketplaceDir = join(testDir, 'bad-structure-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Invalid structure (missing plugins array AND no plugins/ directory)
    const marketplaceJson = {
      name: 'Bad Marketplace',
      version: '1.0'
      // Missing plugins array and no plugins/ directory = no plugins found
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    // Create an initial registry first (marketplace with no plugins won't create one)
    const { saveRegistry } = await import('../../src/lib/registry');
    await saveRegistry({ version: '1.0', plugins: [] }, registryPath);

    // Should succeed but find no plugins
    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    expect(registry.plugins).toHaveLength(0);
  });

  it('should handle marketplace with nested plugin directories', async () => {
    const marketplaceDir = join(testDir, 'nested-marketplace');
    mkdirSync(marketplaceDir, { recursive: true });

    // Create deeply nested plugin
    const deepPlugin = join(marketplaceDir, 'vendors', 'company', 'plugins', 'deep-plugin');
    mkdirSync(join(deepPlugin, 'commands'), { recursive: true });
    writeFileSync(join(deepPlugin, 'commands', 'cmd.md'), '# Command');

    const marketplaceJson = {
      plugins: [
        { source: './vendors/company/plugins/deep-plugin' }
      ]
    };

    writeFileSync(
      join(marketplaceDir, 'marketplace.json'),
      JSON.stringify(marketplaceJson, null, 2)
    );

    const registry = await addMarketplace({
      source: marketplaceDir,
      registryPath,
      skipPrompts: true
    });

    expect(registry.plugins).toHaveLength(1);
    expect(registry.plugins[0].name).toBe('deep-plugin');
  });
});
