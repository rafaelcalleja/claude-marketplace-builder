/**
 * Integration Tests: add-plugin with plugin.json Custom Paths
 *
 * Tests the COMPLETE pipeline: add-plugin command with all custom path variations
 * Verifies that custom paths from plugin.json are correctly processed and written to registry.json
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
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

describe('add-plugin with plugin.json Custom Paths - Complete Pipeline', () => {
  let testDir: string;
  let pluginsDir: string;
  let registryPath: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'add-plugin-custom-' + timestamp);
    pluginsDir = join(testDir, 'plugins');
    registryPath = join(testDir, 'registry.json');
    mkdirSync(pluginsDir, { recursive: true });

    // Suppress console output
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  describe('Custom Commands Paths', () => {
    it('should handle commands as string (custom directory path)', async () => {
      // Create plugin with custom commands directory
      const pluginPath = join(testDir, 'source', 'custom-commands-dir');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'my-commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'commands'), { recursive: true }); // Should be ignored

      // plugin.json with custom directory
      const pluginJson = {
        name: 'custom-commands-dir',
        version: '1.0.0',
        commands: './my-commands/'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Create commands in custom directory
      writeFileSync(join(pluginPath, 'my-commands', 'cmd1.md'), '# Command 1');
      writeFileSync(join(pluginPath, 'my-commands', 'cmd2.md'), '# Command 2');

      // Create command in default directory (should be ignored)
      writeFileSync(join(pluginPath, 'commands', 'ignored.md'), '# Ignored');

      // Execute add-plugin
      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      // Verify registry was created
      expect(existsSync(registryPath)).toBe(true);

      // Load registry
      const registry = await loadRegistry(registryPath);

      expect(registry.plugins).toHaveLength(1);
      const plugin = registry.plugins[0];

      // Verify plugin name
      expect(plugin.name).toBe('custom-commands-dir');

      // Verify commands from custom directory
      expect(plugin.commands).toHaveLength(2);
      expect(plugin.commands).toContain('my-commands/cmd1.md');
      expect(plugin.commands).toContain('my-commands/cmd2.md');

      // Verify default directory was ignored
      expect(plugin.commands).not.toContain('commands/ignored.md');

      // Verify paths are normalized (no ./ prefix)
      plugin.commands?.forEach(cmd => {
        expect(cmd).not.toMatch(/^\.\//);
      });

      // Round-trip test: reload and verify
      const reloaded = await loadRegistry(registryPath);
      expect(reloaded.plugins[0].commands).toEqual(plugin.commands);
    });

    it('should handle commands as array (explicit file list)', async () => {
      const pluginPath = join(testDir, 'source', 'explicit-commands');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'special'), { recursive: true });
      mkdirSync(join(pluginPath, 'utils'), { recursive: true });

      // plugin.json with explicit file array
      const pluginJson = {
        name: 'explicit-commands',
        version: '1.0.0',
        commands: [
          './commands/cmd1.md',
          './special/deploy.md',
          './utils/helper.md'
        ]
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Create files
      writeFileSync(join(pluginPath, 'commands', 'cmd1.md'), '# Cmd1');
      writeFileSync(join(pluginPath, 'commands', 'cmd2.md'), '# Cmd2 (not listed)');
      writeFileSync(join(pluginPath, 'special', 'deploy.md'), '# Deploy');
      writeFileSync(join(pluginPath, 'utils', 'helper.md'), '# Helper');

      // Execute add-plugin
      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      // Verify only specified files are included
      expect(plugin.commands).toHaveLength(3);
      expect(plugin.commands).toContain('commands/cmd1.md');
      expect(plugin.commands).toContain('special/deploy.md');
      expect(plugin.commands).toContain('utils/helper.md');

      // Verify non-listed file is excluded
      expect(plugin.commands).not.toContain('commands/cmd2.md');

      // Verify normalization
      plugin.commands?.forEach(cmd => {
        expect(cmd).not.toMatch(/^\.\//);
      });
    });
  });

  describe('Custom Agents Paths', () => {
    it('should handle agents as string (custom directory path)', async () => {
      const pluginPath = join(testDir, 'source', 'custom-agents-dir');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'my-agents'), { recursive: true });
      mkdirSync(join(pluginPath, 'agents'), { recursive: true }); // Should be ignored

      const pluginJson = {
        name: 'custom-agents-dir',
        agents: './my-agents/'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(pluginPath, 'my-agents', 'reviewer.md'), '# Reviewer');
      writeFileSync(join(pluginPath, 'my-agents', 'tester.md'), '# Tester');
      writeFileSync(join(pluginPath, 'agents', 'ignored.md'), '# Ignored');

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      expect(plugin.agents).toHaveLength(2);
      expect(plugin.agents).toContain('my-agents/reviewer.md');
      expect(plugin.agents).toContain('my-agents/tester.md');
      expect(plugin.agents).not.toContain('agents/ignored.md');

      // Verify normalization
      plugin.agents?.forEach(agent => {
        expect(agent).not.toMatch(/^\.\//);
      });
    });

    it('should handle agents as array (explicit file list)', async () => {
      const pluginPath = join(testDir, 'source', 'explicit-agents');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'agents'), { recursive: true });
      mkdirSync(join(pluginPath, 'experts'), { recursive: true });

      const pluginJson = {
        name: 'explicit-agents',
        agents: [
          './agents/code-reviewer.md',
          './experts/security.md'
        ]
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(pluginPath, 'agents', 'code-reviewer.md'), '# Reviewer');
      writeFileSync(join(pluginPath, 'agents', 'other.md'), '# Other (not listed)');
      writeFileSync(join(pluginPath, 'experts', 'security.md'), '# Security');

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      expect(plugin.agents).toHaveLength(2);
      expect(plugin.agents).toContain('agents/code-reviewer.md');
      expect(plugin.agents).toContain('experts/security.md');
      expect(plugin.agents).not.toContain('agents/other.md');
    });
  });

  describe('Custom Skills Paths', () => {
    it('should handle skills as explicit array', async () => {
      const pluginPath = join(testDir, 'source', 'explicit-skills');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'my-skills', 'python'), { recursive: true });
      mkdirSync(join(pluginPath, 'my-skills', 'web'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'ignored'), { recursive: true });

      const pluginJson = {
        name: 'explicit-skills',
        skills: [
          './my-skills/python',
          './my-skills/web'
        ]
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Create SKILL.md in explicit skills
      writeFileSync(join(pluginPath, 'my-skills', 'python', 'SKILL.md'), '# Python');
      writeFileSync(join(pluginPath, 'my-skills', 'web', 'SKILL.md'), '# Web');

      // Create SKILL.md in default location (should be ignored)
      writeFileSync(join(pluginPath, 'skills', 'ignored', 'SKILL.md'), '# Ignored');

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      expect(plugin.skills).toHaveLength(2);
      expect(plugin.skills).toContain('my-skills/python');
      expect(plugin.skills).toContain('my-skills/web');
      expect(plugin.skills).not.toContain('skills/ignored');

      // Verify normalization
      plugin.skills?.forEach(skill => {
        expect(skill).not.toMatch(/^\.\//);
      });
    });
  });

  describe('Custom Hooks Path', () => {
    it('should handle custom hooks path', async () => {
      const pluginPath = join(testDir, 'source', 'custom-hooks');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

      const pluginJson = {
        name: 'custom-hooks',
        hooks: './config/my-hooks.json'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Hooks at custom location
      const customHooks = {
        hooks: {
          SessionStart: [
            {
              matcher: '',
              hooks: [
                { type: 'command', command: '/custom-hook' },
                { type: 'shell', command: 'echo test' } // Should be filtered out
              ]
            }
          ]
        }
      };

      writeFileSync(
        join(pluginPath, 'config', 'my-hooks.json'),
        JSON.stringify(customHooks, null, 2)
      );

      // Hooks at default location (should be ignored)
      const defaultHooks = {
        hooks: {
          SessionStart: [
            {
              matcher: '',
              hooks: [{ type: 'command', command: '/ignored-hook' }]
            }
          ]
        }
      };

      writeFileSync(
        join(pluginPath, 'hooks', 'hooks.json'),
        JSON.stringify(defaultHooks, null, 2)
      );

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      // Should have hooks from custom location
      expect(plugin.hooks).toHaveLength(1);
      expect(plugin.hooks?.[0].event).toBe('SessionStart');
      expect(plugin.hooks?.[0].config.command).toBe('/custom-hook');

      // Should not have hooks from default location
      const hookCommands = plugin.hooks?.map(h => h.config.command);
      expect(hookCommands).not.toContain('/ignored-hook');
    });
  });

  describe('Custom MCP Servers Path', () => {
    it('should handle custom mcpServers path', async () => {
      const pluginPath = join(testDir, 'source', 'custom-mcp');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });

      const pluginJson = {
        name: 'custom-mcp',
        mcpServers: './config/mcp-servers.json'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      const mcpConfig = {
        mcpServers: {
          'custom-server-1': { command: 'node', args: ['s1.js'] },
          'custom-server-2': { command: 'node', args: ['s2.js'] }
        }
      };

      writeFileSync(
        join(pluginPath, 'config', 'mcp-servers.json'),
        JSON.stringify(mcpConfig, null, 2)
      );

      // Default location (should be ignored)
      const defaultMcp = {
        mcpServers: {
          'default-server': { command: 'node', args: [] }
        }
      };

      writeFileSync(
        join(pluginPath, '.mcp.json'),
        JSON.stringify(defaultMcp, null, 2)
      );

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      expect(plugin.mcps).toHaveLength(2);
      const mcpNames = plugin.mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('custom-server-1');
      expect(mcpNames).toContain('custom-server-2');
      expect(mcpNames).not.toContain('default-server');
    });
  });

  describe('Fully Custom Plugin', () => {
    it('should handle plugin with ALL custom paths', async () => {
      const pluginPath = join(testDir, 'source', 'fully-custom');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'agents'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'skills', 's1'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });

      const pluginJson = {
        name: 'fully-custom',
        version: '1.0.0',
        commands: './src/commands/',
        agents: './src/agents/',
        skills: ['./src/skills/s1'],
        hooks: './config/hooks.json',
        mcpServers: './config/mcp.json'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Create components
      writeFileSync(join(pluginPath, 'src', 'commands', 'cmd.md'), '# Cmd');
      writeFileSync(join(pluginPath, 'src', 'agents', 'agent.md'), '# Agent');
      writeFileSync(join(pluginPath, 'src', 'skills', 's1', 'SKILL.md'), '# S1');

      const hooksData = {
        hooks: {
          SessionStart: [
            {
              matcher: '',
              hooks: [{ type: 'command', command: '/start' }]
            }
          ]
        }
      };

      writeFileSync(
        join(pluginPath, 'config', 'hooks.json'),
        JSON.stringify(hooksData, null, 2)
      );

      const mcpConfig = {
        mcpServers: {
          'server1': { command: 'node', args: [] }
        }
      };

      writeFileSync(
        join(pluginPath, 'config', 'mcp.json'),
        JSON.stringify(mcpConfig, null, 2)
      );

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      // Verify ALL custom paths
      expect(plugin.name).toBe('fully-custom');
      expect(plugin.commands).toContain('src/commands/cmd.md');
      expect(plugin.agents).toContain('src/agents/agent.md');
      expect(plugin.skills).toContain('src/skills/s1');
      expect(plugin.hooks?.[0].config.command).toBe('/start');
      const mcpNames = plugin.mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('server1');

      // Verify all paths normalized
      plugin.commands?.forEach(cmd => expect(cmd).not.toMatch(/^\.\//));
      plugin.agents?.forEach(agent => expect(agent).not.toMatch(/^\.\//));
      plugin.skills?.forEach(skill => expect(skill).not.toMatch(/^\.\//));
    });
  });

  describe('Mixed Custom and Default Paths', () => {
    it('should handle plugin with mixed custom and default paths', async () => {
      const pluginPath = join(testDir, 'source', 'mixed-config');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'my-commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'agents'), { recursive: true }); // Default
      mkdirSync(join(pluginPath, 'skills', 'skill1'), { recursive: true });

      // Custom commands, default agents, explicit skills
      const pluginJson = {
        name: 'mixed-config',
        commands: './my-commands/',
        skills: ['./skills/skill1']
        // agents: not specified (use default)
        // hooks: not specified (use default)
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(pluginPath, 'my-commands', 'cmd.md'), '# Cmd');
      writeFileSync(join(pluginPath, 'agents', 'agent.md'), '# Agent');
      writeFileSync(join(pluginPath, 'skills', 'skill1', 'SKILL.md'), '# Skill1');

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      const registry = await loadRegistry(registryPath);
      const plugin = registry.plugins[0];

      // Verify mixed configuration
      expect(plugin.commands).toContain('my-commands/cmd.md'); // Custom
      expect(plugin.agents).toContain('agents/agent.md'); // Default
      expect(plugin.skills).toContain('skills/skill1'); // Explicit

      // All paths should be normalized
      [...(plugin.commands || []), ...(plugin.agents || []), ...(plugin.skills || [])].forEach(path => {
        expect(path).not.toMatch(/^\.\//);
      });
    });
  });

  describe('Registry Output Verification', () => {
    it('should write correct registry format with custom paths', async () => {
      const pluginPath = join(testDir, 'source', 'verify-output');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'custom'), { recursive: true });

      const pluginJson = {
        name: 'verify-output',
        description: 'Test plugin',
        version: '2.0.0',
        commands: ['./custom/cmd1.md', './custom/cmd2.md']
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(pluginPath, 'custom', 'cmd1.md'), '# Cmd1');
      writeFileSync(join(pluginPath, 'custom', 'cmd2.md'), '# Cmd2');

      await addPlugin({
        source: pluginPath,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      // Load registry
      const registry = await loadRegistry(registryPath);

      // Verify registry structure
      expect(registry.version).toBe('1.0');
      expect(registry.plugins).toBeInstanceOf(Array);
      expect(registry.plugins).toHaveLength(1);

      const plugin = registry.plugins[0];

      // Verify plugin structure
      expect(plugin).toHaveProperty('name');
      expect(plugin).toHaveProperty('source');
      expect(plugin).toHaveProperty('commands');

      // Verify types
      expect(typeof plugin.name).toBe('string');
      expect(typeof plugin.source).toBe('string');
      expect(Array.isArray(plugin.commands)).toBe(true);

      // Verify values
      expect(plugin.name).toBe('verify-output');
      expect(plugin.commands).toEqual(['custom/cmd1.md', 'custom/cmd2.md']);

      // Round-trip: reload and verify identical
      const reloaded = await loadRegistry(registryPath);
      expect(reloaded).toEqual(registry);
    });
  });
});
