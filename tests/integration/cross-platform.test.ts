/**
 * Integration Tests: Cross-Platform Compatibility
 *
 * Tests Windows, macOS, and Linux path handling and compatibility
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { discoverPlugins } from '../../src/commands/discover';
import { loadRegistry, saveRegistry } from '../../src/lib/registry';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { join, sep, normalize } from 'path';
import { tmpdir } from 'os';
import type { Registry } from '../../src/lib/types';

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

describe('Cross-Platform Integration Tests', () => {
  let testDir: string;
  let registryPath: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'cross-platform-test-' + timestamp);
    registryPath = join(testDir, 'registry.json');
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should handle paths with platform-specific separators', async () => {
    // Create plugin structure
    const pluginDir = join(testDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    writeFileSync(join(pluginDir, 'commands', 'test.md'), '# Test');

    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });

    expect(results).toHaveLength(1);

    // Verify paths use platform-specific separators
    const commandPath = results[0].plugin.commands![0];
    expect(commandPath).toContain(sep);
    expect(commandPath).toBe(normalize(commandPath));
  });

  it('should handle deeply nested directory structures', async () => {
    // Create deeply nested structure
    const pluginDir = join(testDir, 'deep-plugin');
    const deepPath = join(pluginDir, 'commands', 'level1', 'level2', 'level3');
    mkdirSync(deepPath, { recursive: true });
    writeFileSync(join(deepPath, 'nested.md'), '# Nested Command');

    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });

    expect(results).toHaveLength(1);
    expect(results[0].plugin.commands).toHaveLength(1);

    // Verify deep path is normalized
    const cmdPath = results[0].plugin.commands![0];
    expect(cmdPath).toBe(normalize(cmdPath));
  });

  it('should handle paths with spaces', async () => {
    // Create plugin with spaces in name
    const pluginDir = join(testDir, 'plugin with spaces');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    writeFileSync(join(pluginDir, 'commands', 'cmd with spaces.md'), '# Command');

    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });

    expect(results).toHaveLength(1);
    expect(results[0].plugin.name).toBe('plugin with spaces');
    expect(results[0].plugin.commands).toHaveLength(1);
  });

  it('should handle registry paths with various separators', async () => {
    const registry: Registry = {
      version: '1.0',
      plugins: [{
        name: 'test-plugin',
        source: '/path/to/plugin',
        commands: ['commands/test.md'],
        agents: [],
        skills: [],
        hooks: [],
        mcps: []
      }]
    };

    // Save and load with platform-specific path
    await saveRegistry(registry, registryPath);
    const loaded = await loadRegistry(registryPath);

    expect(loaded.plugins).toHaveLength(1);
    expect(loaded.plugins[0].name).toBe('test-plugin');
  });

  // TEST ELIMINADO: No aporta valor
  // Este test solo verificaba que las funciones built-in de Node.js funcionan,
  // no prueba ningún comportamiento de nuestro código
  // it('should normalize paths to use platform separator', () => {
  //   const testPath = join('commands', 'level1', 'level2', 'test.md');
  //   expect(testPath).toBe(normalize(testPath));
  //   expect(testPath.includes(sep)).toBe(true);
  // });

  it('should handle absolute vs relative paths correctly', async () => {
    const pluginDir = join(testDir, 'path-test-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    writeFileSync(join(pluginDir, 'commands', 'test.md'), '# Test');

    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });

    expect(results).toHaveLength(1);

    // Command paths should be relative, not absolute
    const cmdPath = results[0].plugin.commands![0];
    expect(cmdPath).not.toMatch(/^[A-Za-z]:\\/); // Not Windows absolute
    expect(cmdPath).not.toMatch(/^\//); // Not Unix absolute
  });

  it('should handle case-sensitive vs case-insensitive filesystems', async () => {
    const pluginDir = join(testDir, 'case-plugin');
    mkdirSync(join(pluginDir, 'Commands'), { recursive: true });
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });

    writeFileSync(join(pluginDir, 'Commands', 'Upper.md'), '# Upper');
    writeFileSync(join(pluginDir, 'commands', 'lower.md'), '# Lower');

    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });

    expect(results).toHaveLength(1);

    // Should find commands regardless of case (depends on filesystem)
    // On case-insensitive systems (Windows/macOS): might merge
    // On case-sensitive systems (Linux): might find both
    expect(results[0].plugin.commands!.length).toBeGreaterThan(0);
  });

  it('should handle Unicode characters in paths', async () => {
    const pluginDir = join(testDir, 'plugin-日本語-émojis-🎉');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    writeFileSync(join(pluginDir, 'commands', 'test-文字.md'), '# Test');

    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });

    expect(results).toHaveLength(1);
    expect(results[0].plugin.name).toBe('plugin-日本語-émojis-🎉');
    expect(results[0].plugin.commands).toHaveLength(1);
  });

  it('should handle very long paths (> 260 chars on Windows)', async () => {
    // Create a path close to Windows MAX_PATH limit
    const longName = 'a'.repeat(50);
    const pluginDir = join(testDir, longName, longName, longName);

    try {
      mkdirSync(join(pluginDir, 'commands'), { recursive: true });
      writeFileSync(join(pluginDir, 'commands', 'test.md'), '# Test');

      const results = await discoverPlugins({
        pluginDir: join(testDir, longName, longName),
        verbose: false
      });

      expect(results).toHaveLength(1);
    } catch (error: any) {
      // On some systems (old Windows), this might fail - that's ok
      if (error.code !== 'ENAMETOOLONG' && error.code !== 'ENOENT') {
        throw error;
      }
    }
  });

  it('should preserve plugin source paths across platforms', async () => {
    const pluginDir = join(testDir, 'source-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    writeFileSync(join(pluginDir, 'commands', 'test.md'), '# Test');

    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });

    const registry: Registry = {
      version: '1.0',
      plugins: results.map(r => r.plugin)
    };

    await saveRegistry(registry, registryPath);
    const loaded = await loadRegistry(registryPath);

    // Source path should be preserved
    expect(loaded.plugins[0].source).toBe(results[0].plugin.source);
  });
});
