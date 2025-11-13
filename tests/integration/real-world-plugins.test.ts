/**
 * Real-World Plugin Tests
 *
 * Tests discovery against actual plugins from anthropics/claude-code marketplace
 * Validates that plugin.json parsing and component discovery work with real data
 */

import { describe, it, expect, beforeAll, jest } from '@jest/globals';
import { discoverPlugins, discoverSinglePlugin } from '../../src/commands/discover';
import { existsSync } from 'fs';
import { join } from 'path';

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

describe('Real-World Plugin Discovery', () => {
  const marketplacePath = join(process.cwd(), 'marketplaces', 'anthropics', 'claude-code', 'plugins');

  beforeAll(() => {
    // Skip tests if marketplace not cloned
    if (!existsSync(marketplacePath)) {
      console.log('⚠️  Skipping real-world tests: marketplace not found at', marketplacePath);
    }
  });

  describe('anthropics/claude-code marketplace', () => {
    it('should discover all plugins in the marketplace', async () => {
      if (!existsSync(marketplacePath)) {
        console.log('Skipping: marketplace not found');
        return;
      }

      const results = await discoverPlugins({
        pluginDir: marketplacePath,
        verbose: true
      });

      console.log('\n📦 Discovered plugins:', results.length);

      // Should find multiple plugins
      expect(results.length).toBeGreaterThan(0);

      // Log each plugin for visibility
      results.forEach(result => {
        const p = result.plugin;
        console.log(`\n  Plugin: ${p.name}`);
        console.log(`    Commands: ${p.commands?.length || 0}`);
        console.log(`    Agents: ${p.agents?.length || 0}`);
        console.log(`    Skills: ${p.skills?.length || 0}`);
        console.log(`    Hooks: ${p.hooks?.length || 0}`);
        console.log(`    MCPs: ${p.mcps?.length || 0}`);
      });

      // All results should have plugin objects
      results.forEach(result => {
        expect(result.plugin).toBeDefined();
        expect(result.plugin.name).toBeTruthy();
      });
    });

    it('should correctly parse plugin.json metadata for feature-dev', async () => {
      const pluginPath = join(marketplacePath, 'feature-dev');

      if (!existsSync(pluginPath)) {
        console.log('Skipping: feature-dev plugin not found');
        return;
      }

      const result = await discoverSinglePlugin(pluginPath);

      console.log('\n🔍 feature-dev plugin details:');
      console.log('  Name:', result.plugin.name);
      console.log('  Commands:', result.plugin.commands);
      console.log('  Agents:', result.plugin.agents);

      // Verify plugin name from plugin.json
      expect(result.plugin.name).toBe('feature-dev');

      // Should have feature-dev command
      expect(result.plugin.commands?.length).toBeGreaterThan(0);

      // Should have specialized agents
      expect(result.plugin.agents?.length).toBeGreaterThan(0);

      // Verify specific agents exist
      const agentNames = result.plugin.agents?.map(a => a.split('/').pop()?.replace('.md', '')) || [];
      console.log('  Agent names:', agentNames);

      // feature-dev has code-explorer, code-architect, code-reviewer
      expect(agentNames).toContain('code-explorer');
      expect(agentNames).toContain('code-architect');
      expect(agentNames).toContain('code-reviewer');
    });

    it('should discover commands from commit-commands plugin', async () => {
      const pluginPath = join(marketplacePath, 'commit-commands');

      if (!existsSync(pluginPath)) {
        console.log('Skipping: commit-commands plugin not found');
        return;
      }

      const result = await discoverSinglePlugin(pluginPath);

      console.log('\n🔍 commit-commands plugin details:');
      console.log('  Name:', result.plugin.name);
      console.log('  Commands:', result.plugin.commands);

      expect(result.plugin.name).toBe('commit-commands');

      // Should have multiple git-related commands
      expect(result.plugin.commands?.length).toBeGreaterThan(0);

      const commandNames = result.plugin.commands?.map(c => c.split('/').pop()?.replace('.md', '')) || [];
      console.log('  Command names:', commandNames);

      // Verify some expected commands exist
      // Note: Actual command names may vary, just verify structure
      result.plugin.commands?.forEach(cmd => {
        expect(cmd).toMatch(/\.md$/);
        expect(cmd).not.toMatch(/^\.\//); // Should be normalized (no ./ prefix)
      });
    });

    it('should handle plugins with agents (pr-review-toolkit)', async () => {
      const pluginPath = join(marketplacePath, 'pr-review-toolkit');

      if (!existsSync(pluginPath)) {
        console.log('Skipping: pr-review-toolkit plugin not found');
        return;
      }

      const result = await discoverSinglePlugin(pluginPath);

      console.log('\n🔍 pr-review-toolkit plugin details:');
      console.log('  Name:', result.plugin.name);
      console.log('  Agents:', result.plugin.agents);

      expect(result.plugin.name).toBe('pr-review-toolkit');

      // Should have multiple review agents
      expect(result.plugin.agents?.length).toBeGreaterThan(0);

      // All agent paths should be normalized
      result.plugin.agents?.forEach(agent => {
        expect(agent).toMatch(/\.md$/);
        expect(agent).not.toMatch(/^\.\//); // No ./ prefix
      });
    });

    it('should handle plugins with skills (agent-sdk-dev)', async () => {
      const pluginPath = join(marketplacePath, 'agent-sdk-dev');

      if (!existsSync(pluginPath)) {
        console.log('Skipping: agent-sdk-dev plugin not found');
        return;
      }

      const result = await discoverSinglePlugin(pluginPath);

      console.log('\n🔍 agent-sdk-dev plugin details:');
      console.log('  Name:', result.plugin.name);
      console.log('  Commands:', result.plugin.commands);
      console.log('  Agents:', result.plugin.agents);
      console.log('  Skills:', result.plugin.skills);

      expect(result.plugin.name).toBe('agent-sdk-dev');

      // Should have at least commands or agents or skills
      const totalComponents =
        (result.plugin.commands?.length || 0) +
        (result.plugin.agents?.length || 0) +
        (result.plugin.skills?.length || 0);

      expect(totalComponents).toBeGreaterThan(0);
    });

    it('should verify all paths are normalized (no ./ prefix)', async () => {
      if (!existsSync(marketplacePath)) {
        console.log('Skipping: marketplace not found');
        return;
      }

      const results = await discoverPlugins({
        pluginDir: marketplacePath,
        verbose: false
      });

      console.log('\n✅ Verifying path normalization across', results.length, 'plugins');

      results.forEach(result => {
        const p = result.plugin;

        // Check commands
        p.commands?.forEach(cmd => {
          expect(cmd).not.toMatch(/^\.\//);
        });

        // Check agents
        p.agents?.forEach(agent => {
          expect(agent).not.toMatch(/^\.\//);
        });

        // Check skills
        p.skills?.forEach(skill => {
          expect(skill).not.toMatch(/^\.\//);
        });
      });

      console.log('  ✅ All paths normalized correctly');
    });

    it('should handle plugins without plugin.json gracefully', async () => {
      if (!existsSync(marketplacePath)) {
        console.log('Skipping: marketplace not found');
        return;
      }

      const results = await discoverPlugins({
        pluginDir: marketplacePath,
        verbose: false
      });

      console.log('\n📋 Checking plugin.json handling:');

      results.forEach(result => {
        const p = result.plugin;

        // Plugin name should always be set (from plugin.json or directory name)
        expect(p.name).toBeTruthy();
        expect(typeof p.name).toBe('string');

        console.log(`  ${p.name}: ${result.warnings.length} warnings`);

        // Should not crash on missing or malformed plugin.json
        expect(result).toBeDefined();
      });
    });

    it('should generate valid registry-compatible output', async () => {
      if (!existsSync(marketplacePath)) {
        console.log('Skipping: marketplace not found');
        return;
      }

      const results = await discoverPlugins({
        pluginDir: marketplacePath,
        verbose: false
      });

      console.log('\n📊 Validating registry output format:');

      results.forEach(result => {
        const p = result.plugin;

        // Required fields
        expect(p.name).toBeTruthy();

        // Optional fields should be arrays if present
        if (p.commands) {
          expect(Array.isArray(p.commands)).toBe(true);
        }
        if (p.agents) {
          expect(Array.isArray(p.agents)).toBe(true);
        }
        if (p.skills) {
          expect(Array.isArray(p.skills)).toBe(true);
        }
        if (p.hooks) {
          expect(Array.isArray(p.hooks)).toBe(true);
        }
        if (p.mcps) {
          expect(Array.isArray(p.mcps)).toBe(true);
        }

        console.log(`  ✅ ${p.name}: valid registry format`);
      });
    });
  });

  describe('Performance on real data', () => {
    it('should discover all plugins in under 5 seconds', async () => {
      if (!existsSync(marketplacePath)) {
        console.log('Skipping: marketplace not found');
        return;
      }

      const startTime = Date.now();

      const results = await discoverPlugins({
        pluginDir: marketplacePath,
        verbose: false
      });

      const duration = Date.now() - startTime;

      console.log(`\n⚡ Discovery performance: ${duration}ms for ${results.length} plugins`);
      console.log(`   Average: ${Math.round(duration / results.length)}ms per plugin`);

      // Should be reasonably fast
      expect(duration).toBeLessThan(5000);
    });
  });

  describe('Comparison with expected structure', () => {
    it('should find expected number of components in feature-dev', async () => {
      const pluginPath = join(marketplacePath, 'feature-dev');

      if (!existsSync(pluginPath)) {
        console.log('Skipping: feature-dev plugin not found');
        return;
      }

      const result = await discoverSinglePlugin(pluginPath);

      console.log('\n📐 feature-dev component counts:');
      console.log(`  Commands: ${result.plugin.commands?.length || 0}`);
      console.log(`  Agents: ${result.plugin.agents?.length || 0}`);
      console.log(`  Skills: ${result.plugin.skills?.length || 0}`);

      // feature-dev should have:
      // - 1 command (/feature-dev)
      // - 3 agents (code-explorer, code-architect, code-reviewer)

      expect(result.plugin.commands?.length).toBeGreaterThanOrEqual(1);
      expect(result.plugin.agents?.length).toBeGreaterThanOrEqual(3);
    });

    it('should extract correct component names from paths', async () => {
      const pluginPath = join(marketplacePath, 'feature-dev');

      if (!existsSync(pluginPath)) {
        console.log('Skipping: feature-dev plugin not found');
        return;
      }

      const result = await discoverSinglePlugin(pluginPath);

      console.log('\n🏷️  Component extraction verification:');

      // Commands should have .md extension
      result.plugin.commands?.forEach(cmd => {
        expect(cmd).toMatch(/\.md$/);
        console.log(`  Command: ${cmd}`);
      });

      // Agents should have .md extension and be in agents/ directory
      result.plugin.agents?.forEach(agent => {
        expect(agent).toMatch(/\.md$/);
        console.log(`  Agent: ${agent}`);
      });

      // All paths should be relative (no leading /)
      [...(result.plugin.commands || []), ...(result.plugin.agents || [])].forEach(path => {
        expect(path).not.toMatch(/^\//);
      });
    });
  });
});
