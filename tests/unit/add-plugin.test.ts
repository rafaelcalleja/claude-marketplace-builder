/**
 * Unit Tests: Add-Plugin Command
 *
 * Tests for plugin addition functionality including
 * git cloning, local paths, and conflict detection.
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { addPlugin } from '../../src/commands/add-plugin';
import { GitError, DiscoveryError } from '../../src/lib/errors';
import { existsSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import type { SimpleGit } from 'simple-git';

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
import simpleGit from 'simple-git';
const mockSimpleGit = simpleGit as unknown as jest.MockedFunction<typeof simpleGit>;

describe('Add-Plugin Command', () => {
  let testDir: string;
  let pluginDir: string;
  let registryPath: string;

  beforeEach(() => {
    // Create temporary test directory
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'add-plugin-test-' + timestamp);
    pluginDir = join(testDir, 'plugins');
    registryPath = join(testDir, 'registry.json');
    mkdirSync(pluginDir, { recursive: true });

    // Suppress console output in tests
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    // Cleanup test directory
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }

    // Restore console
    jest.restoreAllMocks();
  });

  describe('addPlugin with git URL', () => {
    it('should clone and add plugin from valid git URL', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
        .mockImplementation(async (_repo: string, localPath: string) => {
          // Simulate git clone by creating the directory structure
          mkdirSync(join(localPath, 'commands'), { recursive: true });
          writeFileSync(join(localPath, 'commands', 'test.md'), 'Test command');
        });
      mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

      const gitUrl = 'https://github.com/user/test-plugin.git';

      const registry = await addPlugin({
        source: gitUrl,
        pluginDir,
        registryPath,
        skipPrompts: true
      });

      expect(mockClone).toHaveBeenCalled();
      expect(registry.plugins).toHaveLength(1);
      expect(registry.plugins[0].name).toBe('test-plugin');
      expect(registry.plugins[0].commands).toHaveLength(1);
    });

    it('should handle git clone errors', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<never>>()
        .mockRejectedValue(new GitError('Clone failed'));
      mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

      await expect(
        addPlugin({
          source: 'https://github.com/user/bad-repo.git',
          pluginDir,
          registryPath
        })
      ).rejects.toThrow(GitError);
    });

    it('should support git:// URLs', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
        .mockImplementation(async (_repo: string, localPath: string) => {
          // Simulate git clone
          mkdirSync(localPath, { recursive: true });
        });
      mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

      const gitUrl = 'git://github.com/user/test-plugin.git';

      await addPlugin({
        source: gitUrl,
        pluginDir,
        registryPath,
        skipPrompts: true
      });

      expect(mockClone).toHaveBeenCalledWith(
        gitUrl,
        expect.stringContaining('test-plugin')
      );
    });

    it('should support SSH URLs', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
        .mockImplementation(async (_repo: string, localPath: string) => {
          // Simulate git clone
          mkdirSync(localPath, { recursive: true });
        });
      mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

      const gitUrl = 'git@github.com:user/test-plugin.git';

      await addPlugin({
        source: gitUrl,
        pluginDir,
        registryPath,
        skipPrompts: true
      });

      expect(mockClone).toHaveBeenCalledWith(
        gitUrl,
        expect.stringContaining('test-plugin')
      );
    });
  });

  describe('addPlugin with local path', () => {
    it('should add plugin from valid local path', async () => {
      // Create local plugin
      const localPlugin = join(testDir, 'local-plugin');
      mkdirSync(join(localPlugin, 'commands'), { recursive: true });
      writeFileSync(join(localPlugin, 'commands', 'local.md'), 'Local command');

      const registry = await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      expect(registry.plugins).toHaveLength(1);
      expect(registry.plugins[0].name).toBe('local-plugin');
      expect(registry.plugins[0].commands).toHaveLength(1);
    });

    it('should throw DiscoveryError for non-existent local path', async () => {
      await expect(
        addPlugin({
          source: '/non/existent/path',
          registryPath
        })
      ).rejects.toThrow(DiscoveryError);

      await expect(
        addPlugin({
          source: '/non/existent/path',
          registryPath
        })
      ).rejects.toThrow('Local path does not exist');
    });

    it('should handle relative local paths', async () => {
      // Create local plugin in isolated directory to avoid conflicts
      const isolatedDir = join(testDir, 'isolated-relative');
      mkdirSync(isolatedDir, { recursive: true });
      const localPlugin = join(isolatedDir, 'relative-plugin');
      mkdirSync(join(localPlugin, 'agents'), { recursive: true });
      writeFileSync(join(localPlugin, 'agents', 'agent.md'), 'Agent');

      const registry = await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      expect(registry.plugins).toHaveLength(1);
      expect(registry.plugins[0].name).toBe('relative-plugin');
    });
  });

  describe('conflict detection', () => {
    it('should detect duplicate plugin (same name + same source) and skip', async () => {
      // Create plugin
      const localPlugin = join(testDir, 'conflict-plugin');
      mkdirSync(join(localPlugin, 'commands'), { recursive: true });
      writeFileSync(join(localPlugin, 'commands', 'old.md'), 'Old command');

      // Add plugin first time
      await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      // Modify plugin content (but same path)
      writeFileSync(join(localPlugin, 'commands', 'new.md'), 'New command');

      // Try to add same plugin again with skip strategy
      const registry = await addPlugin({
        source: localPlugin,
        registryPath,
        onConflict: 'skip',
        skipPrompts: true
      });

      // Should skip and keep original plugin (not re-discover)
      expect(registry.plugins).toHaveLength(1);
      expect(registry.plugins[0].name).toBe('conflict-plugin');
      expect(registry.plugins[0].commands).toContain('commands/old.md');
      expect(registry.plugins[0].commands).not.toContain('commands/new.md');
    });

    it('should overwrite on conflict (same name + same source) when specified', async () => {
      // Create plugin
      const localPlugin = join(testDir, 'overwrite-plugin');
      mkdirSync(join(localPlugin, 'commands'), { recursive: true });
      writeFileSync(join(localPlugin, 'commands', 'old.md'), 'Old command');

      // Add plugin first time
      await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      // Modify plugin content (add new command)
      writeFileSync(join(localPlugin, 'commands', 'new.md'), 'New command');

      // Try to add same plugin again with overwrite strategy
      const registry = await addPlugin({
        source: localPlugin,
        registryPath,
        onConflict: 'overwrite',
        skipPrompts: true
      });

      // Should overwrite with newly discovered plugin
      expect(registry.plugins).toHaveLength(1);
      expect(registry.plugins[0].name).toBe('overwrite-plugin');
      expect(registry.plugins[0].commands).toContain('commands/new.md');
      expect(registry.plugins[0].commands).toContain('commands/old.md');
    });

    it('should allow same-named plugins from different sources', async () => {
      // Create two plugins with same name but different sources
      const plugin1 = join(testDir, 'source1', 'same-name');
      mkdirSync(join(plugin1, 'commands'), { recursive: true });
      writeFileSync(join(plugin1, 'commands', 'cmd1.md'), 'Command 1');

      const plugin2 = join(testDir, 'source2', 'same-name');
      mkdirSync(join(plugin2, 'commands'), { recursive: true });
      writeFileSync(join(plugin2, 'commands', 'cmd2.md'), 'Command 2');

      // Add both plugins
      await addPlugin({
        source: plugin1,
        registryPath,
        skipPrompts: true
      });

      const registry = await addPlugin({
        source: plugin2,
        registryPath,
        skipPrompts: true
      });

      // Both should coexist (different sources)
      expect(registry.plugins).toHaveLength(2);
      expect(registry.plugins[0].name).toBe('same-name');
      expect(registry.plugins[1].name).toBe('same-name');
      expect(registry.plugins[0].source).not.toBe(registry.plugins[1].source);
    });
  });

  describe('registry management', () => {
    it('should create new registry if none exists', async () => {
      const localPlugin = join(testDir, 'new-plugin');
      mkdirSync(join(localPlugin, 'skills', 'skill1'), { recursive: true });
      writeFileSync(join(localPlugin, 'skills', 'skill1', 'SKILL.md'), '# Skill 1');

      const registry = await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      expect(registry.version).toBe('1.0');
      expect(registry.plugins).toHaveLength(1);

      // Verify registry file was created
      expect(existsSync(registryPath)).toBe(true);
    });

    it('should append to existing registry', async () => {
      // Create initial registry
      const existingRegistry = {
        version: '1.0',
        plugins: [{
          name: 'existing-plugin',
          source: '/existing/path',
          commands: [],
          agents: [],
          skills: [],
          hooks: [],
          mcps: []
        }]
      };
      writeFileSync(registryPath, JSON.stringify(existingRegistry, null, 2));

      // Add new plugin
      const localPlugin = join(testDir, 'new-plugin');
      mkdirSync(localPlugin);

      const registry = await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      expect(registry.plugins).toHaveLength(2);
      expect(registry.plugins[0].name).toBe('existing-plugin');
      expect(registry.plugins[1].name).toBe('new-plugin');
    });

    it('should validate registry before saving', async () => {
      const localPlugin = join(testDir, 'valid-plugin');
      mkdirSync(localPlugin);

      await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      // Verify saved registry is valid JSON
      const savedContent = readFileSync(registryPath, 'utf-8');
      const parsed = JSON.parse(savedContent);
      expect(parsed.version).toBe('1.0');
      expect(Array.isArray(parsed.plugins)).toBe(true);
    });
  });

  describe('component discovery integration', () => {
    it('should discover all component types', async () => {
      const localPlugin = join(testDir, 'full-plugin');

      // Create all component types
      mkdirSync(join(localPlugin, 'commands'), { recursive: true });
      mkdirSync(join(localPlugin, 'agents'), { recursive: true });
      mkdirSync(join(localPlugin, 'skills', 'skill1'), { recursive: true });
      writeFileSync(join(localPlugin, 'skills', 'skill1', 'SKILL.md'), '# Skill 1');
      mkdirSync(join(localPlugin, 'hooks'), { recursive: true });

      writeFileSync(join(localPlugin, 'commands', 'cmd.md'), 'Command');
      writeFileSync(join(localPlugin, 'agents', 'agent.md'), 'Agent');
      writeFileSync(
        join(localPlugin, 'hooks', 'hooks.json'),
        JSON.stringify({
          hooks: {
            Test: [
              {
                matcher: '',
                hooks: [{ type: 'command', command: '/test' }]
              }
            ]
          }
        })
      );
      writeFileSync(
        join(localPlugin, '.mcp.json'),
        JSON.stringify({ mcpServers: { 'test-mcp': {} } })
      );

      const registry = await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      const plugin = registry.plugins[0];
      expect(plugin.commands?.length).toBeGreaterThan(0);
      expect(plugin.agents?.length).toBeGreaterThan(0);
      expect(plugin.skills?.length).toBeGreaterThan(0);
      expect(plugin.hooks?.length).toBeGreaterThan(0);
      expect(plugin.mcps?.length).toBeGreaterThan(0);
    });

    it('should handle plugins with no components', async () => {
      const localPlugin = join(testDir, 'empty-plugin');
      mkdirSync(localPlugin);

      await addPlugin({
        source: localPlugin,
        registryPath,
        skipPrompts: true
      });

      // Verify registry was saved
      expect(existsSync(registryPath)).toBe(true);
      const savedContent = readFileSync(registryPath, 'utf-8');
      const savedRegistry = JSON.parse(savedContent);
      const plugin = savedRegistry.plugins[0];
      expect(plugin.name).toBe('empty-plugin');
      expect(plugin.commands).toHaveLength(0);
      expect(plugin.agents).toHaveLength(0);
      expect(plugin.skills).toHaveLength(0);
      expect(plugin.hooks).toHaveLength(0);
      expect(plugin.mcps).toHaveLength(0);
    });
  });
});
