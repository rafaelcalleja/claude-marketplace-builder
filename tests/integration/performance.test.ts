/**
 * Integration Tests: Performance Benchmarks
 *
 * Verifies that operations meet performance targets:
 * - Plugin discovery: < 1 second per plugin
 * - Registry operations: < 100ms
 * - TUI rendering: < 100ms for 1000 items
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { discoverPlugins } from '../../src/commands/discover';
import { loadRegistry, saveRegistry, filterRegistry } from '../../src/lib/registry';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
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

describe('Performance Integration Tests', () => {
  let testDir: string;
  let registryPath: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'performance-test-' + timestamp);
    registryPath = join(testDir, 'registry.json');
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should discover a plugin in < 1 second', async () => {
    // Create a plugin with moderate components
    const pluginDir = join(testDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    mkdirSync(join(pluginDir, 'agents'), { recursive: true });
    mkdirSync(join(pluginDir, 'skills', 'skill1'), { recursive: true });
    writeFileSync(join(pluginDir, 'skills', 'skill1', 'SKILL.md'), '# Skill 1');

    // Add 20 commands
    for (let i = 0; i < 20; i++) {
      writeFileSync(join(pluginDir, 'commands', `cmd${i}.md`), `# Command ${i}`);
    }

    // Add 10 agents
    for (let i = 0; i < 10; i++) {
      writeFileSync(join(pluginDir, 'agents', `agent${i}.md`), `# Agent ${i}`);
    }

    const startTime = performance.now();
    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });
    const endTime = performance.now();

    const duration = endTime - startTime;

    expect(results).toHaveLength(1);
    expect(results[0].plugin.commands).toHaveLength(20);
    expect(results[0].plugin.agents).toHaveLength(10);
    expect(duration).toBeLessThan(1000); // < 1 second
  });

  it('should load registry in < 100ms', async () => {
    // Create a registry with 10 plugins
    const registry: Registry = {
      version: '1.0',
      plugins: []
    };

    for (let i = 0; i < 10; i++) {
      registry.plugins.push({
        name: `plugin-${i}`,
        source: `/path/to/plugin-${i}`,
        commands: Array.from({ length: 10 }, (_, j) => `commands/cmd${j}.md`),
        agents: Array.from({ length: 5 }, (_, j) => `agents/agent${j}.md`),
        skills: [],
        hooks: [],
        mcps: []
      });
    }

    await saveRegistry(registry, registryPath);

    const startTime = performance.now();
    const loaded = await loadRegistry(registryPath);
    const endTime = performance.now();

    const duration = endTime - startTime;

    expect(loaded.plugins).toHaveLength(10);
    expect(duration).toBeLessThan(100); // < 100ms
  });

  it('should save registry in < 100ms', async () => {
    const registry: Registry = {
      version: '1.0',
      plugins: Array.from({ length: 10 }, (_, i) => ({
        name: `plugin-${i}`,
        source: `/path/to/plugin-${i}`,
        commands: Array.from({ length: 15 }, (_, j) => `commands/cmd${j}.md`),
        agents: Array.from({ length: 8 }, (_, j) => `agents/agent${j}.md`),
        skills: [],
        hooks: [],
        mcps: []
      }))
    };

    const startTime = performance.now();
    await saveRegistry(registry, registryPath);
    const endTime = performance.now();

    const duration = endTime - startTime;

    expect(existsSync(registryPath)).toBe(true);
    expect(duration).toBeLessThan(100); // < 100ms
  });

  it('should filter 1000+ components in < 100ms', () => {
    // Create a large registry
    const registry: Registry = {
      version: '1.0',
      plugins: []
    };

    // Create 20 plugins with 50+ components each = 1000+ total
    for (let i = 0; i < 20; i++) {
      registry.plugins.push({
        name: `large-plugin-${i}`,
        source: `/path/to/plugin-${i}`,
        commands: Array.from({ length: 30 }, (_, j) => `commands/cmd${j}.md`),
        agents: Array.from({ length: 15 }, (_, j) => `agents/agent${j}.md`),
        skills: Array.from({ length: 5 }, (_, j) => `skills/skill${j}`),
        hooks: [],
        mcps: Array.from({ length: 3 }, (_, j) => ({
          id: `large-plugin-${i}:mcp-${j}`,
          name: `mcp-${j}`,
          config: { command: 'npx', args: [] }
        }))
      });
    }

    // Select every other component (about 500 items)
    const selectedIds = new Set<string>();
    registry.plugins.forEach((plugin) => {
      plugin.commands?.forEach((cmd, idx) => {
        if (idx % 2 === 0) selectedIds.add(`${plugin.name}:command:${cmd}`);
      });
      plugin.agents?.forEach((agent, idx) => {
        if (idx % 2 === 0) selectedIds.add(`${plugin.name}:agent:${agent}`);
      });
    });

    const startTime = performance.now();
    const filtered = filterRegistry(registry, selectedIds);
    const endTime = performance.now();

    const duration = endTime - startTime;

    expect(filtered.plugins.length).toBeGreaterThan(0);

    // Verify filtering worked
    const totalSelected = filtered.plugins.reduce((sum, p) =>
      sum + (p.commands?.length || 0) + (p.agents?.length || 0), 0
    );
    expect(totalSelected).toBeGreaterThan(0);
    expect(totalSelected).toBeLessThan(1000);

    expect(duration).toBeLessThan(100); // < 100ms
  });

  it('should handle discovery of 10 plugins in < 5 seconds', async () => {
    // Create 10 plugins
    for (let i = 0; i < 10; i++) {
      const pluginDir = join(testDir, `plugin-${i}`);
      mkdirSync(join(pluginDir, 'commands'), { recursive: true });

      // Each plugin has 10 commands
      for (let j = 0; j < 10; j++) {
        writeFileSync(
          join(pluginDir, 'commands', `cmd${j}.md`),
          `# Command ${j}`
        );
      }
    }

    const startTime = performance.now();
    const results = await discoverPlugins({
      pluginDir: testDir,
      verbose: false
    });
    const endTime = performance.now();

    const duration = endTime - startTime;

    expect(results).toHaveLength(10);
    expect(duration).toBeLessThan(5000); // < 5 seconds for 10 plugins

    // Average should be well under 1s per plugin
    const avgPerPlugin = duration / 10;
    expect(avgPerPlugin).toBeLessThan(500);
  });
});
