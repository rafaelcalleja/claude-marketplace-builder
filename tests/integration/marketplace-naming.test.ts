/**
 * Integration Tests: Marketplace Naming Conflicts
 *
 * Tests that marketplaces from different sources with the same name
 * don't conflict with each other.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { addMarketplace } from '../../src/commands/add-marketplace';
import { loadRegistry } from '../../src/lib/registry';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'fs';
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

describe('Marketplace Naming Conflicts', () => {
  let testDir: string;
  let registryPath: string;
  let marketplacesDir: string;

  beforeEach(() => {
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'marketplace-naming-test-' + timestamp);
    registryPath = join(testDir, 'registry.json');
    marketplacesDir = join(testDir, 'marketplaces');
    mkdirSync(testDir, { recursive: true });

    // Suppress console output
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  it('should handle two marketplaces with same repo name but different owners', async () => {
    // Mock git clone to simulate cloning from different sources
    const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
      .mockImplementation(async (repo: string, localPath: string) => {
        // Simulate git clone by creating marketplace structure
        mkdirSync(localPath, { recursive: true });

        // Create different plugins based on the repo URL
        let pluginName: string;
        if (repo.includes('github.com/org-a/')) {
          pluginName = 'plugin-from-org-a';
        } else if (repo.includes('github.com/org-b/')) {
          pluginName = 'plugin-from-org-b';
        } else {
          pluginName = 'unknown-plugin';
        }

        const pluginDir = join(localPath, 'plugins', pluginName);
        mkdirSync(join(pluginDir, 'commands'), { recursive: true });
        writeFileSync(join(pluginDir, 'commands', 'test.md'), `# Test from ${pluginName}`);

        // Create marketplace.json
        const marketplaceJson = {
          name: 'marketplace',
          plugins: [{ source: `./plugins/${pluginName}` }]
        };

        writeFileSync(
          join(localPath, 'marketplace.json'),
          JSON.stringify(marketplaceJson, null, 2)
        );
      });

    mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

    // Add first marketplace from org-a/marketplace
    await addMarketplace({
      source: 'https://github.com/org-a/marketplace.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    // Add second marketplace from org-b/marketplace (same repo name, different owner)
    await addMarketplace({
      source: 'https://github.com/org-b/marketplace.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    // Verify both clones happened
    expect(mockClone).toHaveBeenCalledTimes(2);

    // Verify both marketplaces were processed
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(2);

    // Verify plugins from both marketplaces exist
    const pluginA = registry.plugins.find(p => p.name === 'plugin-from-org-a');
    const pluginB = registry.plugins.find(p => p.name === 'plugin-from-org-b');

    // toBeDefined() es redundante aquí - si no existen, el test falla en expect().toHaveLength(2)
    // que ya verificó que hay exactamente 2 plugins. El test real es que AMBOS nombres existen.
    expect(pluginA?.name).toBe('plugin-from-org-a');
    expect(pluginB?.name).toBe('plugin-from-org-b');
  });

  it('should create unique directories for marketplaces with same name', async () => {
    const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
      .mockImplementation(async (repo: string, localPath: string) => {
        mkdirSync(localPath, { recursive: true });

        const pluginDir = join(localPath, 'plugin');
        mkdirSync(join(pluginDir, 'commands'), { recursive: true });

        // Mark which source this came from
        const source = repo.includes('source-a') ? 'a' : 'b';
        writeFileSync(join(pluginDir, 'commands', `test-${source}.md`), `# Test ${source}`);

        const marketplaceJson = {
          plugins: [{ source: './plugin' }]
        };

        writeFileSync(
          join(localPath, 'marketplace.json'),
          JSON.stringify(marketplaceJson, null, 2)
        );
      });

    mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

    // Add marketplaces with same repo name from different sources
    await addMarketplace({
      source: 'https://github.com/source-a/awesome-plugins.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    await addMarketplace({
      source: 'https://github.com/source-b/awesome-plugins.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    // Verify both plugins were added (they would have same name "plugin" but different sources)
    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(2);

    // Both should have different source paths
    const sources = registry.plugins.map(p => p.source);
    expect(sources[0]).not.toBe(sources[1]);
  });

  it('should handle SSH URLs with same repo name', async () => {
    const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
      .mockImplementation(async (repo: string, localPath: string) => {
        mkdirSync(localPath, { recursive: true });

        const pluginDir = join(localPath, 'plugin');
        mkdirSync(join(pluginDir, 'commands'), { recursive: true });

        const isOrgX = repo.includes('org-x');
        writeFileSync(
          join(pluginDir, 'commands', 'test.md'),
          `# From ${isOrgX ? 'X' : 'Y'}`
        );

        const marketplaceJson = {
          plugins: [{ source: './plugin' }]
        };

        writeFileSync(
          join(localPath, 'marketplace.json'),
          JSON.stringify(marketplaceJson, null, 2)
        );
      });

    mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

    // Add marketplaces using SSH URLs
    await addMarketplace({
      source: 'git@github.com:org-x/plugins.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    await addMarketplace({
      source: 'git@github.com:org-y/plugins.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(2);
  });

  it('should prevent directory collision by using unique names', async () => {
    const clonedPaths: string[] = [];

    const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>()
      .mockImplementation(async (_repo: string, localPath: string) => {
        clonedPaths.push(localPath);
        mkdirSync(localPath, { recursive: true });

        const pluginDir = join(localPath, 'plugin');
        mkdirSync(join(pluginDir, 'commands'), { recursive: true });
        writeFileSync(join(pluginDir, 'commands', 'test.md'), '# Test');

        const marketplaceJson = {
          plugins: [{ source: './plugin' }]
        };

        writeFileSync(
          join(localPath, 'marketplace.json'),
          JSON.stringify(marketplaceJson, null, 2)
        );
      });

    mockSimpleGit.mockReturnValue({ clone: mockClone } as unknown as SimpleGit);

    // Add three marketplaces all named "marketplace" from different owners
    await addMarketplace({
      source: 'https://github.com/company-a/marketplace.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    await addMarketplace({
      source: 'https://github.com/company-b/marketplace.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    await addMarketplace({
      source: 'https://github.com/company-c/marketplace.git',
      marketplaceDir: marketplacesDir,
      registryPath,
      skipPrompts: true
    });

    // All three should have been cloned to different paths
    expect(clonedPaths).toHaveLength(3);
    expect(new Set(clonedPaths).size).toBe(3); // All unique

    const registry = await loadRegistry(registryPath);
    expect(registry.plugins).toHaveLength(3);
  });
});
