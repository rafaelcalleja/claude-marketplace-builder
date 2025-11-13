/**
 * Add-Plugin Command
 *
 * Adds a plugin to the registry from a git URL or local path.
 * Handles plugin discovery, conflict detection, and registry updates.
 */

import { existsSync } from 'fs';
import { resolve, isAbsolute, join } from 'path';
import chalk from 'chalk';
import { cloneRepository, isGitRepository } from '../lib/git-ops';
import { discoverSinglePlugin } from './discover';
import { loadRegistry, saveRegistry, validateRegistry } from '../lib/registry';
import { copyDirectory } from '../lib/filesystem';
import { DiscoveryError, GitError, RegistryError } from '../lib/errors';
import type { Registry } from '../lib/types';

/**
 * Add-plugin options
 */
export interface AddPluginOptions {
  /** Git URL or local path to plugin */
  source: string;
  /** Target directory for cloned plugins (only for git URLs) */
  pluginDir?: string;
  /** Registry file path */
  registryPath?: string;
  /** Conflict resolution strategy */
  onConflict?: 'overwrite' | 'skip' | 'prompt';
  /** Whether to skip user prompts */
  skipPrompts?: boolean;
}

/**
 * Conflict resolution result
 */
export interface ConflictResolution {
  action: 'overwrite' | 'skip';
  pluginName: string;
}

/**
 * Add a plugin to the registry
 *
 * @param options - Add-plugin options
 * @returns The updated registry
 */
export async function addPlugin(
  options: AddPluginOptions
): Promise<Registry> {
  const {
    source,
    pluginDir = './plugins',
    registryPath = './registry.json',
    onConflict = 'prompt',
    skipPrompts = false
  } = options;

  try {
    // Determine if source is a git URL or local path
    const isGitUrl = isValidGitUrl(source);
    let pluginPath: string;
    let shouldCopyPlugin = false;

    if (isGitUrl) {
      // Clone git repository - this already puts it in pluginDir
      console.log(chalk.blue(`Cloning plugin from ${source}...`));
      pluginPath = await clonePluginFromGit(source, pluginDir);
      console.log(chalk.green(`✓ Cloned to ${pluginPath}`));
    } else {
      // Use local path for discovery
      pluginPath = resolveLocalPath(source);
      console.log(chalk.blue(`Adding plugin from local path: ${pluginPath}`));
      // We'll need to copy the plugin after discovery
      shouldCopyPlugin = true;
    }

    // Discover plugin components
    console.log(chalk.blue('Discovering plugin components...'));

    // Discover the single plugin at the specified path
    const discovery = await discoverSinglePlugin(pluginPath, false);
    const discoveredPlugin = discovery.plugin;

    console.log(chalk.green(`✓ Discovered plugin: ${discoveredPlugin.name}`));

    // Copy plugin to pluginDir if it's a local path
    if (shouldCopyPlugin) {
      const targetPath = join(pluginDir, discoveredPlugin.name);

      if (!existsSync(targetPath)) {
        console.log(chalk.blue(`Copying plugin to ${targetPath}...`));
        await copyDirectory(pluginPath, targetPath);
        console.log(chalk.green(`✓ Plugin copied to ${targetPath}`));
      } else {
        console.log(chalk.yellow(`Plugin directory already exists at ${targetPath}`));
      }

      // NOTE: We do NOT update discoveredPlugin.source here!
      // The source must remain the original path for conflict detection.
      // Multiple plugins with the same name from different sources should coexist.
    }

    // Load existing registry
    let registry: Registry;
    try {
      registry = await loadRegistry(registryPath);
    } catch (error) {
      // Registry doesn't exist, create new one
      if (error instanceof RegistryError && error.message.includes('not found')) {
        console.log(chalk.yellow('Registry not found, creating new one'));
        registry = { version: '1.0', plugins: [] };
      } else {
        throw error;
      }
    }

    // Check for conflicts - plugins are uniquely identified by name AND source
    // This allows multiple plugins with the same name from different sources
    const existingIndex = registry.plugins.findIndex(
      p => p.name === discoveredPlugin.name && p.source === discoveredPlugin.source
    );

    if (existingIndex !== -1) {
      console.log(chalk.yellow(`⚠ Plugin "${discoveredPlugin.name}" from ${discoveredPlugin.source} already exists in registry`));

      let resolution: ConflictResolution;
      if (skipPrompts || onConflict !== 'prompt') {
        resolution = {
          action: onConflict === 'overwrite' ? 'overwrite' : 'skip',
          pluginName: discoveredPlugin.name
        };
      } else {
        // In a real implementation, this would prompt the user
        // For now, default to skip
        resolution = { action: 'skip', pluginName: discoveredPlugin.name };
      }

      if (resolution.action === 'skip') {
        console.log(chalk.yellow(`Skipping "${discoveredPlugin.name}" from ${discoveredPlugin.source}`));
        return registry;
      } else {
        console.log(chalk.yellow(`Overwriting "${discoveredPlugin.name}" from ${discoveredPlugin.source}`));
        registry.plugins[existingIndex] = discoveredPlugin;
      }
    } else {
      // Add new plugin (unique by name+source combination)
      registry.plugins.push(discoveredPlugin);
    }

    // Validate and save registry
    validateRegistry(registry);
    await saveRegistry(registry, registryPath);

    console.log(chalk.green(`✓ Plugin "${discoveredPlugin.name}" added to registry`));
    console.log(chalk.cyan(`  Commands: ${discoveredPlugin.commands?.length || 0}`));
    console.log(chalk.cyan(`  Agents:   ${discoveredPlugin.agents?.length || 0}`));
    console.log(chalk.cyan(`  Skills:   ${discoveredPlugin.skills?.length || 0}`));
    console.log(chalk.cyan(`  Hooks:    ${discoveredPlugin.hooks?.length || 0}`));
    console.log(chalk.cyan(`  MCPs:     ${discoveredPlugin.mcps?.length || 0}`));

    return registry;
  } catch (error: unknown) {
    if (error instanceof GitError || error instanceof DiscoveryError || error instanceof RegistryError) {
      throw error;
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to add plugin: ${errorMessage}`);
  }
}

/**
 * Clone a plugin from a git URL
 */
async function clonePluginFromGit(
  gitUrl: string,
  pluginDir: string
): Promise<string> {
  // Extract plugin name from URL (last part before .git)
  const urlParts = gitUrl.replace(/\.git$/, '').split('/');
  const pluginName = urlParts[urlParts.length - 1];

  const targetPath = resolve(pluginDir, pluginName);

  // Clone the repository
  await cloneRepository(gitUrl, targetPath);

  return targetPath;
}

/**
 * Resolve and validate a local path
 */
function resolveLocalPath(localPath: string): string {
  const resolved = isAbsolute(localPath) ? localPath : resolve(process.cwd(), localPath);

  if (!existsSync(resolved)) {
    throw new DiscoveryError(`Local path does not exist: ${resolved}`);
  }

  // Check if it's a git repository (optional but nice to know)
  const isGit = isGitRepository(resolved);
  if (isGit) {
    console.log(chalk.cyan('  (detected git repository)'));
  }

  return resolved;
}

/**
 * Validate if a string is a valid git URL
 *
 * Supports:
 * - https:// URLs
 * - git:// URLs
 * - ssh URLs (git@...)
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
