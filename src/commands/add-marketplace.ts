/**
 * Add-Marketplace Command
 *
 * Adds all plugins from a marketplace (collection of plugins).
 * A marketplace is a repository containing a marketplace.json file
 * that lists multiple plugins to be added.
 */

import { existsSync } from 'fs';
import { join, resolve, isAbsolute } from 'path';
import chalk from 'chalk';
import { cloneRepository } from '../lib/git-ops';
import { addPlugin } from './add-plugin';
import { readJSON } from '../lib/filesystem';
import { loadRegistry } from '../lib/registry';
import { DiscoveryError, GitError, RegistryError } from '../lib/errors';
import type { Registry } from '../lib/types';

/**
 * Marketplace metadata structure
 */
export interface MarketplaceMetadata {
  name?: string;
  description?: string;
  version?: string;
  plugins: MarketplacePlugin[];
}

/**
 * Plugin entry in marketplace.json
 */
export interface MarketplacePlugin {
  source: string;
  name?: string;
  description?: string;
}

/**
 * Add-marketplace options
 */
export interface AddMarketplaceOptions {
  /** Git URL or local path to marketplace */
  source: string;
  /** Target directory for cloned marketplace (only for git URLs) */
  marketplaceDir?: string;
  /** Target directory for installed plugins */
  pluginDir?: string;
  /** Registry file path */
  registryPath?: string;
  /** Whether to skip prompts for conflicts */
  skipPrompts?: boolean;
  /** Conflict resolution strategy */
  onConflict?: 'overwrite' | 'skip' | 'prompt';
}

/**
 * Add all plugins from a marketplace
 *
 * @param options - Add-marketplace options
 * @returns The updated registry
 */
