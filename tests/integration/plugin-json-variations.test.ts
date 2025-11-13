/**
 * Comprehensive Tests: plugin.json Schema Variations
 *
 * Tests ALL possible variations of plugin.json custom paths:
 * - Commands: string (directory) vs array (files)
 * - Agents: string (directory) vs array (files)
 * - Skills: explicit array vs default scan
 * - Hooks: custom path vs default fallback
 * - MCPs: custom path vs default
 * - Mixed configurations
 * - Edge cases
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { discoverPlugins } from '../../src/commands/discover';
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

describe('plugin.json Schema Variations - Comprehensive Test Suite', () => {
  let testDir: string;
  let pluginsDir: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'plugin-json-variations-' + timestamp);
    pluginsDir = join(testDir, 'plugins');
    mkdirSync(pluginsDir, { recursive: true });
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('Commands Variations', () => {
    it('should support commands as string (custom directory path)', async () => {
      const pluginPath = join(pluginsDir, 'custom-commands-dir');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'my-commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'commands'), { recursive: true }); // Should be ignored

      // plugin.json with custom commands directory
      const pluginJson = {
        name: 'custom-commands-dir',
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

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const commands = results[0].plugin.commands || [];

      expect(commands).toHaveLength(2);
      expect(commands).toContain('my-commands/cmd1.md');
      expect(commands).toContain('my-commands/cmd2.md');
      expect(commands).not.toContain('commands/ignored.md');
    });

    it('should support commands as array (explicit file list)', async () => {
      const pluginPath = join(pluginsDir, 'explicit-commands');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'special'), { recursive: true });
      mkdirSync(join(pluginPath, 'utils'), { recursive: true });

      // plugin.json with explicit file list
      const pluginJson = {
        name: 'explicit-commands',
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

      // Create all files
      writeFileSync(join(pluginPath, 'commands', 'cmd1.md'), '# Cmd1');
      writeFileSync(join(pluginPath, 'commands', 'cmd2.md'), '# Cmd2 (ignored)');
      writeFileSync(join(pluginPath, 'special', 'deploy.md'), '# Deploy');
      writeFileSync(join(pluginPath, 'utils', 'helper.md'), '# Helper');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const commands = results[0].plugin.commands || [];

      // Should only include specified files
      expect(commands).toHaveLength(3);
      expect(commands).toContain('commands/cmd1.md');
      expect(commands).toContain('special/deploy.md');
      expect(commands).toContain('utils/helper.md');
      expect(commands).not.toContain('commands/cmd2.md');
    });

    it('should use default commands directory when plugin.json has no commands field', async () => {
      const pluginPath = join(pluginsDir, 'default-commands');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });

      // plugin.json WITHOUT commands field
      const pluginJson = {
        name: 'default-commands',
        version: '1.0.0'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Create commands in default directory
      writeFileSync(join(pluginPath, 'commands', 'cmd1.md'), '# Cmd1');
      writeFileSync(join(pluginPath, 'commands', 'cmd2.md'), '# Cmd2');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const commands = results[0].plugin.commands || [];

      expect(commands).toHaveLength(2);
      expect(commands).toContain('commands/cmd1.md');
      expect(commands).toContain('commands/cmd2.md');
    });

    it('should handle nested command directories with custom path', async () => {
      const pluginPath = join(pluginsDir, 'nested-custom-commands');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'commands', 'git'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'commands', 'docker'), { recursive: true });

      const pluginJson = {
        name: 'nested-custom-commands',
        commands: './src/commands/'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(pluginPath, 'src', 'commands', 'root.md'), '# Root');
      writeFileSync(join(pluginPath, 'src', 'commands', 'git', 'commit.md'), '# Commit');
      writeFileSync(join(pluginPath, 'src', 'commands', 'docker', 'build.md'), '# Build');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const commands = results[0].plugin.commands || [];

      expect(commands).toHaveLength(3);
      expect(commands).toContain('src/commands/root.md');
      expect(commands).toContain('src/commands/git/commit.md');
      expect(commands).toContain('src/commands/docker/build.md');
    });
  });

  describe('Agents Variations', () => {
    it('should support agents as string (custom directory path)', async () => {
      const pluginPath = join(pluginsDir, 'custom-agents-dir');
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

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const agents = results[0].plugin.agents || [];

      expect(agents).toHaveLength(2);
      expect(agents).toContain('my-agents/reviewer.md');
      expect(agents).toContain('my-agents/tester.md');
      expect(agents).not.toContain('agents/ignored.md');
    });

    it('should support agents as array (explicit file list)', async () => {
      const pluginPath = join(pluginsDir, 'explicit-agents');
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
      writeFileSync(join(pluginPath, 'agents', 'other.md'), '# Other (ignored)');
      writeFileSync(join(pluginPath, 'experts', 'security.md'), '# Security');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const agents = results[0].plugin.agents || [];

      expect(agents).toHaveLength(2);
      expect(agents).toContain('agents/code-reviewer.md');
      expect(agents).toContain('experts/security.md');
      expect(agents).not.toContain('agents/other.md');
    });

    it('should use default agents directory when plugin.json has no agents field', async () => {
      const pluginPath = join(pluginsDir, 'default-agents');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'agents'), { recursive: true });

      const pluginJson = {
        name: 'default-agents'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(pluginPath, 'agents', 'agent1.md'), '# Agent1');
      writeFileSync(join(pluginPath, 'agents', 'agent2.md'), '# Agent2');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const agents = results[0].plugin.agents || [];

      expect(agents).toHaveLength(2);
      expect(agents).toContain('agents/agent1.md');
      expect(agents).toContain('agents/agent2.md');
    });
  });

  describe('Skills Variations', () => {
    it('should support skills as explicit array', async () => {
      const pluginPath = join(pluginsDir, 'explicit-skills');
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

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const skills = results[0].plugin.skills || [];

      expect(skills).toHaveLength(2);
      expect(skills).toContain('my-skills/python');
      expect(skills).toContain('my-skills/web');
      expect(skills).not.toContain('skills/ignored');
    });

    it('should scan for SKILL.md when no skills field in plugin.json', async () => {
      const pluginPath = join(pluginsDir, 'default-skills-scan');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'valid-skill-1'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'valid-skill-2'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'invalid-empty'), { recursive: true });

      const pluginJson = {
        name: 'default-skills-scan'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Only create SKILL.md in valid skills
      writeFileSync(join(pluginPath, 'skills', 'valid-skill-1', 'SKILL.md'), '# Skill 1');
      writeFileSync(join(pluginPath, 'skills', 'valid-skill-2', 'SKILL.md'), '# Skill 2');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const skills = results[0].plugin.skills || [];

      expect(skills).toHaveLength(2);
      expect(skills).toContain('skills/valid-skill-1');
      expect(skills).toContain('skills/valid-skill-2');
      expect(skills).not.toContain('skills/invalid-empty');
    });

    it('should accept explicit skills without SKILL.md validation', async () => {
      const pluginPath = join(pluginsDir, 'explicit-no-validation');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        name: 'explicit-no-validation',
        skills: [
          './custom/skill-a',
          './custom/skill-b',
          './custom/skill-c'
        ]
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Don't create any actual directories - should still work
      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const skills = results[0].plugin.skills || [];

      // Should use exact list without validation
      expect(skills).toHaveLength(3);
      expect(skills).toContain('custom/skill-a');
      expect(skills).toContain('custom/skill-b');
      expect(skills).toContain('custom/skill-c');
    });
  });

  describe('Hooks Variations', () => {
    it('should support hooks from custom path', async () => {
      const pluginPath = join(pluginsDir, 'custom-hooks-path');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

      const pluginJson = {
        name: 'custom-hooks-path',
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
              hooks: [{ type: 'command', command: '/custom-hook' }]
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

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const hooks = results[0].plugin.hooks || [];

      expect(hooks).toHaveLength(1);
      expect(hooks[0].config.command).toBe('/custom-hook');
      expect(hooks[0].config.command).not.toBe('/ignored-hook');
    });

    it('should fallback to hooks/hooks.json when no custom path', async () => {
      const pluginPath = join(pluginsDir, 'default-hooks');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

      const pluginJson = {
        name: 'default-hooks'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      const hooksData = {
        hooks: {
          SessionStart: [
            {
              matcher: '',
              hooks: [{ type: 'command', command: '/default-hook' }]
            }
          ]
        }
      };

      writeFileSync(
        join(pluginPath, 'hooks', 'hooks.json'),
        JSON.stringify(hooksData, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const hooks = results[0].plugin.hooks || [];

      expect(hooks).toHaveLength(1);
      expect(hooks[0].config.command).toBe('/default-hook');
    });

    it('should fallback to settings.json when hooks/hooks.json missing', async () => {
      const pluginPath = join(pluginsDir, 'settings-hooks');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        name: 'settings-hooks'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      const settingsData = {
        hooks: {
          SessionStart: [
            {
              matcher: '',
              hooks: [{ type: 'command', command: '/settings-hook' }]
            }
          ]
        }
      };

      writeFileSync(
        join(pluginPath, 'settings.json'),
        JSON.stringify(settingsData, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const hooks = results[0].plugin.hooks || [];

      expect(hooks).toHaveLength(1);
      expect(hooks[0].config.command).toBe('/settings-hook');
    });
  });

  describe('MCP Servers Variations', () => {
    it('should support mcpServers from custom path', async () => {
      const pluginPath = join(pluginsDir, 'custom-mcp-path');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });

      const pluginJson = {
        name: 'custom-mcp-path',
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

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const mcps = results[0].plugin.mcps || [];

      expect(mcps).toHaveLength(2);
      const mcpNames = mcps.map(m => m.name);
      expect(mcpNames).toContain('custom-server-1');
      expect(mcpNames).toContain('custom-server-2');
    });

    it('should use .mcp.json when no custom path', async () => {
      const pluginPath = join(pluginsDir, 'default-mcp');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        name: 'default-mcp'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      const mcpConfig = {
        mcpServers: {
          'filesystem': { command: 'npx', args: [] },
          'git': { command: 'npx', args: [] }
        }
      };

      writeFileSync(
        join(pluginPath, '.mcp.json'),
        JSON.stringify(mcpConfig, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const mcps = results[0].plugin.mcps || [];

      expect(mcps).toHaveLength(2);
      const mcpNames = mcps.map(m => m.name);
      expect(mcpNames).toContain('filesystem');
      expect(mcpNames).toContain('git');
    });
  });

  describe('Mixed Configurations', () => {
    it('should handle mix of custom and default paths', async () => {
      const pluginPath = join(pluginsDir, 'mixed-config');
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

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const plugin = results[0].plugin;

      // Custom commands
      expect(plugin.commands).toContain('my-commands/cmd.md');

      // Default agents
      expect(plugin.agents).toContain('agents/agent.md');

      // Explicit skills
      expect(plugin.skills).toContain('skills/skill1');
    });

    it('should handle fully custom plugin with all paths specified', async () => {
      const pluginPath = join(pluginsDir, 'fully-custom');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'agents'), { recursive: true });
      mkdirSync(join(pluginPath, 'src', 'skills', 's1'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });

      const pluginJson = {
        name: 'fully-custom',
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

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const plugin = results[0].plugin;

      expect(plugin.commands).toContain('src/commands/cmd.md');
      expect(plugin.agents).toContain('src/agents/agent.md');
      expect(plugin.skills).toContain('src/skills/s1');
      expect(plugin.hooks?.[0].config.command).toBe('/start');
      const mcpNames = plugin.mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('server1');
    });

    it('should handle completely default plugin (no plugin.json)', async () => {
      const pluginPath = join(pluginsDir, 'all-defaults');
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      mkdirSync(join(pluginPath, 'agents'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'skill1'), { recursive: true });
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

      // NO plugin.json at all
      writeFileSync(join(pluginPath, 'commands', 'cmd.md'), '# Cmd');
      writeFileSync(join(pluginPath, 'agents', 'agent.md'), '# Agent');
      writeFileSync(join(pluginPath, 'skills', 'skill1', 'SKILL.md'), '# Skill1');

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
        join(pluginPath, 'hooks', 'hooks.json'),
        JSON.stringify(hooksData, null, 2)
      );

      const mcpConfig = {
        mcpServers: {
          'server1': { command: 'node', args: [] }
        }
      };

      writeFileSync(
        join(pluginPath, '.mcp.json'),
        JSON.stringify(mcpConfig, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const plugin = results[0].plugin;

      expect(plugin.name).toBe('all-defaults'); // Directory name
      expect(plugin.commands).toContain('commands/cmd.md');
      expect(plugin.agents).toContain('agents/agent.md');
      expect(plugin.skills).toContain('skills/skill1');
      expect(plugin.hooks?.[0].config.command).toBe('/start');
      const mcpNames = plugin.mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('server1');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty string paths gracefully', async () => {
      const pluginPath = join(pluginsDir, 'empty-paths');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        name: 'empty-paths',
        commands: '',
        agents: ''
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      // Should handle gracefully, likely return empty arrays
      expect(results[0].plugin.commands).toBeDefined();
      expect(results[0].plugin.agents).toBeDefined();
    });

    it('should handle malformed plugin.json gracefully', async () => {
      const pluginPath = join(pluginsDir, 'malformed-json');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });

      // Malformed JSON
      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        '{ invalid json syntax }'
      );

      // Should still discover using defaults
      writeFileSync(join(pluginPath, 'commands', 'cmd.md'), '# Cmd');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      // Should fall back to defaults
      expect(results[0].plugin.name).toBe('malformed-json');
      expect(results[0].plugin.commands).toContain('commands/cmd.md');
    });

    it('should handle array with non-existent files', async () => {
      const pluginPath = join(pluginsDir, 'non-existent-files');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        name: 'non-existent-files',
        commands: [
          './does-not-exist.md',
          './also-missing.md'
        ]
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      // Should include paths even if files don't exist (trust explicit config)
      expect(results[0].plugin.commands).toHaveLength(2);
    });

    it('should handle relative path resolution correctly', async () => {
      const pluginPath = join(pluginsDir, 'relative-paths');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'deep', 'nested', 'commands'), { recursive: true });

      const pluginJson = {
        name: 'relative-paths',
        commands: './deep/nested/commands/'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      writeFileSync(join(pluginPath, 'deep', 'nested', 'commands', 'cmd.md'), '# Cmd');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.commands).toContain('deep/nested/commands/cmd.md');
    });
  });
});
