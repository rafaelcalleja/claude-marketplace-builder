/**
 * Apply Command
 *
 * Applies selected configuration to Claude Code by merging hooks and MCPs
 * from active-config.json. Creates complete plugin structure with all components.
 */

import { readFile, writeFile, mkdir, copyFile, cp } from 'fs/promises';
import { join, dirname, basename } from 'path';
import { existsSync } from 'fs';
import chalk from 'chalk';
import type { Registry, Plugin } from '../lib/types';

/**
 * Apply command options
 */
export interface ApplyOptions {
  /** Path to active-config.json (default: ./active-config.json) */
  configPath?: string;
  /** Output directory (default: ~/.claude/plugins/marketplaces/curated) */
  outputDir?: string;
  /** Show actions without executing */
  dryRun?: boolean;
  /** Show detailed output */
  verbose?: boolean;
}

/**
 * Apply selected configuration to Claude Code
 *
 * @param options - Apply options
 */
export async function applyConfig(options: ApplyOptions = {}): Promise<void> {
  const configPath = options.configPath || join(process.cwd(), 'active-config.json');
  const outputDir = options.outputDir || join(process.env.HOME!, '.claude/plugins/marketplaces/curated');

  if (options.verbose) {
    console.log(chalk.blue('\nApplying configuration...'));
  }

  // Load active config
  if (!existsSync(configPath)) {
    throw new Error(`Active config not found: ${configPath}`);
  }

  const content = await readFile(configPath, 'utf-8');
  const config: Registry = JSON.parse(content);

  if (options.verbose) {
    console.log(chalk.blue(`📥 Loading ${config.plugins.length} plugin(s) from ${configPath}`));
  }

  // Write outputs
  if (!options.dryRun) {
    // Create directory structure at ROOT level
    await mkdir(join(outputDir, '.claude-plugin'), { recursive: true });
    await mkdir(join(outputDir, 'commands'), { recursive: true });
    await mkdir(join(outputDir, 'agents'), { recursive: true });
    await mkdir(join(outputDir, 'skills'), { recursive: true });
    await mkdir(join(outputDir, 'hooks'), { recursive: true });

    // Copy components NAMESPACED by plugin
    for (const plugin of config.plugins) {
      if (options.verbose) {
        console.log(chalk.blue(`\n📦 Processing plugin: ${plugin.name}`));
      }

      // Commands: commands/{plugin-name}/{file}
      for (const cmd of plugin.commands || []) {
        const sourcePath = join(plugin.source!, cmd);
        const fileName = basename(cmd);
        const destPath = join(outputDir, 'commands', plugin.name, fileName);
        await copyComponent(sourcePath, destPath, options.verbose);
      }

      // Agents: agents/{plugin-name}/{file}
      for (const agent of plugin.agents || []) {
        const sourcePath = join(plugin.source!, agent);
        const fileName = basename(agent);
        const destPath = join(outputDir, 'agents', plugin.name, fileName);
        await copyComponent(sourcePath, destPath, options.verbose);
      }

      // Skills: skills/{plugin-name}/{skill-name}/ (NAMESPACED to avoid collisions)
      for (const skill of plugin.skills || []) {
        const sourcePath = join(plugin.source!, skill);
        const skillName = basename(skill);
        const destPath = join(outputDir, 'skills', plugin.name, skillName);
        await copyComponentRecursive(sourcePath, destPath, options.verbose);
      }

      if (options.verbose) {
        console.log(chalk.green(`✓ Plugin ${plugin.name} configured`));
      }
    }

    // Copy hook scripts
    await copyHookScripts(config.plugins, outputDir, options);

    // Merge hooks at ROOT level
    const mergedHooks = mergeHooks(config.plugins, options.verbose);
    if (Object.keys(mergedHooks.hooks || {}).length > 0) {
      await writeFile(
        join(outputDir, 'hooks/hooks.json'),
        JSON.stringify(mergedHooks, null, 2)
      );
    }

    // Merge MCPs at ROOT level
    const mergedMcps = mergeMcps(config.plugins, options.verbose);
    if (Object.keys(mergedMcps.mcpServers || {}).length > 0) {
      await writeFile(
        join(outputDir, '.mcp.json'),
        JSON.stringify(mergedMcps, null, 2)
      );
    }

    // Create SINGLE plugin manifest following Claude Code schema
    const totalMcps = Object.keys(mergedMcps.mcpServers || {}).length;

    const manifest: any = {
      name: 'curated',
      version: '1.0.0',
      description: 'Curated plugin components from marketplace'
    };

    // Only add mcpServers if MCPs exist and it's a CUSTOM path
    if (totalMcps > 0) {
      manifest.mcpServers = './.mcp.json';
    }

    // Don't add hooks - auto-discovered from hooks/hooks.json
    // Don't add commands - auto-discovered from commands/
    // Don't add agents - auto-discovered from agents/

    // MUST add skills explicitly because they're namespaced: skills/{plugin-name}/{skill-name}/
    // Collect all skills paths from all plugins
    const allSkillsPaths: string[] = [];
    for (const plugin of config.plugins) {
      for (const skill of plugin.skills || []) {
        const skillName = basename(skill);
        // Relative path from plugin root, with ./ prefix as per Claude Code schema
        allSkillsPaths.push(`./skills/${plugin.name}/${skillName}`);
      }
    }

    // Add skills array if any skills exist
    if (allSkillsPaths.length > 0) {
      manifest.skills = allSkillsPaths;
    }

    await writeFile(
      join(outputDir, '.claude-plugin/plugin.json'),
      JSON.stringify(manifest, null, 2)
    );

    // Create marketplace.json following Claude Code schema
    const marketplaceManifest = {
      name: 'curated',
      owner: {
        name: 'Curator',
        email: 'curator@local'
      },
      metadata: {
        description: 'Curated components from marketplace plugins',
        version: '1.0.0'
      },
      plugins: [
        {
          name: 'curated',
          source: './',
          version: '1.0.0'
        }
      ]
    };

    await writeFile(
      join(outputDir, '.claude-plugin/marketplace.json'),
      JSON.stringify(marketplaceManifest, null, 2)
    );

    console.log(chalk.green(`✓ Applied ${config.plugins.length} plugin(s) to ${outputDir}`));
  } else {
    // Dry run mode
    const mergedHooks = mergeHooks(config.plugins, options.verbose);
    const mergedMcps = mergeMcps(config.plugins, options.verbose);

    console.log(chalk.yellow('DRY RUN - No files written\n'));
    console.log(chalk.blue('Merged hooks.json:'));
    console.log(JSON.stringify(mergedHooks, null, 2));
    console.log(chalk.blue('\nMerged .mcp.json:'));
    console.log(JSON.stringify(mergedMcps, null, 2));
  }
}

