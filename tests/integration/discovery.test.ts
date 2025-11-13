/**
 * Integration Tests: Discovery Workflow
 *
 * Tests the complete discovery workflow with real filesystem operations.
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

describe('Discovery Integration Tests', () => {
  let testDir: string;
  let pluginsDir: string;

  beforeEach(() => {
    // Create temporary test environment
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'discovery-integration-' + timestamp);
    pluginsDir = join(testDir, 'plugins');
    mkdirSync(pluginsDir, { recursive: true });
  });

  afterEach(() => {
    // Cleanup
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should discover a complete plugin with all component types', async () => {
    // Create a realistic plugin structure
    const pluginPath = join(pluginsDir, 'test-plugin');

    // Commands
    mkdirSync(join(pluginPath, 'commands'), { recursive: true });
    writeFileSync(join(pluginPath, 'commands', 'analyze.md'), `# Analyze Command

Description: Analyze code for issues

## Usage
\`\`\`
/analyze <file>
\`\`\`
`);
    writeFileSync(join(pluginPath, 'commands', 'fix.md'), '# Fix Command\n\nAuto-fix issues');

    // Agents
    mkdirSync(join(pluginPath, 'agents'), { recursive: true });
    writeFileSync(join(pluginPath, 'agents', 'code-reviewer.md'), `# Code Reviewer Agent

Reviews code for quality and best practices.
`);

    // Skills - must have SKILL.md to be discovered
    mkdirSync(join(pluginPath, 'skills', 'refactoring'), { recursive: true });
    mkdirSync(join(pluginPath, 'skills', 'testing'), { recursive: true });
    writeFileSync(join(pluginPath, 'skills', 'refactoring', 'SKILL.md'), '# Refactoring Skill');
    writeFileSync(join(pluginPath, 'skills', 'testing', 'SKILL.md'), '# Testing Skill');

    // Hooks - use correct nested format
    mkdirSync(join(pluginPath, 'hooks'), { recursive: true });
    const hooksData = {
      hooks: {
        UserPromptSubmit: [
          {
            matcher: '',
            hooks: [{ type: 'command', command: '/analyze' }]
          }
        ],
        ToolCall: [
          {
            matcher: '',
            hooks: [{ type: 'command', command: '/fix' }]
          }
        ]
      }
    };
    writeFileSync(join(pluginPath, 'hooks', 'hooks.json'), JSON.stringify(hooksData, null, 2));

    // MCPs
    const mcpConfig = {
      mcpServers: {
        'code-analyzer': { command: 'analyze', args: [] },
        'linter': { command: 'lint', args: [] }
      }
    };
    writeFileSync(join(pluginPath, '.mcp.json'), JSON.stringify(mcpConfig, null, 2));

    // Run discovery
    const results = await discoverPlugins({ pluginDir: pluginsDir });

    // Verify results
    expect(results).toHaveLength(1);

    const plugin = results[0].plugin;
    expect(plugin.name).toBe('test-plugin');
    expect(plugin.source).toBe(pluginPath);

    // Verify all component types were discovered
    expect(plugin.commands).toHaveLength(2);
    expect(plugin.commands).toContain('commands/analyze.md');
    expect(plugin.commands).toContain('commands/fix.md');

    expect(plugin.agents).toHaveLength(1);
    expect(plugin.agents).toContain('agents/code-reviewer.md');

    expect(plugin.skills).toHaveLength(2);
    expect(plugin.skills).toContain('skills/refactoring');
    expect(plugin.skills).toContain('skills/testing');

    expect(plugin.hooks).toHaveLength(2);
    expect(plugin.hooks?.[0].event).toBe('UserPromptSubmit');

    expect(plugin.mcps).toHaveLength(2);
    const mcpNames = plugin.mcps?.map(m => m.name) || [];
    expect(mcpNames).toContain('code-analyzer');
    expect(mcpNames).toContain('linter');
  });

  it('should discover multiple plugins simultaneously', async () => {
    // Create multiple plugins
    const plugins = ['plugin-a', 'plugin-b', 'plugin-c'];

    for (const pluginName of plugins) {
      const pluginPath = join(pluginsDir, pluginName);
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      writeFileSync(
        join(pluginPath, 'commands', 'test.md'),
        `# ${pluginName} command`
      );
    }

    // Run discovery
    const results = await discoverPlugins({ pluginDir: pluginsDir });

    // Verify all plugins were discovered
    expect(results).toHaveLength(3);
    const pluginNames = results.map(r => r.plugin.name).sort();
    expect(pluginNames).toEqual(['plugin-a', 'plugin-b', 'plugin-c']);
  });

  it('should handle nested command structures', async () => {
    const pluginPath = join(pluginsDir, 'nested-plugin');

    // Create nested command structure
    mkdirSync(join(pluginPath, 'commands', 'git'), { recursive: true });
    mkdirSync(join(pluginPath, 'commands', 'file'), { recursive: true });

    writeFileSync(join(pluginPath, 'commands', 'root.md'), '# Root command');
    writeFileSync(join(pluginPath, 'commands', 'git', 'commit.md'), '# Git commit');
    writeFileSync(join(pluginPath, 'commands', 'git', 'push.md'), '# Git push');
    writeFileSync(join(pluginPath, 'commands', 'file', 'read.md'), '# File read');

    const results = await discoverPlugins({ pluginDir: pluginsDir });

    expect(results).toHaveLength(1);
    expect(results[0].plugin.commands).toHaveLength(4);
    expect(results[0].plugin.commands).toContain('commands/root.md');
    expect(results[0].plugin.commands).toContain('commands/git/commit.md');
    expect(results[0].plugin.commands).toContain('commands/git/push.md');
    expect(results[0].plugin.commands).toContain('commands/file/read.md');
  });

  it('should gracefully handle malformed JSON files', async () => {
    const pluginPath = join(pluginsDir, 'broken-plugin');
    mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

    // Create valid command
    mkdirSync(join(pluginPath, 'commands'), { recursive: true });
    writeFileSync(join(pluginPath, 'commands', 'test.md'), '# Test');

    // Create malformed JSON files
    writeFileSync(join(pluginPath, 'hooks', 'hooks.json'), '{ invalid json }');
    writeFileSync(join(pluginPath, '.mcp.json'), 'not json at all');

    const results = await discoverPlugins({ pluginDir: pluginsDir });

    // Should still discover the plugin but with empty hooks/mcps
    expect(results).toHaveLength(1);
    expect(results[0].plugin.name).toBe('broken-plugin');
    expect(results[0].plugin.commands).toHaveLength(1);
    expect(results[0].plugin.hooks).toHaveLength(0);
    expect(results[0].plugin.mcps).toHaveLength(0);
  });

  it('should handle plugins with only some component types', async () => {
    const pluginPath = join(pluginsDir, 'partial-plugin');

    // Only create skills with SKILL.md, no other components
    mkdirSync(join(pluginPath, 'skills', 'skill1'), { recursive: true });
    mkdirSync(join(pluginPath, 'skills', 'skill2'), { recursive: true });
    writeFileSync(join(pluginPath, 'skills', 'skill1', 'SKILL.md'), '# Skill 1');
    writeFileSync(join(pluginPath, 'skills', 'skill2', 'SKILL.md'), '# Skill 2');

    const results = await discoverPlugins({ pluginDir: pluginsDir });

    expect(results).toHaveLength(1);
    expect(results[0].plugin.skills).toHaveLength(2);
    expect(results[0].plugin.commands).toHaveLength(0);
    expect(results[0].plugin.agents).toHaveLength(0);
    expect(results[0].plugin.hooks).toHaveLength(0);
    expect(results[0].plugin.mcps).toHaveLength(0);
  });

  it('should provide warnings for inaccessible directories', async () => {
    const pluginPath = join(pluginsDir, 'test-plugin');
    mkdirSync(pluginPath);

    const results = await discoverPlugins({ pluginDir: pluginsDir });

    expect(results).toHaveLength(1);
    // Warnings are collected but don't fail discovery
    expect(results[0].warnings).toBeDefined();
  });

  it('should discover realistic marketplace plugin structure', async () => {
    // Simulate a real marketplace plugin like superclaude
    const pluginPath = join(pluginsDir, 'superclaude');

    // Multiple commands
    mkdirSync(join(pluginPath, 'commands'), { recursive: true });
    const commands = ['analyze', 'build', 'test', 'deploy', 'refactor'];
    for (const cmd of commands) {
      writeFileSync(
        join(pluginPath, 'commands', `${cmd}.md`),
        `# ${cmd.charAt(0).toUpperCase() + cmd.slice(1)} Command`
      );
    }

    // Multiple agents
    mkdirSync(join(pluginPath, 'agents'), { recursive: true });
    const agents = ['refactoring-expert', 'testing-expert', 'security-expert'];
    for (const agent of agents) {
      writeFileSync(
        join(pluginPath, 'agents', `${agent}.md`),
        `# ${agent} Agent`
      );
    }

    // Multiple skills - must have SKILL.md to be discovered
    const skills = ['sequential-thinking', 'code-review', 'debugging'];
    for (const skill of skills) {
      mkdirSync(join(pluginPath, 'skills', skill), { recursive: true });
      writeFileSync(
        join(pluginPath, 'skills', skill, 'SKILL.md'),
        `# ${skill} Skill`
      );
    }

    const results = await discoverPlugins({ pluginDir: pluginsDir });

    expect(results).toHaveLength(1);
    const plugin = results[0].plugin;
    expect(plugin.name).toBe('superclaude');
    expect(plugin.commands).toHaveLength(5);
    expect(plugin.agents).toHaveLength(3);
    expect(plugin.skills).toHaveLength(3);
  });

  describe('Problem 1: Hooks Discovery (TDD - These tests WILL FAIL initially)', () => {
    it('should flatten nested hooks structure correctly', async () => {
      const pluginPath = join(pluginsDir, 'hooks-plugin');
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

      const hooksData = {
        hooks: {
          SessionStart: [
            {
              matcher: '',
              hooks: [
                {
                  type: 'command',
                  command: '/session-start.sh'
                }
              ]
            }
          ],
          UserPromptSubmit: [
            {
              matcher: '.*deploy.*',
              hooks: [
                {
                  type: 'command',
                  command: '/check-deployment.sh'
                }
              ]
            },
            {
              matcher: '.*test.*',
              hooks: [
                {
                  type: 'command',
                  command: '/run-tests.sh'
                }
              ]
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

      // Should have 3 flattened hooks (1 SessionStart + 2 UserPromptSubmit)
      expect(hooks).toHaveLength(3);

      // Each hook should have event and config.command properties
      expect(hooks[0]).toHaveProperty('event');
      expect(hooks[0]).toHaveProperty('config.command');

      // Verify event names are extracted from object keys
      const events = hooks.map(h => h.event).sort();
      expect(events).toEqual(['SessionStart', 'UserPromptSubmit', 'UserPromptSubmit']);
    });

    it('should filter hooks by type=command only', async () => {
      const pluginPath = join(pluginsDir, 'mixed-hooks-plugin');
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

      const hooksData = {
        hooks: {
          UserPromptSubmit: [
            {
              matcher: '',
              hooks: [
                {
                  type: 'command',
                  command: '/valid-command.sh'
                },
                {
                  type: 'log',
                  message: 'Logging something'
                },
                {
                  type: 'command',
                  command: '/another-command.sh'
                }
              ]
            }
          ]
        }
      };

      writeFileSync(
        join(pluginPath, 'hooks', 'hooks.json'),
        JSON.stringify(hooksData, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      const hooks = results[0].plugin.hooks || [];

      // Should only include the 2 command-type hooks
      expect(hooks).toHaveLength(2);
      expect(hooks.every(h => h.config.command)).toBe(true);
    });

    it('should handle hooks from settings.json fallback', async () => {
      const pluginPath = join(pluginsDir, 'settings-hooks-plugin');
      mkdirSync(pluginPath, { recursive: true });

      const settingsData = {
        hooks: {
          SessionStart: [
            {
              matcher: '',
              hooks: [
                {
                  type: 'command',
                  command: '/from-settings.sh'
                }
              ]
            }
          ]
        }
      };

      writeFileSync(
        join(pluginPath, 'settings.json'),
        JSON.stringify(settingsData, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      const hooks = results[0].plugin.hooks || [];
      expect(hooks).toHaveLength(1);
      expect(hooks[0].event).toBe('SessionStart');
      expect(hooks[0].config.command).toBe('/from-settings.sh');
    });
  });

  describe('Problem 3: MCP Discovery (TDD - These tests demonstrate the bug)', () => {
    it('should discover MCP servers from .mcp.json file', async () => {
      const pluginPath = join(pluginsDir, 'mcp-plugin');
      mkdirSync(pluginPath, { recursive: true });

      const mcpConfig = {
        mcpServers: {
          'filesystem': {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-filesystem', '/tmp']
          },
          'git': {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-git']
          },
          'github': {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-github'],
            env: {
              GITHUB_TOKEN: 'your-token-here'
            }
          }
        }
      };

      // Create .mcp.json (NOT .mcp.json)
      writeFileSync(
        join(pluginPath, '.mcp.json'),
        JSON.stringify(mcpConfig, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const mcps = results[0].plugin.mcps || [];

      // Should extract server names from mcpServers object keys
      expect(mcps).toHaveLength(3);
      const mcpNames = mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('filesystem');
      expect(mcpNames).toContain('git');
      expect(mcpNames).toContain('github');
    });

    it('should support custom MCP path from plugin.json', async () => {
      const pluginPath = join(pluginsDir, 'mcp-custom-path-plugin');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });

      // plugin.json with custom MCP path
      const pluginJson = {
        name: 'mcp-custom-path-plugin',
        mcpServers: 'config/mcp-servers.json'
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // MCP config at custom location
      const mcpConfig = {
        mcpServers: {
          'custom-server-1': {
            command: 'node',
            args: ['server1.js']
          },
          'custom-server-2': {
            command: 'node',
            args: ['server2.js']
          }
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
      const mcpNames = mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('custom-server-1');
      expect(mcpNames).toContain('custom-server-2');
    });

    it('should return empty array when .mcp.json is missing', async () => {
      const pluginPath = join(pluginsDir, 'no-mcp-plugin');
      mkdirSync(pluginPath, { recursive: true });

      // Create a command so the plugin is discovered
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      writeFileSync(join(pluginPath, 'commands', 'test.md'), '# Test');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const mcps = results[0].plugin.mcps || [];
      expect(mcps).toHaveLength(0);
    });

    it('should handle malformed .mcp.json gracefully', async () => {
      const pluginPath = join(pluginsDir, 'broken-mcp-plugin');
      mkdirSync(pluginPath, { recursive: true });

      // Create a command so the plugin is discovered
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      writeFileSync(join(pluginPath, 'commands', 'test.md'), '# Test');

      // Create malformed .mcp.json
      writeFileSync(join(pluginPath, '.mcp.json'), '{ invalid json }');

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const mcps = results[0].plugin.mcps || [];
      expect(mcps).toHaveLength(0); // Should return empty array, not crash
    });
  });

  describe('Problem 4: Skills Validation (TDD - These tests demonstrate the bug)', () => {
    it('should only count directories with SKILL.md file', async () => {
      const pluginPath = join(pluginsDir, 'skills-validation-plugin');
      mkdirSync(pluginPath, { recursive: true });

      // Create skills directory with mix of valid and invalid
      mkdirSync(join(pluginPath, 'skills', 'valid-skill-1'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'valid-skill-2'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'invalid-empty'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'invalid-no-skill'), { recursive: true });

      // Only valid-skill-1 and valid-skill-2 have SKILL.md
      writeFileSync(
        join(pluginPath, 'skills', 'valid-skill-1', 'SKILL.md'),
        '# Valid Skill 1'
      );
      writeFileSync(
        join(pluginPath, 'skills', 'valid-skill-2', 'SKILL.md'),
        '# Valid Skill 2'
      );

      // invalid-no-skill has README.md but NOT SKILL.md
      writeFileSync(
        join(pluginPath, 'skills', 'invalid-no-skill', 'README.md'),
        '# Invalid'
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const skills = results[0].plugin.skills || [];

      // Should only discover the 2 directories with SKILL.md
      expect(skills).toHaveLength(2);
      expect(skills).toContain('skills/valid-skill-1');
      expect(skills).toContain('skills/valid-skill-2');
      expect(skills).not.toContain('skills/invalid-empty');
      expect(skills).not.toContain('skills/invalid-no-skill');
    });

    it('should exclude empty directories from skills', async () => {
      const pluginPath = join(pluginsDir, 'empty-skills-plugin');
      mkdirSync(pluginPath, { recursive: true });

      // Create skills directory with only empty subdirectories
      mkdirSync(join(pluginPath, 'skills', 'empty-dir-1'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'empty-dir-2'), { recursive: true });

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const skills = results[0].plugin.skills || [];

      // Should return empty array since no SKILL.md files exist
      expect(skills).toHaveLength(0);
    });

    it('should use explicit skills list from plugin.json without validation', async () => {
      const pluginPath = join(pluginsDir, 'explicit-skills-plugin');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        name: 'explicit-skills-plugin',
        skills: ['custom/skill-a', 'custom/skill-b', 'custom/skill-c']
      };

      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      const results = await discoverPlugins({ pluginDir: pluginsDir });

      expect(results).toHaveLength(1);
      const skills = results[0].plugin.skills || [];

      // Should use exact list from plugin.json (no SKILL.md validation)
      expect(skills).toHaveLength(3);
      expect(skills).toContain('custom/skill-a');
      expect(skills).toContain('custom/skill-b');
      expect(skills).toContain('custom/skill-c');
    });
  });
});
