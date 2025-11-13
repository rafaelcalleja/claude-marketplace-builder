/**
 * Discovery Command
 *
 * Scans plugin directories to discover all components:
 * - Commands (slash commands in .md files)
 * - Agents (agent definitions in .md files)
 * - Skills (skill directories)
 * - Hooks (hook configurations in hooks/hooks.json or settings.json)
 * - MCPs (MCP servers in .mcp.json)
 */

import { readdir, stat, readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join, basename } from 'path';
import glob from 'fast-glob';
import chalk from 'chalk';
import { DiscoveryError } from '../lib/errors';
import type { Plugin, Hook, Mcp, PluginJson } from '../lib/types';

/**
 * Discovery options
 */
export interface DiscoverOptions {
  /** Directory to scan for plugins */
  pluginDir: string;
  /** Whether to show verbose output */
  verbose?: boolean;
}

/**
 * Discovery result for a single plugin
 */
export interface DiscoveryResult {
  plugin: Plugin;
  warnings: string[];
}

/**
 * Discover all plugins in a directory
 *
 * @param options - Discovery options
 * @returns Array of discovered plugins with warnings
 */
export async function discoverPlugins(
  options: DiscoverOptions
): Promise<DiscoveryResult[]> {
  const { pluginDir, verbose = false } = options;

  try {
    // Validate plugin directory exists
    if (!existsSync(pluginDir)) {
      throw new DiscoveryError(
        `Plugin directory does not exist: ${pluginDir}`
      );
    }

    // Get all subdirectories (each is a potential plugin)
    const entries = await readdir(pluginDir, { withFileTypes: true });
    const pluginDirs = entries
      .filter(entry => entry.isDirectory())
      .map(entry => join(pluginDir, entry.name));

    if (pluginDirs.length === 0) {
      if (verbose) {
        console.log(chalk.yellow('No plugin directories found'));
      }
      return [];
    }

    // Discover components in each plugin directory
    const results: DiscoveryResult[] = [];
    for (const dir of pluginDirs) {
      const result = await discoverPlugin(dir, pluginDir, verbose);
      results.push(result);
    }

    // Print summary
    if (verbose) {
      printDiscoverySummary(results);
    }

    return results;
  } catch (error: unknown) {
    if (error instanceof DiscoveryError) {
      throw error;
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new DiscoveryError(`Failed to discover plugins: ${errorMessage}`);
  }
}

/**
 * Discover a single plugin directory
 *
 * @param pluginPath - Path to the specific plugin directory
 * @param verbose - Whether to show verbose output
 * @returns Discovery result for the single plugin
 */
export async function discoverSinglePlugin(
  pluginPath: string,
  verbose = false
): Promise<DiscoveryResult> {
  try {
    // Validate plugin directory exists
    if (!existsSync(pluginPath)) {
      throw new DiscoveryError(
        `Plugin directory does not exist: ${pluginPath}`
      );
    }

    // Discover the single plugin
    const result = await discoverPlugin(pluginPath, pluginPath, verbose);

    return result;
  } catch (error: unknown) {
    if (error instanceof DiscoveryError) {
      throw error;
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new DiscoveryError(`Failed to discover plugin: ${errorMessage}`);
  }
}

/**
 * Read and parse plugin.json configuration file
 *
 * @param pluginPath - Absolute path to plugin directory
 * @returns Parsed PluginJson or null if missing/malformed
 */
async function readPluginJson(
  pluginPath: string,
  warnings: string[]
): Promise<PluginJson | null> {
  try {
    const pluginJsonPath = join(pluginPath, '.claude-plugin', 'plugin.json');

    if (!existsSync(pluginJsonPath)) {
      return null;
    }

    const content = await readFile(pluginJsonPath, 'utf-8');
    const pluginJson = JSON.parse(content) as PluginJson;

    return pluginJson;
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('JSON')) {
      warnings.push('Invalid plugin.json format, using defaults');
    }
    return null;
  }
}

/**
 * Discover components in a single plugin directory
 */
async function discoverPlugin(
  pluginPath: string,
  _baseDir: string,
  verbose: boolean
): Promise<DiscoveryResult> {
  const warnings: string[] = [];

  // Read plugin.json first (Problem 2 - Foundational)
  const pluginJson = await readPluginJson(pluginPath, warnings);

  // Use plugin name from JSON or fallback to directory name
  const pluginName = pluginJson?.name ?? basename(pluginPath);

  if (verbose) {
    console.log(chalk.blue(`\nDiscovering plugin: ${pluginName}`));
  }

  // Check if directory is accessible
  try {
    await stat(pluginPath);
  } catch {
    warnings.push(`Cannot access directory: ${pluginPath}`);
    return {
      plugin: {
        name: pluginName,
        source: pluginPath,
        commands: [],
        agents: [],
        skills: [],
        hooks: [],
        mcps: []
      },
      warnings
    };
  }

  // Discover each component type (pass pluginJson to all - Problem 2)
  const commands = await discoverCommands(pluginPath, pluginJson, verbose);
  const agents = await discoverAgents(pluginPath, pluginJson, verbose);
  const skills = await discoverSkills(pluginPath, pluginJson, verbose);
  const hooks = await discoverHooks(pluginPath, pluginName, pluginJson, verbose);
  const mcps = await discoverMcps(pluginPath, pluginName, pluginJson, verbose);

  const plugin: Plugin = {
    name: pluginName,
    source: pluginPath,
    commands,
    agents,
    skills,
    hooks,
    mcps
  };

  return { plugin, warnings };
}

/**
 * Discover command files with custom path support
 * Implements array and string handling per Python implementation (Problem 5)
 */
/**
 * Normalize path: Remove leading './' for consistency
 */
function normalizePath(path: string): string {
  return path.replace(/^\.\//, '');
}

async function discoverCommands(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]> {
  try {
    const commandsPath = pluginJson?.commands;

    // Handle array of specific files (Problem 5)
    if (Array.isArray(commandsPath)) {
      const normalized = commandsPath.map(normalizePath);
      if (verbose && normalized.length > 0) {
        console.log(chalk.green(`  ✓ Found ${normalized.length} command(s) (from plugin.json)`));
      }
      return normalized;
    }

    // Handle custom directory path (Problem 5)
    const pattern = commandsPath
      ? `${commandsPath}/**/*.md`
      : 'commands/**/*.md';

    const files = await glob(pattern, {
      cwd: pluginPath,
      absolute: false,
      onlyFiles: true
    });

    const normalized = files.map(normalizePath);

    if (verbose && normalized.length > 0) {
      console.log(chalk.green(`  ✓ Found ${normalized.length} command(s)`));
    }

    return normalized;
  } catch {
    return [];
  }
}

/**
 * Discover agent files with custom path support
 * Implements array and string handling per Python implementation (Problem 5)
 */
async function discoverAgents(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]> {
  try {
    const agentsPath = pluginJson?.agents;

    // Handle array of specific files (Problem 5)
    if (Array.isArray(agentsPath)) {
      const normalized = agentsPath.map(normalizePath);
      if (verbose && normalized.length > 0) {
        console.log(chalk.green(`  ✓ Found ${normalized.length} agent(s) (from plugin.json)`));
      }
      return normalized;
    }

    // Handle custom directory path (Problem 5)
    const pattern = agentsPath
      ? `${agentsPath}/**/*.md`
      : 'agents/**/*.md';

    const files = await glob(pattern, {
      cwd: pluginPath,
      absolute: false,
      onlyFiles: true
    });

    const normalized = files.map(normalizePath);

    if (verbose && normalized.length > 0) {
      console.log(chalk.green(`  ✓ Found ${normalized.length} agent(s)`));
    }

    return normalized;
  } catch {
    return [];
  }
}

/**
 * Discover skill directories containing SKILL.md files
 * Implements correct validation per Python implementation (Problem 4)
 */
async function discoverSkills(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]> {
  try {
    // If explicitly defined in plugin.json, use that list
    if (pluginJson?.skills) {
      const normalized = pluginJson.skills.map(normalizePath);
      if (verbose && normalized.length > 0) {
        console.log(chalk.green(`  ✓ Found ${normalized.length} skill(s) (from plugin.json)`));
      }
      return normalized;
    }

    // Default: scan skills/ directory for SKILL.md files
    const skillsDir = join(pluginPath, 'skills');
    if (!existsSync(skillsDir)) {
      return [];
    }

    // Find folders with SKILL.md (Problem 4 - Python algorithm)
    const pattern = 'skills/*/SKILL.md';
    const skillFiles = await glob(pattern, {
      cwd: pluginPath,
      absolute: false,
      onlyFiles: true
    });

    // Extract parent directory from SKILL.md path
    const skills = skillFiles.map(skillPath => {
      // Remove /SKILL.md suffix to get directory
      return normalizePath(skillPath.replace(/\/SKILL\.md$/, ''));
    });

    if (verbose && skills.length > 0) {
      console.log(chalk.green(`  ✓ Found ${skills.length} skill(s)`));
    }

    return skills;
  } catch {
    return [];
  }
}

/**
 * Discover hooks from hooks/hooks.json or settings.json
 * Config fragments pattern - wraps complete configuration inline
 */
async function discoverHooks(
  pluginPath: string,
  pluginName: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Hook[]> {
  try {
    // File search order (Problem 1 + Problem 2):
    // 1. Custom path from plugin.json
    // 2. hooks/hooks.json
    // 3. settings.json
    let hooksFile: string | null = null;

    if (pluginJson?.hooks) {
      // Try custom path from plugin.json
      const customPath = join(pluginPath, pluginJson.hooks);
      if (existsSync(customPath)) {
        hooksFile = customPath;
      }
    }

    if (!hooksFile) {
      // Try standard locations
      const candidates = [
        join(pluginPath, 'hooks', 'hooks.json'),
        join(pluginPath, 'settings.json')
      ];

      for (const candidate of candidates) {
        if (existsSync(candidate)) {
          hooksFile = candidate;
          break;
        }
      }
    }

    if (!hooksFile) {
      return [];
    }

    const content = await readFile(hooksFile, 'utf-8');
    const hooksData = JSON.parse(content);

    // Wrap config instead of flattening
    const result: Hook[] = [];
    let index = 0;

    // Access hooks object: { "EventName": [...matchers], ... }
    const hooksObj = hooksData.hooks;
    if (!hooksObj || typeof hooksObj !== 'object') {
      return [];
    }

    // Level 1: Iterate over event names
    for (const [event, matchers] of Object.entries(hooksObj)) {
      if (!Array.isArray(matchers)) {
        continue;
      }

      // Level 2: Iterate over matcher objects
      for (const matcherObj of matchers) {
        if (!matcherObj || typeof matcherObj !== 'object') {
          continue;
        }

        const hooksList = matcherObj.hooks;
        if (!Array.isArray(hooksList)) {
          continue;
        }

        // Level 3: Iterate over hooks in this matcher
        for (const hookObj of hooksList) {
          if (!hookObj || typeof hookObj !== 'object') {
            continue;
          }

          // Filter: only include type="command" hooks
          if (hookObj.type === 'command' && hookObj.command) {
            // NEW: Wrap instead of flatten
            result.push({
              id: `${pluginName}:${event}:${index}`,
              event: event,
              config: {
                type: hookObj.type,
                matcher: matcherObj.matcher,
                command: hookObj.command,
                ...hookObj  // Forward compatibility
              }
            });
            index++;
          }
        }
      }
    }

    if (verbose && result.length > 0) {
      console.log(chalk.green(`  ✓ Found ${result.length} hook(s)`));
    }

    return result;
  } catch (error: unknown) {
    // Invalid JSON or missing file - not critical
    if (verbose && error instanceof Error && error.message.includes('JSON')) {
      console.log(chalk.yellow(`  ⚠ Invalid hooks.json format`));
    }
    return [];
  }
}

/**
 * Discover MCP servers from .mcp.json
 * Config fragments pattern - wraps complete configuration inline
 */
async function discoverMcps(
  pluginPath: string,
  pluginName: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Mcp[]> {
  try {
    // File search order (Problem 3):
    // 1. Custom path from plugin.json
    // 2. .mcp.json (NOT claude_desktop_config.json)
    let mcpFile: string | null = null;

    if (pluginJson?.mcpServers) {
      // Try custom path from plugin.json
      const customPath = join(pluginPath, pluginJson.mcpServers);
      if (existsSync(customPath)) {
        mcpFile = customPath;
      }
    }

    if (!mcpFile) {
      // Default: .mcp.json in plugin root
      const defaultPath = join(pluginPath, '.mcp.json');
      if (existsSync(defaultPath)) {
        mcpFile = defaultPath;
      }
    }

    if (!mcpFile) {
      return [];
    }

    const content = await readFile(mcpFile, 'utf-8');
    const data = JSON.parse(content);

    // Wrap complete config instead of just extracting names
    const result: Mcp[] = [];
    if (data.mcpServers && typeof data.mcpServers === 'object') {
      for (const [name, config] of Object.entries(data.mcpServers)) {
        result.push({
          id: `${pluginName}:${name}`,
          name: name,
          config: config as any
        });
      }
    }

    if (verbose && result.length > 0) {
      console.log(chalk.green(`  ✓ Found ${result.length} MCP server(s)`));
    }

    return result;
  } catch (error: unknown) {
    // Invalid JSON or missing file - not critical
    if (verbose && error instanceof Error && error.message.includes('JSON')) {
      console.log(chalk.yellow(`  ⚠ Invalid .mcp.json format`));
    }
    return [];
  }
}

/**
 * Print discovery summary with color-coded output
 */
function printDiscoverySummary(results: DiscoveryResult[]): void {
  console.log(chalk.blue('\n' + '='.repeat(50)));
  console.log(chalk.blue('Discovery Summary'));
  console.log(chalk.blue('='.repeat(50)));

  const totals = {
    plugins: results.length,
    commands: 0,
    agents: 0,
    skills: 0,
    hooks: 0,
    mcps: 0,
    warnings: 0
  };

  for (const result of results) {
    totals.commands += result.plugin.commands?.length || 0;
    totals.agents += result.plugin.agents?.length || 0;
    totals.skills += result.plugin.skills?.length || 0;
    totals.hooks += result.plugin.hooks?.length || 0;
    totals.mcps += result.plugin.mcps?.length || 0;
    totals.warnings += result.warnings.length;
  }

  console.log(chalk.green(`\nPlugins discovered: ${totals.plugins}`));
  console.log(chalk.cyan(`  Commands:  ${totals.commands}`));
  console.log(chalk.cyan(`  Agents:    ${totals.agents}`));
  console.log(chalk.cyan(`  Skills:    ${totals.skills}`));
  console.log(chalk.cyan(`  Hooks:     ${totals.hooks}`));
  console.log(chalk.cyan(`  MCPs:      ${totals.mcps}`));

  if (totals.warnings > 0) {
    console.log(chalk.yellow(`\nWarnings: ${totals.warnings}`));
    for (const result of results) {
      for (const warning of result.warnings) {
        console.log(chalk.yellow(`  ⚠ ${warning}`));
      }
    }
  }

  console.log(chalk.blue('\n' + '='.repeat(50) + '\n'));
}
