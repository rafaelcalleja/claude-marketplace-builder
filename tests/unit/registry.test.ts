import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  loadRegistry,
  saveRegistry,
  validateRegistry,
  filterRegistry,
  mergePlugins,
} from '../../src/lib/registry';
import { RegistryError } from '../../src/lib/errors';
import { Registry, Plugin } from '../../src/lib/types';

describe('Registry Operations', () => {
  let testDir: string;
  let originalCwd: string;

  beforeEach(async () => {
    testDir = join(tmpdir(), `registry-test-${Date.now()}-${Math.random()}`);
    await fs.mkdir(testDir, { recursive: true });
    originalCwd = process.cwd();
    process.chdir(testDir);
  });

  afterEach(async () => {
    process.chdir(originalCwd);
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('loadRegistry', () => {
    it('should load valid registry.json', async () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [
          { name: 'test-plugin', source: '/tmp/test', commands: ['cmd1.md'] },
        ],
      };

      await fs.writeFile('registry.json', JSON.stringify(registry), 'utf-8');

      const loaded = await loadRegistry();
      expect(loaded).toEqual(registry);
    });

    it('should throw RegistryError on missing file', async () => {
      await expect(loadRegistry()).rejects.toThrow(RegistryError);
      await expect(loadRegistry()).rejects.toThrow(/not found/);
    });

    it('should throw RegistryError on malformed JSON', async () => {
      await fs.writeFile('registry.json', '{ invalid', 'utf-8');

      await expect(loadRegistry()).rejects.toThrow(RegistryError);
    });

    it('should load from custom path', async () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [],
      };

      await fs.writeFile('custom.json', JSON.stringify(registry), 'utf-8');

      const loaded = await loadRegistry('custom.json');
      expect(loaded.version).toBe('1.0');
    });

    it('should validate loaded registry', async () => {
      const invalid = { invalid: 'data' };
      await fs.writeFile('registry.json', JSON.stringify(invalid), 'utf-8');

      await expect(loadRegistry()).rejects.toThrow(RegistryError);
      await expect(loadRegistry()).rejects.toThrow(/version/);
    });
  });

  describe('saveRegistry', () => {
    it('should save registry preserving format', async () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [
          {
            name: 'test-plugin',
            source: '/tmp/test',
            commands: ['cmd1.md'],
            agents: [],
            skills: [],
            hooks: [],
            mcps: [],
          },
        ],
      };

      await saveRegistry(registry);

      const content = await fs.readFile('registry.json', 'utf-8');
      const parsed = JSON.parse(content);
      expect(parsed).toEqual(registry);
    });

    it('should use 2-space indentation', async () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [{ name: 'test', commands: [] }],
      };

      await saveRegistry(registry);

      const content = await fs.readFile('registry.json', 'utf-8');
      expect(content).toContain('  "version"');
      expect(content).toContain('  "plugins"');
    });

    it('should validate before saving', async () => {
      const invalid: any = { invalid: 'data' };

      await expect(saveRegistry(invalid)).rejects.toThrow(RegistryError);
    });

    it('should save to custom path', async () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [],
      };

      await saveRegistry(registry, 'custom.json');

      const exists = await fs.access('custom.json').then(() => true).catch(() => false);
      expect(exists).toBe(true);
    });
  });

  describe('validateRegistry', () => {
    it('should accept valid registry', () => {
      const registry: Registry = {
        version: '1.0',
        plugins: [],
      };

      expect(() => validateRegistry(registry)).not.toThrow();
    });

    it('should reject null', () => {
      expect(() => validateRegistry(null)).toThrow(RegistryError);
    });

    it('should reject non-object', () => {
      expect(() => validateRegistry('string')).toThrow(RegistryError);
    });

    it('should reject missing version', () => {
      const invalid: any = { plugins: [] };
      expect(() => validateRegistry(invalid)).toThrow(RegistryError);
      expect(() => validateRegistry(invalid)).toThrow(/version/);
    });

    it('should reject missing plugins array', () => {
      const invalid: any = { version: '1.0' };
      expect(() => validateRegistry(invalid)).toThrow(RegistryError);
      expect(() => validateRegistry(invalid)).toThrow(/plugins array/);
    });

    it('should reject plugin without name', () => {
      const invalid: any = {
        version: '1.0',
        plugins: [{ source: '/tmp' }],
      };
      expect(() => validateRegistry(invalid)).toThrow(RegistryError);
      expect(() => validateRegistry(invalid)).toThrow(/name/);
    });
  });

  describe('filterRegistry', () => {
    const sampleRegistry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin-a',
          source: '/tmp/a',
          commands: ['commands/cmd1.md', 'commands/cmd2.md'],
          agents: ['agents/agent1.md'],
          skills: ['skills/skill1'],
          hooks: [{ id: 'plugin-a:SessionStart:0', event: 'SessionStart', config: { type: 'command', command: 'echo test', matcher: '' } }],
          mcps: [{ id: 'plugin-a:mcp1', name: 'mcp1', config: { command: 'npx', args: [] } }],
        },
        {
          name: 'plugin-b',
          source: '/tmp/b',
          commands: ['commands/cmd3.md'],
          agents: [],
          skills: [],
          hooks: [],
          mcps: [],
        },
      ],
    };

    it('should filter with selected IDs', () => {
      const selectedIds = new Set([
        'plugin-a:command:commands/cmd1.md',
        'plugin-b:command:commands/cmd3.md',
      ]);

      const filtered = filterRegistry(sampleRegistry, selectedIds);

      expect(filtered.plugins).toHaveLength(2);
      expect(filtered.plugins[0].commands).toEqual(['commands/cmd1.md']);
      expect(filtered.plugins[1].commands).toEqual(['commands/cmd3.md']);
    });

    it('should exclude empty plugins', () => {
      const selectedIds = new Set(['plugin-a:command:commands/cmd1.md']);

      const filtered = filterRegistry(sampleRegistry, selectedIds);

      expect(filtered.plugins).toHaveLength(1);
      expect(filtered.plugins[0].name).toBe('plugin-a');
    });

    it('should preserve version', () => {
      const selectedIds = new Set(['plugin-a:command:commands/cmd1.md']);

      const filtered = filterRegistry(sampleRegistry, selectedIds);

      expect(filtered.version).toBe('1.0');
    });

    it('should include empty arrays for unselected types', () => {
      const selectedIds = new Set(['plugin-a:command:commands/cmd1.md']);

      const filtered = filterRegistry(sampleRegistry, selectedIds);

      expect(filtered.plugins[0].commands).toEqual(['commands/cmd1.md']);
      expect(filtered.plugins[0].agents).toEqual([]);
      expect(filtered.plugins[0].skills).toEqual([]);
      expect(filtered.plugins[0].hooks).toEqual([]);
      expect(filtered.plugins[0].mcps).toEqual([]);
    });

    it('should filter hooks by index', () => {
      const selectedIds = new Set(['plugin-a:hook:SessionStart:0']);

      const filtered = filterRegistry(sampleRegistry, selectedIds);

      expect(filtered.plugins[0].hooks).toHaveLength(1);
      expect(filtered.plugins[0].hooks![0].event).toBe('SessionStart');
    });

    it('should not mutate input registry', () => {
      const original = JSON.parse(JSON.stringify(sampleRegistry));
      const selectedIds = new Set(['plugin-a:command:commands/cmd1.md']);

      filterRegistry(sampleRegistry, selectedIds);

      expect(sampleRegistry).toEqual(original);
    });
  });

  describe('mergePlugins', () => {
    const baseRegistry: Registry = {
      version: '1.0',
      plugins: [
        {
          name: 'existing',
          source: '/tmp/existing',
          commands: ['cmd1.md'],
          agents: [],
          skills: [],
          hooks: [],
          mcps: [],
        },
      ],
    };

    it('should add new plugin', () => {
      const newPlugin: Plugin = {
        name: 'new',
        source: '/tmp/new',
        commands: ['cmd2.md'],
      };

      const merged = mergePlugins(baseRegistry, [newPlugin]);

      expect(merged.plugins).toHaveLength(2);
      expect(merged.plugins[1].name).toBe('new');
    });

    it('should merge components for existing plugin', () => {
      const update: Plugin = {
        name: 'existing',
        commands: ['cmd2.md'],
      };

      const merged = mergePlugins(baseRegistry, [update]);

      expect(merged.plugins).toHaveLength(1);
      expect(merged.plugins[0].commands).toEqual(['cmd1.md', 'cmd2.md']);
    });

    it('should remove duplicates when merging', () => {
      const update: Plugin = {
        name: 'existing',
        commands: ['cmd1.md', 'cmd2.md'],
      };

      const merged = mergePlugins(baseRegistry, [update]);

      expect(merged.plugins[0].commands).toEqual(['cmd1.md', 'cmd2.md']);
    });

    it('should preserve source from new plugin if provided', () => {
      const update: Plugin = {
        name: 'existing',
        source: '/tmp/updated',
      };

      const merged = mergePlugins(baseRegistry, [update]);

      expect(merged.plugins[0].source).toBe('/tmp/updated');
    });

    it('should not mutate input registry', () => {
      const original = JSON.parse(JSON.stringify(baseRegistry));
      const newPlugin: Plugin = { name: 'new' };

      mergePlugins(baseRegistry, [newPlugin]);

      expect(baseRegistry).toEqual(original);
    });
  });
});
