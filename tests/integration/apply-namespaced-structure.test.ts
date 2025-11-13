import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { execSync } from 'child_process';
import { existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'fs';
import { join } from 'path';

describe('Apply Command - Namespaced Structure', () => {
  const fixtureDir = join(__dirname, '../fixtures/namespaced-test');
  const marketplaceDir = join(fixtureDir, 'marketplace/plugins');
  const outputDir = join(fixtureDir, 'output/curated');
  const activeConfigPath = join(fixtureDir, 'active-config.json');

  beforeEach(() => {
    if (existsSync(fixtureDir)) {
      rmSync(fixtureDir, { recursive: true, force: true });
    }

    // Create two plugins with same-named files
    const plugin1Dir = join(marketplaceDir, 'plugin-one');
    mkdirSync(join(plugin1Dir, 'commands'), { recursive: true });
    mkdirSync(join(plugin1Dir, 'agents'), { recursive: true });
    writeFileSync(join(plugin1Dir, 'commands/setup.md'), '# Plugin One Setup');
    writeFileSync(join(plugin1Dir, 'agents/helper.md'), '# Plugin One Helper');

    const plugin2Dir = join(marketplaceDir, 'plugin-two');
    mkdirSync(join(plugin2Dir, 'commands'), { recursive: true });
    mkdirSync(join(plugin2Dir, 'agents'), { recursive: true });
    writeFileSync(join(plugin2Dir, 'commands/setup.md'), '# Plugin Two Setup');
    writeFileSync(join(plugin2Dir, 'agents/helper.md'), '# Plugin Two Helper');

    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin-one',
          source: plugin1Dir,
          commands: ['commands/setup.md'],
          agents: ['agents/helper.md'],
          skills: [],
          hooks: [],
          mcps: []
        },
        {
          name: 'plugin-two',
          source: plugin2Dir,
          commands: ['commands/setup.md'],
          agents: ['agents/helper.md'],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));
  });

  afterEach(() => {
    if (existsSync(fixtureDir)) {
      rmSync(fixtureDir, { recursive: true, force: true });
    }
  });

  it('should create single plugin structure without plugins subdirectory', async () => {
    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd() }
    );

    // Should have plugin.json
    expect(existsSync(join(outputDir, '.claude-plugin/plugin.json'))).toBe(true);

    // Should have marketplace.json
    expect(existsSync(join(outputDir, '.claude-plugin/marketplace.json'))).toBe(true);

    // Should NOT have plugins/ subdirectory
    expect(existsSync(join(outputDir, 'plugins'))).toBe(false);
  });

  it('should namespace commands by plugin name', async () => {
    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd() }
    );

    // Both files should exist in namespaced paths
    const file1 = join(outputDir, 'commands/plugin-one/setup.md');
    const file2 = join(outputDir, 'commands/plugin-two/setup.md');

    expect(existsSync(file1)).toBe(true);
    expect(existsSync(file2)).toBe(true);

    // Content should be different
    const content1 = readFileSync(file1, 'utf-8');
    const content2 = readFileSync(file2, 'utf-8');

    expect(content1).toContain('Plugin One Setup');
    expect(content2).toContain('Plugin Two Setup');
  });

  it('should namespace agents by plugin name', async () => {
    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd() }
    );

    const file1 = join(outputDir, 'agents/plugin-one/helper.md');
    const file2 = join(outputDir, 'agents/plugin-two/helper.md');

    expect(existsSync(file1)).toBe(true);
    expect(existsSync(file2)).toBe(true);

    const content1 = readFileSync(file1, 'utf-8');
    const content2 = readFileSync(file2, 'utf-8');

    expect(content1).toContain('Plugin One Helper');
    expect(content2).toContain('Plugin Two Helper');
  });

  it('should place merged hooks at root level', async () => {
    // Add hooks to config
    const config = JSON.parse(readFileSync(activeConfigPath, 'utf-8'));
    config.plugins[0].hooks = [
      {
        id: 'plugin-one:PreToolUse:0',
        event: 'PreToolUse',
        config: { type: 'command', command: 'hook1.py' }
      }
    ];
    writeFileSync(activeConfigPath, JSON.stringify(config, null, 2));

    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd() }
    );

    // Hooks at root level
    const hooksPath = join(outputDir, 'hooks/hooks.json');
    expect(existsSync(hooksPath)).toBe(true);

    // NOT in plugin subdirectories
    expect(existsSync(join(outputDir, 'plugins/plugin-one/hooks/hooks.json'))).toBe(false);
  });

  it('should place merged MCPs at root level', async () => {
    // Add MCPs to config
    const config = JSON.parse(readFileSync(activeConfigPath, 'utf-8'));
    config.plugins[0].mcps = [
      {
        id: 'plugin-one:filesystem',
        name: 'filesystem',
        config: { command: 'npx', args: ['mcp'] }
      }
    ];
    writeFileSync(activeConfigPath, JSON.stringify(config, null, 2));

    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd() }
    );

    // MCPs at root level
    const mcpPath = join(outputDir, '.mcp.json');
    expect(existsSync(mcpPath)).toBe(true);

    // NOT in plugin subdirectories
    expect(existsSync(join(outputDir, 'plugins/plugin-one/.mcp.json'))).toBe(false);
  });

  it('should create single plugin manifest with correct schema', async () => {
    // Add a hook to ensure hooks field is present
    const config = JSON.parse(readFileSync(activeConfigPath, 'utf-8'));
    config.plugins[0].hooks = [
      {
        id: 'plugin-one:PreToolUse:0',
        event: 'PreToolUse',
        config: { type: 'command', command: 'hook1.py' }
      }
    ];
    writeFileSync(activeConfigPath, JSON.stringify(config, null, 2));

    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd() }
    );

    const manifestPath = join(outputDir, '.claude-plugin/plugin.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));

    // Required fields
    expect(manifest.name).toBe('curated');
    expect(manifest.version).toBe('1.0.0');
    expect(manifest.description).toBeDefined();

    // Hooks should NOT be present (auto-discovered from hooks/hooks.json)
    expect(manifest).not.toHaveProperty('hooks');

    // Commands and agents should NOT be present (auto-discovered)
    expect(manifest).not.toHaveProperty('commands');
    expect(manifest).not.toHaveProperty('agents');

    // Should NOT have "components" field
    expect(manifest).not.toHaveProperty('components');
  });

  it('should create marketplace.json referencing curated plugin', async () => {
    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd() }
    );

    const marketplacePath = join(outputDir, '.claude-plugin/marketplace.json');
    expect(existsSync(marketplacePath)).toBe(true);

    const marketplace = JSON.parse(readFileSync(marketplacePath, 'utf-8'));

    // Required fields per Claude Code schema
    expect(marketplace.name).toBe('curated');
    expect(marketplace.owner).toMatchObject({
      name: expect.any(String),
      email: expect.any(String)
    });
    expect(marketplace.plugins).toHaveLength(1);

    // Plugin should use "source" not "path"
    expect(marketplace.plugins[0]).toMatchObject({
      name: 'curated',
      source: './',
      version: '1.0.0'
    });

    // Should NOT have "path" field
    expect(marketplace.plugins[0]).not.toHaveProperty('path');
  });
});
