/**
 * Integration Tests: add-marketplace with plugin.json Custom Paths
 *
 * Tests the COMPLETE pipeline: add-marketplace command with plugins using custom paths
 * Verifies that marketplaces containing plugins with custom paths work end-to-end
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { addMarketplace } from '../../src/commands/add-marketplace';
import { loadRegistry } from '../../src/lib/registry';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

// Mock chalk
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
import simpleGit from 'simple-git';
const mockSimpleGit = simpleGit as unknown as jest.MockedFunction<typeof simpleGit>;

describe('add-marketplace with plugin.json Custom Paths - Complete Pipeline', () => {
  let testDir: string;
  let registryPath: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'add-marketplace-custom-' + timestamp);
    registryPath = join(testDir, 'registry.json');
    mkdirSync(testDir, { recursive: true });

    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  describe('Local Marketplace with Custom Paths', () => {
    it('should handle marketplace where ALL plugins have custom paths', async () => {
      const marketplacePath = join(testDir, 'source', 'all-custom-marketplace');
      mkdirSync(join(marketplacePath, '.claude-plugin'), { recursive: true });

      // marketplace.json
      const marketplaceJson = {
        name: 'all-custom-marketplace',
        version: '1.0.0',
        description: 'Marketplace with all custom plugins'
      };

      writeFileSync(
        join(marketplacePath, '.claude-plugin/marketplace.json'),
        JSON.stringify(marketplaceJson, null, 2)
      );

      // Plugin 1: Custom commands path
      const plugin1 = join(marketplacePath, 'plugins', 'custom-commands');
      mkdirSync(join(plugin1, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin1, 'src', 'commands'), { recursive: true });

      const plugin1Json = {
        name: 'custom-commands',
        commands: './src/commands/'
      };

      writeFileSync(
        join(plugin1, '.claude-plugin', 'plugin.json'),
        JSON.stringify(plugin1Json, null, 2)
      );

      writeFileSync(join(plugin1, 'src', 'commands', 'cmd1.md'), '# Cmd1');
      writeFileSync(join(plugin1, 'src', 'commands', 'cmd2.md'), '# Cmd2');

      // Plugin 2: Custom agents as array
      const plugin2 = join(marketplacePath, 'plugins', 'explicit-agents');
      mkdirSync(join(plugin2, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin2, 'agents'), { recursive: true });
      mkdirSync(join(plugin2, 'experts'), { recursive: true });

      const plugin2Json = {
        name: 'explicit-agents',
        agents: [
          './agents/reviewer.md',
          './experts/security.md'
        ]
      };

      writeFileSync(
        join(plugin2, '.claude-plugin', 'plugin.json'),
        JSON.stringify(plugin2Json, null, 2)
      );

      writeFileSync(join(plugin2, 'agents', 'reviewer.md'), '# Reviewer');
      writeFileSync(join(plugin2, 'experts', 'security.md'), '# Security');

      // Plugin 3: Custom skills
      const plugin3 = join(marketplacePath, 'plugins', 'custom-skills');
      mkdirSync(join(plugin3, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin3, 'my-skills', 'python'), { recursive: true });
      mkdirSync(join(plugin3, 'my-skills', 'web'), { recursive: true });

      const plugin3Json = {
        name: 'custom-skills',
        skills: [
          './my-skills/python',
          './my-skills/web'
        ]
      };

      writeFileSync(
        join(plugin3, '.claude-plugin', 'plugin.json'),
        JSON.stringify(plugin3Json, null, 2)
      );

      writeFileSync(join(plugin3, 'my-skills', 'python', 'SKILL.md'), '# Python');
      writeFileSync(join(plugin3, 'my-skills', 'web', 'SKILL.md'), '# Web');

      // Execute add-marketplace
      await addMarketplace({
        source: marketplacePath,
        registryPath,
        skipPrompts: true
      });

      // Verify registry
      const registry = await loadRegistry(registryPath);

      expect(registry.plugins).toHaveLength(3);

      // Verify Plugin 1
      const p1 = registry.plugins.find(p => p.name === 'custom-commands');
      expect(p1).toBeDefined();
      expect(p1?.commands).toContain('src/commands/cmd1.md');
      expect(p1?.commands).toContain('src/commands/cmd2.md');

      // Verify Plugin 2
      const p2 = registry.plugins.find(p => p.name === 'explicit-agents');
      expect(p2).toBeDefined();
      expect(p2?.agents).toContain('agents/reviewer.md');
      expect(p2?.agents).toContain('experts/security.md');

      // Verify Plugin 3
      const p3 = registry.plugins.find(p => p.name === 'custom-skills');
      expect(p3).toBeDefined();
      expect(p3?.skills).toContain('my-skills/python');
      expect(p3?.skills).toContain('my-skills/web');

      // Verify all paths normalized
      registry.plugins.forEach(plugin => {
        plugin.commands?.forEach(cmd => expect(cmd).not.toMatch(/^\.\//));
        plugin.agents?.forEach(agent => expect(agent).not.toMatch(/^\.\//));
        plugin.skills?.forEach(skill => expect(skill).not.toMatch(/^\.\//));
      });
    });

    it('should handle marketplace with MIX of custom and default plugins', async () => {
      const marketplacePath = join(testDir, 'source', 'mixed-marketplace');
      mkdirSync(join(marketplacePath, '.claude-plugin'), { recursive: true });

      // marketplace.json
      writeFileSync(
        join(marketplacePath, '.claude-plugin/marketplace.json'),
        JSON.stringify({ name: 'mixed-marketplace' }, null, 2)
      );

      // Plugin 1: Default paths (no plugin.json)
      const plugin1 = join(marketplacePath, 'plugins', 'default-plugin');
      mkdirSync(join(plugin1, 'commands'), { recursive: true });
      mkdirSync(join(plugin1, 'agents'), { recursive: true });

      writeFileSync(join(plugin1, 'commands', 'cmd.md'), '# Cmd');
      writeFileSync(join(plugin1, 'agents', 'agent.md'), '# Agent');

      // Plugin 2: Custom commands path
      const plugin2 = join(marketplacePath, 'plugins', 'custom-plugin');
      mkdirSync(join(plugin2, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin2, 'src'), { recursive: true });

      const plugin2Json = {
        name: 'custom-plugin',
        commands: ['./src/special.md']
      };

      writeFileSync(
        join(plugin2, '.claude-plugin', 'plugin.json'),
        JSON.stringify(plugin2Json, null, 2)
      );

      writeFileSync(join(plugin2, 'src', 'special.md'), '# Special');

      // Plugin 3: Mixed custom and default
      const plugin3 = join(marketplacePath, 'plugins', 'hybrid-plugin');
      mkdirSync(join(plugin3, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin3, 'my-commands'), { recursive: true });
      mkdirSync(join(plugin3, 'agents'), { recursive: true }); // Default

      const plugin3Json = {
        name: 'hybrid-plugin',
        commands: './my-commands/'
        // agents: use default
      };

      writeFileSync(
        join(plugin3, '.claude-plugin', 'plugin.json'),
        JSON.stringify(plugin3Json, null, 2)
      );

      writeFileSync(join(plugin3, 'my-commands', 'cmd.md'), '# Cmd');
      writeFileSync(join(plugin3, 'agents', 'agent.md'), '# Agent');

      // Execute add-marketplace
      await addMarketplace({
        source: marketplacePath,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);

      expect(registry.plugins).toHaveLength(3);

      // Verify default plugin
      const p1 = registry.plugins.find(p => p.name === 'default-plugin');
      expect(p1?.commands).toContain('commands/cmd.md');
      expect(p1?.agents).toContain('agents/agent.md');

      // Verify custom plugin
      const p2 = registry.plugins.find(p => p.name === 'custom-plugin');
      expect(p2?.commands).toContain('src/special.md');

      // Verify hybrid plugin
      const p3 = registry.plugins.find(p => p.name === 'hybrid-plugin');
      expect(p3?.commands).toContain('my-commands/cmd.md'); // Custom
      expect(p3?.agents).toContain('agents/agent.md'); // Default
    });

    it('should handle marketplace with fully custom plugins (all fields)', async () => {
      const marketplacePath = join(testDir, 'source', 'fully-custom-marketplace');
      mkdirSync(join(marketplacePath, '.claude-plugin'), { recursive: true });

      writeFileSync(
        join(marketplacePath, '.claude-plugin/marketplace.json'),
        JSON.stringify({ name: 'fully-custom-marketplace' }, null, 2)
      );

      // Plugin with ALL custom fields
      const plugin = join(marketplacePath, 'plugins', 'super-custom');
      mkdirSync(join(plugin, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin, 'src', 'cmd'), { recursive: true });
      mkdirSync(join(plugin, 'src', 'agt'), { recursive: true });
      mkdirSync(join(plugin, 'src', 'skl', 's1'), { recursive: true });
      mkdirSync(join(plugin, 'cfg'), { recursive: true });

      const pluginJson = {
        name: 'super-custom',
        commands: './src/cmd/',
        agents: './src/agt/',
        skills: ['./src/skl/s1'],
        hooks: './cfg/hooks.json',
        mcpServers: './cfg/mcp.json'
      };

      writeFileSync(
        join(plugin, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(plugin, 'src', 'cmd', 'c.md'), '# C');
      writeFileSync(join(plugin, 'src', 'agt', 'a.md'), '# A');
      writeFileSync(join(plugin, 'src', 'skl', 's1', 'SKILL.md'), '# S');

      const hooksData = {
        hooks: {
          SessionStart: [{
            matcher: '',
            hooks: [{ type: 'command', command: '/hook' }]
          }]
        }
      };

      writeFileSync(
        join(plugin, 'cfg', 'hooks.json'),
        JSON.stringify(hooksData, null, 2)
      );

      const mcpData = {
        mcpServers: {
          'server': { command: 'node', args: [] }
        }
      };

      writeFileSync(
        join(plugin, 'cfg', 'mcp.json'),
        JSON.stringify(mcpData, null, 2)
      );

      await addMarketplace({
        source: marketplacePath,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const p = registry.plugins[0];

      expect(p.name).toBe('super-custom');
      expect(p.commands).toContain('src/cmd/c.md');
      expect(p.agents).toContain('src/agt/a.md');
      expect(p.skills).toContain('src/skl/s1');
      expect(p.hooks?.[0].config.command).toBe('/hook');
      const mcpNames = p.mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('server');

      // All paths normalized
      [...(p.commands || []), ...(p.agents || []), ...(p.skills || [])].forEach(path => {
        expect(path).not.toMatch(/^\.\//);
      });
    });
  });

  describe('Remote Git Marketplace', () => {
    it('should handle remote Git marketplace with custom paths (mocked)', async () => {
      // Create a fake cloned marketplace structure
      const clonedPath = join(testDir, 'cloned-marketplace');
      mkdirSync(join(clonedPath, '.claude-plugin'), { recursive: true });

      writeFileSync(
        join(clonedPath, '.claude-plugin/marketplace.json'),
        JSON.stringify({ name: 'remote-marketplace' }, null, 2)
      );

      // Plugin with custom paths
      const plugin = join(clonedPath, 'plugins', 'remote-custom');
      mkdirSync(join(plugin, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin, 'custom'), { recursive: true });

      const pluginJson = {
        name: 'remote-custom',
        commands: ['./custom/cmd.md']
      };

      writeFileSync(
        join(plugin, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(plugin, 'custom', 'cmd.md'), '# Cmd');

      // Mock git clone - using any to avoid jest type conflicts
      const mockGit: any = {
        clone: (jest.fn() as any).mockResolvedValue(undefined)
      };

      mockSimpleGit.mockReturnValue(mockGit);

      // Since we can't actually clone, we'll test with local path
      // In a real scenario, git.clone would create the clonedPath
      await addMarketplace({
        source: clonedPath, // Using local path instead of git URL
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const p = registry.plugins.find(p => p.name === 'remote-custom');

      expect(p).toBeDefined();
      expect(p?.commands).toContain('custom/cmd.md');
    });
  });

  describe('Real anthropics/claude-code Marketplace', () => {
    it('should handle real anthropics/claude-code marketplace if available', async () => {
      const realMarketplace = join(process.cwd(), 'marketplaces', 'anthropics', 'claude-code');

      // Skip if not cloned
      if (!existsSync(realMarketplace)) {
        console.log('Skipping: anthropics/claude-code not found locally');
        return;
      }

      // Execute add-marketplace on real marketplace
      await addMarketplace({
        source: realMarketplace,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);

      // Should discover multiple plugins
      expect(registry.plugins.length).toBeGreaterThan(0);

      console.log(`\n✅ Real marketplace test: ${registry.plugins.length} plugins discovered`);

      // Verify all plugins have valid structure
      registry.plugins.forEach(plugin => {
        expect(plugin.name).toBeTruthy();
        expect(typeof plugin.name).toBe('string');

        // All paths should be normalized
        plugin.commands?.forEach(cmd => expect(cmd).not.toMatch(/^\.\//));
        plugin.agents?.forEach(agent => expect(agent).not.toMatch(/^\.\//));
        plugin.skills?.forEach(skill => expect(skill).not.toMatch(/^\.\//));

        console.log(`  Plugin: ${plugin.name}`);
        console.log(`    Commands: ${plugin.commands?.length || 0}`);
        console.log(`    Agents: ${plugin.agents?.length || 0}`);
        console.log(`    Skills: ${plugin.skills?.length || 0}`);
        console.log(`    Hooks: ${plugin.hooks?.length || 0}`);
      });

      // Verify specific known plugins exist
      const pluginNames = registry.plugins.map(p => p.name);
      expect(pluginNames).toContain('feature-dev');

      // Verify feature-dev structure
      const featureDev = registry.plugins.find(p => p.name === 'feature-dev');
      expect(featureDev).toBeDefined();
      expect(featureDev?.commands).toBeDefined();
      expect(featureDev?.agents).toBeDefined();

      // Should have expected agents
      const agentNames = featureDev?.agents?.map(a => a.split('/').pop()?.replace('.md', ''));
      expect(agentNames).toContain('code-explorer');
      expect(agentNames).toContain('code-architect');
      expect(agentNames).toContain('code-reviewer');
    });
  });

  describe('Registry Integrity', () => {
    it('should maintain registry integrity with multiple marketplaces using custom paths', async () => {
      // First marketplace with custom paths
      const market1 = join(testDir, 'source', 'market1');
      mkdirSync(join(market1, '.claude-plugin'), { recursive: true });
      mkdirSync(join(market1, 'plugins', 'p1', '.claude-plugin'), { recursive: true });
      mkdirSync(join(market1, 'plugins', 'p1', 'src'), { recursive: true });

      writeFileSync(
        join(market1, '.claude-plugin/marketplace.json'),
        JSON.stringify({ name: 'market1' }, null, 2)
      );

      writeFileSync(
        join(market1, 'plugins', 'p1', '.claude-plugin', 'plugin.json'),
        JSON.stringify({ name: 'p1', commands: ['./src/c1.md'] }, null, 2)
      );

      writeFileSync(join(market1, 'plugins', 'p1', 'src', 'c1.md'), '# C1');

      // Second marketplace with different custom paths
      const market2 = join(testDir, 'source', 'market2');
      mkdirSync(join(market2, '.claude-plugin'), { recursive: true });
      mkdirSync(join(market2, 'plugins', 'p2', '.claude-plugin'), { recursive: true });
      mkdirSync(join(market2, 'plugins', 'p2', 'custom'), { recursive: true });

      writeFileSync(
        join(market2, '.claude-plugin/marketplace.json'),
        JSON.stringify({ name: 'market2' }, null, 2)
      );

      writeFileSync(
        join(market2, 'plugins', 'p2', '.claude-plugin', 'plugin.json'),
        JSON.stringify({ name: 'p2', commands: './custom/' }, null, 2)
      );

      writeFileSync(join(market2, 'plugins', 'p2', 'custom', 'c2.md'), '# C2');

      // Add first marketplace
      await addMarketplace({
        source: market1,
        registryPath,
        skipPrompts: true
      });

      let registry = await loadRegistry(registryPath);
      expect(registry.plugins).toHaveLength(1);

      // Add second marketplace
      await addMarketplace({
        source: market2,
        registryPath,
        skipPrompts: true
      });

      registry = await loadRegistry(registryPath);
      expect(registry.plugins).toHaveLength(2);

      // Verify both plugins preserved
      const p1 = registry.plugins.find(p => p.name === 'p1');
      const p2 = registry.plugins.find(p => p.name === 'p2');

      expect(p1?.commands).toContain('src/c1.md');
      expect(p2?.commands).toContain('custom/c2.md');

      // Round-trip test
      const reloaded = await loadRegistry(registryPath);
      expect(reloaded).toEqual(registry);
    });
  });
});
