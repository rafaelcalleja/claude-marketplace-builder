/**
 * End-to-End Integration Tests with Custom Paths
 *
 * Tests complete user journeys from plugin creation through registry verification
 * Simulates real-world workflows with custom plugin.json configurations
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { addPlugin } from '../../src/commands/add-plugin';
import { addMarketplace } from '../../src/commands/add-marketplace';
import { loadRegistry } from '../../src/lib/registry';
import { existsSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'fs';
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

describe('End-to-End Integration with Custom Paths', () => {
  let testDir: string;
  let pluginsDir: string;
  let registryPath: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'e2e-custom-' + timestamp);
    pluginsDir = join(testDir, 'plugins');
    registryPath = join(testDir, 'registry.json');
    mkdirSync(pluginsDir, { recursive: true });

    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  describe('Complete Plugin Lifecycle', () => {
    it('should complete full workflow: create → add → verify → reload → verify', async () => {
      // ===== STEP 1: Create plugin with custom paths =====
      const pluginSource = join(testDir, 'source', 'my-plugin');
      mkdirSync(join(pluginSource, '.claude-plugin'), { recursive: true });
      mkdirSync(join(pluginSource, 'src', 'commands'), { recursive: true });
      mkdirSync(join(pluginSource, 'src', 'agents'), { recursive: true });
      mkdirSync(join(pluginSource, 'my-skills', 'skill1'), { recursive: true });
      mkdirSync(join(pluginSource, 'config'), { recursive: true });

      const pluginJson = {
        name: 'my-plugin',
        version: '1.0.0',
        description: 'Test plugin with custom paths',
        author: { name: 'Test Author' },
        commands: './src/commands/',
        agents: ['./src/agents/reviewer.md', './src/agents/tester.md'],
        skills: ['./my-skills/skill1'],
        hooks: './config/hooks.json'
      };

      writeFileSync(
        join(pluginSource, '.claude-plugin', 'plugin.json'),
        JSON.stringify(pluginJson, null, 2)
      );

      // Create components
      writeFileSync(join(pluginSource, 'src', 'commands', 'analyze.md'), '# Analyze\n\nAnalyze code quality');
      writeFileSync(join(pluginSource, 'src', 'commands', 'fix.md'), '# Fix\n\nAuto-fix issues');
      writeFileSync(join(pluginSource, 'src', 'agents', 'reviewer.md'), '# Code Reviewer\n\nReviews code');
      writeFileSync(join(pluginSource, 'src', 'agents', 'tester.md'), '# Tester\n\nRuns tests');
      writeFileSync(join(pluginSource, 'my-skills', 'skill1', 'SKILL.md'), '# Skill 1\n\nSpecial skill');

      const hooksData = {
        hooks: {
          SessionStart: [{
            matcher: '',
            hooks: [
              { type: 'command', command: '/my-plugin:setup' }
            ]
          }],
          UserPromptSubmit: [{
            matcher: 'test',
            hooks: [
              { type: 'command', command: '/my-plugin:analyze' }
            ]
          }]
        }
      };

      writeFileSync(
        join(pluginSource, 'config', 'hooks.json'),
        JSON.stringify(hooksData, null, 2)
      );

      // ===== STEP 2: Add plugin =====
      await addPlugin({
        source: pluginSource,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      // ===== STEP 3: Verify registry created and contains correct data =====
      expect(existsSync(registryPath)).toBe(true);

      let registry = await loadRegistry(registryPath);

      expect(registry.version).toBe('1.0');
      expect(registry.plugins).toHaveLength(1);

      const plugin = registry.plugins[0];

      expect(plugin.name).toBe('my-plugin');
      expect(plugin.source).toBeTruthy();

      // Verify commands from custom directory
      expect(plugin.commands).toHaveLength(2);
      expect(plugin.commands).toContain('src/commands/analyze.md');
      expect(plugin.commands).toContain('src/commands/fix.md');

      // Verify agents from explicit array
      expect(plugin.agents).toHaveLength(2);
      expect(plugin.agents).toContain('src/agents/reviewer.md');
      expect(plugin.agents).toContain('src/agents/tester.md');

      // Verify skills
      expect(plugin.skills).toHaveLength(1);
      expect(plugin.skills).toContain('my-skills/skill1');

      // Verify hooks from custom path
      expect(plugin.hooks).toHaveLength(2);
      const hookCommands = plugin.hooks?.map(h => h.config.command);
      expect(hookCommands).toContain('/my-plugin:setup');
      expect(hookCommands).toContain('/my-plugin:analyze');

      // Verify all paths normalized
      [...(plugin.commands || []), ...(plugin.agents || []), ...(plugin.skills || [])].forEach(path => {
        expect(path).not.toMatch(/^\.\//);
      });

      // ===== STEP 4: Reload registry from disk =====
      const reloaded = await loadRegistry(registryPath);

      // ===== STEP 5: Verify data persists correctly =====
      expect(reloaded).toEqual(registry);
      expect(reloaded.plugins[0].name).toBe('my-plugin');
      expect(reloaded.plugins[0].commands).toEqual(plugin.commands);
      expect(reloaded.plugins[0].agents).toEqual(plugin.agents);
      expect(reloaded.plugins[0].skills).toEqual(plugin.skills);
      expect(reloaded.plugins[0].hooks).toEqual(plugin.hooks);

      // ===== STEP 6: Verify physical plugin directory created =====
      const installedPluginDir = join(pluginsDir, 'my-plugin');
      expect(existsSync(installedPluginDir)).toBe(true);

      // Verify component files were copied
      expect(existsSync(join(installedPluginDir, 'src', 'commands', 'analyze.md'))).toBe(true);
      expect(existsSync(join(installedPluginDir, 'src', 'commands', 'fix.md'))).toBe(true);
      expect(existsSync(join(installedPluginDir, 'src', 'agents', 'reviewer.md'))).toBe(true);
      expect(existsSync(join(installedPluginDir, 'src', 'agents', 'tester.md'))).toBe(true);

      console.log('✅ Complete workflow verified: create → add → verify → reload → verify');
    });

    it('should handle marketplace workflow: create → add → verify all plugins', async () => {
      // ===== STEP 1: Create marketplace with multiple plugins using custom paths =====
      const marketplaceSource = join(testDir, 'source', 'my-marketplace');
      mkdirSync(join(marketplaceSource, '.claude-plugin'), { recursive: true });

      writeFileSync(
        join(marketplaceSource, '.claude-plugin', 'plugin.json'),
        JSON.stringify({
          name: 'my-marketplace',
          version: '1.0.0',
          description: 'Test marketplace'
        }, null, 2)
      );

      // Plugin 1: Commands in custom directory
      const plugin1 = join(marketplaceSource, 'plugins', 'plugin-1');
      mkdirSync(join(plugin1, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin1, 'custom-cmds'), { recursive: true });

      writeFileSync(
        join(plugin1, '.claude-plugin', 'plugin.json'),
        JSON.stringify({
          name: 'plugin-1',
          commands: './custom-cmds/'
        }, null, 2)
      );

      writeFileSync(join(plugin1, 'custom-cmds', 'cmd1.md'), '# Cmd1');
      writeFileSync(join(plugin1, 'custom-cmds', 'cmd2.md'), '# Cmd2');

      // Plugin 2: Agents as array
      const plugin2 = join(marketplaceSource, 'plugins', 'plugin-2');
      mkdirSync(join(plugin2, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin2, 'agents'), { recursive: true });

      writeFileSync(
        join(plugin2, '.claude-plugin', 'plugin.json'),
        JSON.stringify({
          name: 'plugin-2',
          agents: ['./agents/agent1.md', './agents/agent2.md']
        }, null, 2)
      );

      writeFileSync(join(plugin2, 'agents', 'agent1.md'), '# Agent1');
      writeFileSync(join(plugin2, 'agents', 'agent2.md'), '# Agent2');

      // Plugin 3: Mixed custom and default
      const plugin3 = join(marketplaceSource, 'plugins', 'plugin-3');
      mkdirSync(join(plugin3, '.claude-plugin'), { recursive: true });
      mkdirSync(join(plugin3, 'my-commands'), { recursive: true });
      mkdirSync(join(plugin3, 'agents'), { recursive: true }); // Default

      writeFileSync(
        join(plugin3, '.claude-plugin', 'plugin.json'),
        JSON.stringify({
          name: 'plugin-3',
          commands: './my-commands/'
          // agents use default
        }, null, 2)
      );

      writeFileSync(join(plugin3, 'my-commands', 'cmd.md'), '# Cmd');
      writeFileSync(join(plugin3, 'agents', 'agent.md'), '# Agent');

      // ===== STEP 2: Add marketplace =====
      await addMarketplace({
        source: marketplaceSource,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      // ===== STEP 3: Verify all plugins added correctly =====
      const registry = await loadRegistry(registryPath);

      expect(registry.plugins).toHaveLength(3);

      // Verify Plugin 1
      const p1 = registry.plugins.find(p => p.name === 'plugin-1');
      // toBeDefined() redundante - toHaveLength ya falla si p1 es undefined
      expect(p1?.commands).toHaveLength(2);
      expect(p1?.commands).toContain('custom-cmds/cmd1.md');
      expect(p1?.commands).toContain('custom-cmds/cmd2.md');

      // Verify Plugin 2
      const p2 = registry.plugins.find(p => p.name === 'plugin-2');
      // toBeDefined() redundante - toHaveLength ya falla si p2 es undefined
      expect(p2?.agents).toHaveLength(2);
      expect(p2?.agents).toContain('agents/agent1.md');
      expect(p2?.agents).toContain('agents/agent2.md');

      // Verify Plugin 3
      const p3 = registry.plugins.find(p => p.name === 'plugin-3');
      // toBeDefined() redundante - toContain ya falla si p3 es undefined
      expect(p3?.commands).toContain('my-commands/cmd.md'); // Custom
      expect(p3?.agents).toContain('agents/agent.md'); // Default

      // Verify all paths normalized
      registry.plugins.forEach(plugin => {
        [...(plugin.commands || []), ...(plugin.agents || [])].forEach(path => {
          expect(path).not.toMatch(/^\.\//);
        });
      });

      // ===== STEP 4: Reload and verify =====
      const reloaded = await loadRegistry(registryPath);
      expect(reloaded).toEqual(registry);

      console.log('✅ Marketplace workflow verified: all 3 plugins added with custom paths');
    });

    it('should handle complex real-world scenario: multiple operations with custom paths', async () => {
      // ===== STEP 1: Add initial plugin with defaults =====
      const defaultPlugin = join(testDir, 'source', 'default-plugin');
      mkdirSync(join(defaultPlugin, 'commands'), { recursive: true });
      writeFileSync(join(defaultPlugin, 'commands', 'default.md'), '# Default');

      await addPlugin({
        source: defaultPlugin,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      let registry = await loadRegistry(registryPath);
      expect(registry.plugins).toHaveLength(1);
      expect(registry.plugins[0].name).toBe('default-plugin');

      // ===== STEP 2: Add plugin with custom paths =====
      const customPlugin = join(testDir, 'source', 'custom-plugin');
      mkdirSync(join(customPlugin, '.claude-plugin'), { recursive: true });
      mkdirSync(join(customPlugin, 'src'), { recursive: true });

      writeFileSync(
        join(customPlugin, '.claude-plugin', 'plugin.json'),
        JSON.stringify({
          name: 'custom-plugin',
          commands: ['./src/cmd1.md', './src/cmd2.md']
        }, null, 2)
      );

      writeFileSync(join(customPlugin, 'src', 'cmd1.md'), '# Cmd1');
      writeFileSync(join(customPlugin, 'src', 'cmd2.md'), '# Cmd2');

      await addPlugin({
        source: customPlugin,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      registry = await loadRegistry(registryPath);
      expect(registry.plugins).toHaveLength(2);

      // ===== STEP 3: Add marketplace with mixed plugins =====
      const marketplace = join(testDir, 'source', 'marketplace');
      mkdirSync(join(marketplace, '.claude-plugin'), { recursive: true });
      mkdirSync(join(marketplace, 'plugins', 'mp1', '.claude-plugin'), { recursive: true });
      mkdirSync(join(marketplace, 'plugins', 'mp1', 'custom'), { recursive: true });

      writeFileSync(
        join(marketplace, '.claude-plugin', 'plugin.json'),
        JSON.stringify({ name: 'marketplace' }, null, 2)
      );

      writeFileSync(
        join(marketplace, 'plugins', 'mp1', '.claude-plugin', 'plugin.json'),
        JSON.stringify({
          name: 'marketplace-plugin',
          commands: './custom/'
        }, null, 2)
      );

      writeFileSync(join(marketplace, 'plugins', 'mp1', 'custom', 'mp.md'), '# MP');

      await addMarketplace({
        source: marketplace,
        pluginDir: pluginsDir,
        registryPath,
        skipPrompts: true
      });

      registry = await loadRegistry(registryPath);
      expect(registry.plugins).toHaveLength(3);

      // ===== STEP 4: Verify all plugins coexist correctly =====
      const defaultP = registry.plugins.find(p => p.name === 'default-plugin');
      const customP = registry.plugins.find(p => p.name === 'custom-plugin');
      const marketplaceP = registry.plugins.find(p => p.name === 'marketplace-plugin');

      expect(defaultP?.commands).toContain('commands/default.md');
      expect(customP?.commands).toContain('src/cmd1.md');
      expect(customP?.commands).toContain('src/cmd2.md');
      expect(marketplaceP?.commands).toContain('custom/mp.md');

      // ===== STEP 5: Verify registry file integrity =====
      const registryContent = readFileSync(registryPath, 'utf-8');
      const parsedRegistry = JSON.parse(registryContent);

      expect(parsedRegistry.version).toBe('1.0');
      expect(parsedRegistry.plugins).toHaveLength(3);

      // Verify JSON is valid and formatted
      expect(() => JSON.parse(registryContent)).not.toThrow();

      // ===== STEP 6: Round-trip verification =====
      const reloaded = await loadRegistry(registryPath);
      expect(reloaded).toEqual(registry);

      // ===== STEP 7: Verify physical plugin directories =====
      expect(existsSync(join(pluginsDir, 'default-plugin'))).toBe(true);
      expect(existsSync(join(pluginsDir, 'custom-plugin'))).toBe(true);
      expect(existsSync(join(pluginsDir, 'marketplace-plugin'))).toBe(true);

      // Verify component files in custom paths
      expect(existsSync(join(pluginsDir, 'custom-plugin', 'src', 'cmd1.md'))).toBe(true);
      expect(existsSync(join(pluginsDir, 'marketplace-plugin', 'custom', 'mp.md'))).toBe(true);

      console.log('✅ Complex real-world scenario verified:');
      console.log('  - 1 default plugin');
      console.log('  - 1 custom paths plugin');
      console.log('  - 1 marketplace plugin');
      console.log('  - All coexist correctly');
      console.log('  - Registry integrity maintained');
    });
  });

  describe('Data Integrity Across Operations', () => {
    it('should maintain data integrity through multiple add/reload cycles', async () => {
      const iterations = 5;
      

      for (let i = 0; i < iterations; i++) {
        const pluginSource = join(testDir, 'source', `plugin-${i}`);
        mkdirSync(join(pluginSource, '.claude-plugin'), { recursive: true });
        mkdirSync(join(pluginSource, `custom-${i}`), { recursive: true });

        writeFileSync(
          join(pluginSource, '.claude-plugin', 'plugin.json'),
          JSON.stringify({
            name: `plugin-${i}`,
            commands: [`./custom-${i}/cmd-${i}.md`]
          }, null, 2)
        );

        writeFileSync(join(pluginSource, `custom-${i}`, `cmd-${i}.md`), `# Cmd ${i}`);

        await addPlugin({
          source: pluginSource,
          pluginDir: pluginsDir,
          registryPath,
          skipPrompts: true
        });

        const registry = await loadRegistry(registryPath);
        expect(registry.plugins).toHaveLength(i + 1);

        // Verify all previous plugins still exist
        for (let j = 0; j <= i; j++) {
          const p = registry.plugins.find(p => p.name === `plugin-${j}`);
          // toBeDefined() redundante - toContain ya falla si p es undefined
          expect(p?.commands).toContain(`custom-${j}/cmd-${j}.md`);
        }

        // Reload and verify
        const reloaded = await loadRegistry(registryPath);
        expect(reloaded).toEqual(registry);
      }

      console.log(`✅ Data integrity maintained through ${iterations} add/reload cycles`);
    });
  });
});
