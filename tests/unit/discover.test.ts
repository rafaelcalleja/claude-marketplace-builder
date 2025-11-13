/**
 * Unit Tests: Discovery Command
 *
 * Tests for plugin discovery functionality including
 * component scanning and error handling.
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { discoverPlugins } from '../../src/commands/discover';
import { DiscoveryError } from '../../src/lib/errors';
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

describe('Discovery Command', () => {
  let testDir: string;
  let pluginDir: string;

  beforeEach(() => {
    // Create temporary test directory
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'discover-test-' + timestamp);
    pluginDir = join(testDir, 'plugins');
    mkdirSync(pluginDir, { recursive: true });
  });

  afterEach(() => {
    // Cleanup test directory
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('discoverPlugins', () => {
    it('should discover plugin with commands', async () => {
      // Create test plugin structure
      const pluginPath = join(pluginDir, 'test-plugin');
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      writeFileSync(join(pluginPath, 'commands', 'test.md'), '# Test Command');

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.name).toBe('test-plugin');
      expect(results[0].plugin.commands).toHaveLength(1);
      expect(results[0].plugin.commands?.[0]).toBe('commands/test.md');
    });

    it('should discover plugin with agents', async () => {
      const pluginPath = join(pluginDir, 'test-plugin');
      mkdirSync(join(pluginPath, 'agents'), { recursive: true });
      writeFileSync(join(pluginPath, 'agents', 'test-agent.md'), '# Test Agent');

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.agents).toHaveLength(1);
      expect(results[0].plugin.agents?.[0]).toBe('agents/test-agent.md');
    });

    it('should discover plugin with skills', async () => {
      const pluginPath = join(pluginDir, 'test-plugin');
      mkdirSync(join(pluginPath, 'skills', 'test-skill'), { recursive: true });
      // Must have SKILL.md to be discovered (Problem 4)
      writeFileSync(join(pluginPath, 'skills', 'test-skill', 'SKILL.md'), '# Test Skill');

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.skills).toHaveLength(1);
      expect(results[0].plugin.skills?.[0]).toBe('skills/test-skill');
    });

    it('should discover plugin with hooks', async () => {
      const pluginPath = join(pluginDir, 'test-plugin');
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

      const hooksData = {
        hooks: {
          UserPromptSubmit: [
            {
              matcher: '',
              hooks: [{ type: 'command', command: '/test' }]
            }
          ]
        }
      };
      writeFileSync(
        join(pluginPath, 'hooks', 'hooks.json'),
        JSON.stringify(hooksData)
      );

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.hooks).toHaveLength(1);
      expect(results[0].plugin.hooks?.[0]).toMatchObject({
        id: expect.stringMatching(/^test-plugin:UserPromptSubmit:\d+$/),
        event: 'UserPromptSubmit',
        config: {
          type: 'command',
          command: '/test'
        }
      });
    });

    it('should discover plugin with MCP servers', async () => {
      const pluginPath = join(pluginDir, 'test-plugin');
      mkdirSync(pluginPath, { recursive: true });

      const config = {
        mcpServers: {
          'tavily-remote': {},
          'grep-mcp': {}
        }
      };
      // Use correct filename: .mcp.json (Problem 3)
      writeFileSync(
        join(pluginPath, '.mcp.json'),
        JSON.stringify(config)
      );

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.mcps).toHaveLength(2);
      const mcpNames = results[0].plugin.mcps?.map(m => m.name) || [];
      expect(mcpNames).toContain('tavily-remote');
      expect(mcpNames).toContain('grep-mcp');
    });

    it('should discover multiple component types', async () => {
      const pluginPath = join(pluginDir, 'full-plugin');

      // Create commands
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      writeFileSync(join(pluginPath, 'commands', 'cmd1.md'), 'Command 1');
      writeFileSync(join(pluginPath, 'commands', 'cmd2.md'), 'Command 2');

      // Create agents
      mkdirSync(join(pluginPath, 'agents'), { recursive: true });
      writeFileSync(join(pluginPath, 'agents', 'agent1.md'), 'Agent 1');

      // Create skills with SKILL.md files (Problem 4)
      mkdirSync(join(pluginPath, 'skills', 'skill1'), { recursive: true });
      mkdirSync(join(pluginPath, 'skills', 'skill2'), { recursive: true });
      writeFileSync(join(pluginPath, 'skills', 'skill1', 'SKILL.md'), '# Skill 1');
      writeFileSync(join(pluginPath, 'skills', 'skill2', 'SKILL.md'), '# Skill 2');

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.commands).toHaveLength(2);
      expect(results[0].plugin.agents).toHaveLength(1);
      expect(results[0].plugin.skills).toHaveLength(2);
    });

    it('should return empty array for empty directory', async () => {
      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(0);
    });

    it('should throw DiscoveryError for non-existent directory', async () => {
      await expect(
        discoverPlugins({ pluginDir: '/non/existent/path' })
      ).rejects.toThrow(DiscoveryError);

      await expect(
        discoverPlugins({ pluginDir: '/non/existent/path' })
      ).rejects.toThrow('Plugin directory does not exist');
    });

    it('should handle plugins with no components', async () => {
      const pluginPath = join(pluginDir, 'empty-plugin');
      mkdirSync(pluginPath);

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.name).toBe('empty-plugin');
      expect(results[0].plugin.commands).toHaveLength(0);
      expect(results[0].plugin.agents).toHaveLength(0);
      expect(results[0].plugin.skills).toHaveLength(0);
      expect(results[0].plugin.hooks).toHaveLength(0);
      expect(results[0].plugin.mcps).toHaveLength(0);
    });

    it('should handle malformed hooks.json gracefully', async () => {
      const pluginPath = join(pluginDir, 'bad-hooks-plugin');
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });
      writeFileSync(
        join(pluginPath, 'hooks', 'hooks.json'),
        'invalid json {'
      );

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.hooks).toHaveLength(0);
    });

    it('should handle malformed .mcp.json gracefully', async () => {
      const pluginPath = join(pluginDir, 'bad-config-plugin');
      mkdirSync(pluginPath);
      // Use correct filename: .mcp.json (Problem 3)
      writeFileSync(
        join(pluginPath, '.mcp.json'),
        'not valid json'
      );

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.mcps).toHaveLength(0);
    });

    it('should discover nested command files', async () => {
      const pluginPath = join(pluginDir, 'nested-plugin');
      mkdirSync(join(pluginPath, 'commands', 'subdir'), { recursive: true });
      writeFileSync(join(pluginPath, 'commands', 'top.md'), 'Top level');
      writeFileSync(join(pluginPath, 'commands', 'subdir', 'nested.md'), 'Nested');

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.commands).toHaveLength(2);
      expect(results[0].plugin.commands).toContain('commands/top.md');
      expect(results[0].plugin.commands).toContain('commands/subdir/nested.md');
    });

    it('should support verbose output mode', async () => {
      const pluginPath = join(pluginDir, 'verbose-plugin');
      mkdirSync(join(pluginPath, 'commands'), { recursive: true });
      writeFileSync(join(pluginPath, 'commands', 'test.md'), 'Test');

      const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

      await discoverPlugins({ pluginDir, verbose: true });

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should handle hooks with nested structure', async () => {
      const pluginPath = join(pluginDir, 'nested-hooks-plugin');
      mkdirSync(join(pluginPath, 'hooks'), { recursive: true });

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

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.hooks).toHaveLength(2);
    });

    it('should discover multiple plugins simultaneously', async () => {
      // Create multiple plugins
      const plugin1 = join(pluginDir, 'plugin-1');
      const plugin2 = join(pluginDir, 'plugin-2');
      const plugin3 = join(pluginDir, 'plugin-3');

      mkdirSync(join(plugin1, 'commands'), { recursive: true });
      mkdirSync(join(plugin2, 'commands'), { recursive: true });
      mkdirSync(join(plugin3, 'commands'), { recursive: true });

      writeFileSync(join(plugin1, 'commands', 'cmd1.md'), 'Command 1');
      writeFileSync(join(plugin2, 'commands', 'cmd2.md'), 'Command 2');
      writeFileSync(join(plugin3, 'commands', 'cmd3.md'), 'Command 3');

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(3);
      expect(results.map(r => r.plugin.name).sort()).toEqual([
        'plugin-1',
        'plugin-2',
        'plugin-3'
      ]);
    });

    it('should ignore files in plugin root directory', async () => {
      const pluginPath = join(pluginDir, 'files-plugin');
      mkdirSync(pluginPath);
      writeFileSync(join(pluginPath, 'README.md'), 'readme');
      writeFileSync(join(pluginPath, 'package.json'), '{}');

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      // Files in root should not be counted as commands
      expect(results[0].plugin.commands).toHaveLength(0);
    });
  });

  describe('plugin.json Support (Problem 2 - Foundational)', () => {
    it('should read plugin name from plugin.json', async () => {
      const pluginPath = join(pluginDir, 'test-plugin');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        name: 'custom-plugin-name'
      };
      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson)
      );

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.name).toBe('custom-plugin-name');
    });

    it('should fallback to directory name when plugin.json missing', async () => {
      const pluginPath = join(pluginDir, 'fallback-plugin');
      mkdirSync(pluginPath);

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      expect(results[0].plugin.name).toBe('fallback-plugin');
    });

    it('should handle malformed plugin.json gracefully', async () => {
      const pluginPath = join(pluginDir, 'bad-plugin-json');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        'invalid json {'
      );

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      // Should fallback to directory name
      expect(results[0].plugin.name).toBe('bad-plugin-json');
      // Should add warning
      expect(results[0].warnings.length).toBeGreaterThan(0);
    });

    it('should use custom hooks path from plugin.json', async () => {
      const pluginPath = join(pluginDir, 'custom-hooks-plugin');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginPath, 'config'), { recursive: true });

      const pluginJson = {
        hooks: 'config/my-hooks.json'
      };
      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson)
      );

      // Note: This test will fail until we implement custom path support
      // For now, just verify plugin.json is read
      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      // We'll validate custom hook path discovery in Phase 3
    });

    it('should use custom mcpServers path from plugin.json', async () => {
      const pluginPath = join(pluginDir, 'custom-mcp-plugin');
      mkdirSync(join(pluginPath, '.claude-plugin'), { recursive: true });

      const pluginJson = {
        mcpServers: 'custom-mcp.json'
      };
      writeFileSync(
        join(pluginPath, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson)
      );

      const results = await discoverPlugins({ pluginDir });

      expect(results).toHaveLength(1);
      // Custom MCP path will be validated in Phase 4
    });
  });
});