export async function addMarketplace(
  options: AddMarketplaceOptions
): Promise<Registry> {
  const {
    source,
    marketplaceDir = './marketplaces',
    pluginDir = './plugins',
    registryPath = './registry.json',
    skipPrompts = false,
    onConflict = 'prompt'
  } = options;

  let marketplacePath: string;

  try {
    // Determine if source is a git URL or local path
    const isGitUrl = isValidGitUrl(source);

    if (isGitUrl) {
      // Clone marketplace repository
      console.log(chalk.blue(`📥 Cloning marketplace from ${source}...`));
      marketplacePath = await cloneMarketplace(source, marketplaceDir);
      console.log(chalk.green(`✓ Cloned to ${marketplacePath}`));
    } else {
      // Use local path
      marketplacePath = resolveLocalPath(source);
      console.log(chalk.blue(`📦 Processing marketplace at: ${marketplacePath}`));
    }

    // Load marketplace.json or plugin.json
    // Try multiple locations:
    // 1. .claude-plugin/marketplace.json
    // 2. .claude-plugin/plugin.json (fallback for compatibility)
    // 3. marketplace.json in root
    const marketplaceFile = join(marketplacePath, '.claude-plugin', 'marketplace.json');
    const pluginFile = join(marketplacePath, '.claude-plugin', 'plugin.json');
    const rootMarketplaceFile = join(marketplacePath, 'marketplace.json');

    let metadataFile: string;
    if (existsSync(marketplaceFile)) {
      metadataFile = marketplaceFile;
    } else if (existsSync(pluginFile)) {
      metadataFile = pluginFile;
    } else if (existsSync(rootMarketplaceFile)) {
      metadataFile = rootMarketplaceFile;
    } else {
      throw new DiscoveryError(
        `No marketplace metadata found at ${marketplaceFile}, ${pluginFile}, or ${rootMarketplaceFile}`
      );
    }

    const marketplaceMetadata = await readJSON<MarketplaceMetadata>(metadataFile);

    // Determine plugin sources: either from metadata or by auto-discovering plugins/ directory
    let pluginSources: string[] = [];

    if (marketplaceMetadata.plugins && Array.isArray(marketplaceMetadata.plugins)) {
      // Use explicit plugin list from metadata
      pluginSources = marketplaceMetadata.plugins.map(p => p.source).filter(Boolean);
    } else {
      // Auto-discover plugins in plugins/ subdirectory
      const pluginsDir = join(marketplacePath, 'plugins');
      if (existsSync(pluginsDir)) {
        const { readdir } = await import('fs/promises');
        const entries = await readdir(pluginsDir, { withFileTypes: true });
        pluginSources = entries
          .filter(entry => entry.isDirectory())
          .map(entry => join('plugins', entry.name));
      }
    }

    if (pluginSources.length === 0) {
      console.log(chalk.yellow('No plugins found in marketplace'));
      return loadRegistry(registryPath);
    }

    console.log(chalk.blue(`\n📦 Processing ${pluginSources.length} plugins from marketplace...\n`));

    let successCount = 0;
    let skipCount = 0;
    let errorCount = 0;

    // Add each plugin from the marketplace
    for (const pluginSource of pluginSources) {
      try {
        let resolvedSource = pluginSource;

        // Resolve relative paths
        if (!isValidGitUrl(pluginSource)) {
          // It's a local path relative to marketplace
          const absolutePath = isAbsolute(pluginSource)
            ? pluginSource
            : resolve(marketplacePath, pluginSource);

          if (!existsSync(absolutePath)) {
            throw new DiscoveryError(`Plugin path does not exist: ${absolutePath}`);
          }

          resolvedSource = absolutePath;
        }

        console.log(chalk.cyan(`  Adding plugin from: ${pluginSource}`));

        // Add the plugin
        await addPlugin({
          source: resolvedSource,
          pluginDir,
          registryPath,
          skipPrompts,
          onConflict
        });

        successCount++;
      } catch (error: unknown) {
        errorCount++;
        const errorMessage = error instanceof Error ? error.message : String(error);

        if (error instanceof RegistryError && errorMessage.includes('already exists')) {
          console.log(chalk.yellow(`  ⚠️  Plugin already exists, skipping`));
          skipCount++;
        } else {
          console.log(chalk.red(`  ✖ Failed to add plugin: ${errorMessage}`));
        }
      }
    }

    // Summary
    console.log(chalk.green(`\n✓ Marketplace processing complete`));
    console.log(chalk.cyan(`  Successfully added: ${successCount}`));
    if (skipCount > 0) {
      console.log(chalk.yellow(`  Skipped: ${skipCount}`));
    }
    if (errorCount > 0) {
      console.log(chalk.red(`  Errors: ${errorCount}`));
    }

    // Return the updated registry by loading it
    return loadRegistry(registryPath);

  } catch (error: unknown) {
    if (error instanceof GitError || error instanceof DiscoveryError || error instanceof RegistryError) {
      throw error;
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to add marketplace: ${errorMessage}`);
  }
}

/**
 * Clone a marketplace from a git URL
 */
async function cloneMarketplace(
  gitUrl: string,
  marketplaceDir: string
): Promise<string> {
  // Extract owner and repo from URL
  // Structure: marketplaces/owner/repo
  const { owner, repo } = extractOwnerAndRepo(gitUrl);

  const targetPath = resolve(marketplaceDir, owner, repo);

  // Clone the repository
  await cloneRepository(gitUrl, targetPath);

  return targetPath;
}

/**
 * Extract owner and repo from a git URL
 *
 * Examples:
 * - https://github.com/org-a/marketplace.git -> { owner: 'org-a', repo: 'marketplace' }
 * - git@github.com:owner/repo.git -> { owner: 'owner', repo: 'repo' }
 * - https://gitlab.com/company/team/project.git -> { owner: 'team', repo: 'project' }
 */
function extractOwnerAndRepo(gitUrl: string): { owner: string; repo: string } {
  // Remove .git extension
  let cleanUrl = gitUrl.replace(/\.git$/, '');

  // Handle SSH format: git@github.com:owner/repo
  if (cleanUrl.includes('@') && cleanUrl.includes(':')) {
    // Extract the part after the colon: owner/repo
    cleanUrl = cleanUrl.split(':')[1];
  } else {
    // Handle HTTPS/HTTP format: remove protocol and domain
    // https://github.com/owner/repo -> owner/repo
    cleanUrl = cleanUrl.replace(/^https?:\/\//, '');
    cleanUrl = cleanUrl.replace(/^git:\/\//, '');

    // Remove domain (everything up to first slash after domain)
    const parts = cleanUrl.split('/');
    if (parts.length > 2) {
      // Skip domain, take the rest
      cleanUrl = parts.slice(1).join('/');
    }
  }

  // Now we have something like: owner/repo or org/team/project
  const pathParts = cleanUrl.split('/').filter(p => p.length > 0);

  // Take last 2 parts (owner and repo)
  // For nested paths like org/team/project, use team/project
  if (pathParts.length >= 2) {
    const owner = pathParts[pathParts.length - 2];
    const repo = pathParts[pathParts.length - 1];
    return { owner, repo };
  } else if (pathParts.length === 1) {
    // Fallback: use 'default' as owner
    return { owner: 'default', repo: pathParts[0] };
  }

  // Fallback: use timestamp to ensure uniqueness
  return { owner: 'unknown', repo: `marketplace-${Date.now()}` };
}

/**
 * Resolve and validate a local path
 */
function resolveLocalPath(localPath: string): string {
  const resolved = isAbsolute(localPath) ? localPath : resolve(process.cwd(), localPath);

  if (!existsSync(resolved)) {
    throw new DiscoveryError(`Local path does not exist: ${resolved}`);
  }

  return resolved;
}

/**
 * Validate if a string is a valid git URL
 */
function isValidGitUrl(url: string): boolean {
  // HTTPS format: https://github.com/user/repo.git
  if (url.startsWith('https://') || url.startsWith('http://')) {
    return true;
  }

  // Git protocol: git://github.com/user/repo.git
  if (url.startsWith('git://')) {
    return true;
  }

  // SSH format: git@github.com:user/repo.git
  if (url.match(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+:[a-zA-Z0-9._/-]+$/)) {
    return true;
  }

  return false;
}