/**
 * Merge hooks from multiple plugins
 * Groups by (event, matcher) pairs
 *
 * @param plugins - Array of plugins with hooks
 * @param verbose - Show detailed output
 * @returns Merged hooks.json format
 */
export function mergeHooks(plugins: Plugin[], verbose?: boolean): any {
  // Step 1: Group by (event, matcher)
  const grouped: Record<string, Record<string, any[]>> = {};

  for (const plugin of plugins) {
    for (const hook of plugin.hooks || []) {
      const event = hook.event;
      const matcher = hook.config.matcher || '';  // Normalize undefined/null to ''

      if (!grouped[event]) grouped[event] = {};
      if (!grouped[event][matcher]) grouped[event][matcher] = [];

      grouped[event][matcher].push({
        ...hook.config  // Preserve all fields
      });
    }
  }

  // Step 2: Convert to hooks.json format
  const output: any = { hooks: {} };

  for (const [event, matchers] of Object.entries(grouped)) {
    output.hooks[event] = [];

    for (const [matcher, hooks] of Object.entries(matchers)) {
      const entry: any = { hooks };
      if (matcher) entry.matcher = matcher;  // Only include if non-empty
      output.hooks[event].push(entry);
    }
  }

  if (verbose) {
    const hookCount = Object.values(grouped).reduce(
      (sum, matchers) => sum + Object.values(matchers).reduce(
        (s, hooks) => s + hooks.length, 0
      ), 0
    );
    console.log(chalk.green(`✓ Merged ${hookCount} hook(s)`));
  }

  return output;
}

/**
 * Merge MCPs from multiple plugins
 * Last write wins for name collisions
 *
 * @param plugins - Array of plugins with MCPs
 * @param verbose - Show detailed output
 * @returns Merged .mcp.json format
 */
