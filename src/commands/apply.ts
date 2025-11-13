/**
 * Apply Command
 *
 * Applies selected configuration to Claude Code by merging hooks and MCPs
 * from active-config.json. Uses config fragments pattern - zero file I/O.
 */

import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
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

  // Merge hooks
  const mergedHooks = mergeHooks(config.plugins, options.verbose);

  // Merge MCPs
  const mergedMcps = mergeMcps(config.plugins, options.verbose);

  // Write outputs
  if (!options.dryRun) {
    await mkdir(join(outputDir, 'hooks'), { recursive: true });
    await writeFile(
      join(outputDir, 'hooks/hooks.json'),
      JSON.stringify(mergedHooks, null, 2)
    );

    await writeFile(
      join(outputDir, '.mcp.json'),
      JSON.stringify(mergedMcps, null, 2)
    );

    console.log(chalk.green(`✓ Applied configuration to ${outputDir}`));
  } else {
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