export function mergeMcps(plugins: Plugin[], verbose?: boolean): any {
  const output: any = { mcpServers: {} };

  for (const plugin of plugins) {
    for (const mcp of plugin.mcps || []) {
      // Direct copy - last write wins for name collisions
      output.mcpServers[mcp.name] = mcp.config;
    }
  }

  if (verbose) {
    const mcpCount = Object.keys(output.mcpServers).length;
    console.log(chalk.green(`✓ Merged ${mcpCount} MCP server(s)`));
  }

  return output;
}


/**
 * Extract script paths from hook commands
 *
 * @param plugins - Array of plugins with hooks
 * @returns Map of relative script path -> source absolute path
 */
function extractHookScripts(plugins: Plugin[]): Map<string, string> {
  const scriptPaths = new Map<string, string>();

  for (const plugin of plugins) {
    for (const hook of plugin.hooks || []) {
      if (hook.config.type === 'command' && hook.config.command) {
        const cmd = hook.config.command;

        // Extract path from ${CLAUDE_PLUGIN_ROOT}/path/to/script.sh
        // Use \S+ to capture non-whitespace characters only (excludes arguments)
        const match = cmd.match(/\$\{CLAUDE_PLUGIN_ROOT\}\/(\S+)/);
        if (match) {
          const relativePath = match[1]; // e.g., "hooks-handlers/session-start.sh" (without args)
          const sourcePath = join(plugin.source!, relativePath);

          // Use relative path as key to avoid duplicates
          // Last plugin wins if same relative path
          scriptPaths.set(relativePath, sourcePath);
        }
      }
    }
  }

  return scriptPaths;
}

/**
 * Copy hook scripts referenced in hook commands
 *
 * @param plugins - Array of plugins with hooks
 * @param outputDir - Output directory
 * @param options - Apply options
 */
async function copyHookScripts(
  plugins: Plugin[],
  outputDir: string,
  options: ApplyOptions
): Promise<void> {
  const scripts = extractHookScripts(plugins);

  for (const [relativePath, sourcePath] of scripts.entries()) {
    const destPath = join(outputDir, relativePath);

    try {
      await mkdir(dirname(destPath), { recursive: true });
      await copyFile(sourcePath, destPath);

      if (options.verbose) {
        console.log(chalk.green(`  ✓ Copied hook script: ${relativePath}`));
      }
    } catch (error: any) {
      if (options.verbose) {
        console.warn(chalk.yellow(`  ⚠️  Could not copy hook script ${relativePath}: ${error.message}`));
      }
    }
  }
}

/**
 * Copy a single component file (command or agent)
 * Handles missing files gracefully
 *
 * @param sourcePath - Source file path
 * @param destPath - Destination file path
 * @param verbose - Show detailed output
 */
async function copyComponent(
  sourcePath: string,
  destPath: string,
  verbose?: boolean
): Promise<void> {
  try {
    // Ensure parent directory exists
    await mkdir(dirname(destPath), { recursive: true });

    // Copy file
    await copyFile(sourcePath, destPath);

    if (verbose) {
      console.log(chalk.green(`✓ Copied ${sourcePath} → ${destPath}`));
    }
  } catch (error: any) {
    if (verbose) {
      console.warn(chalk.yellow(`⚠️  Could not copy ${sourcePath}: ${error.message}`));
    }
    // Don't throw - allow other operations to continue
  }
}

/**
 * Copy a component directory recursively (for skills)
 * Handles missing directories gracefully
 *
 * @param sourcePath - Source directory path
 * @param destPath - Destination directory path
 * @param verbose - Show detailed output
 */
async function copyComponentRecursive(
  sourcePath: string,
  destPath: string,
  verbose?: boolean
): Promise<void> {
  try {
    // Ensure parent directory exists
    await mkdir(dirname(destPath), { recursive: true });

    // Copy directory recursively
    await cp(sourcePath, destPath, { recursive: true });

    if (verbose) {
      console.log(chalk.green(`✓ Copied ${sourcePath}/ → ${destPath}/`));
    }
  } catch (error: any) {
    if (verbose) {
      console.warn(chalk.yellow(`⚠️  Could not copy ${sourcePath}: ${error.message}`));
    }
    // Don't throw - allow other operations to continue
  }
}
