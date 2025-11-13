#!/usr/bin/env node

/**
 * CLI Entry Point
 *
 * Main command-line interface for the Plugin Curator.
 * Provides commands for plugin discovery, management, and configuration.
 */

import { Command } from 'commander';
import { readFileSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { discoverPlugins } from './commands/discover';
import { addPlugin } from './commands/add-plugin';
import { addMarketplace } from './commands/add-marketplace';
import { selectComponents } from './commands/select';
import { applyConfig } from './commands/apply';
import { CuratorError, GitError, DiscoveryError, RegistryError } from './lib/errors';

// Load package.json for version info
const packageJson = JSON.parse(
  readFileSync(join(__dirname, '../package.json'), 'utf-8')
);

/**
 * Create and configure the CLI program
 */
function createProgram(): Command {
  const program = new Command();

  program
    .name('curator')
    .description('Plugin Curator - Manage Claude Code plugins and components')
    .version(packageJson.version, '-v, --version', 'Display version number')
    .helpOption('-h, --help', 'Display help information');

  return program;
}

/**
 * Register the discover command
 */
function registerDiscoverCommand(program: Command): void {
  program
    .command('discover')
    .description('Discover plugins and components in a directory')
    .argument('[plugin-dir]', 'Directory containing plugins', './plugins')
    .option('--verbose', 'Show detailed discovery information')
    .option('--registry <path>', 'Path to registry file', './registry.json')
    .action(async (pluginDir: string, options: { verbose?: boolean; registry?: string }) => {
      try {
        console.log(chalk.blue(`\nDiscovering plugins in: ${pluginDir}\n`));

        const results = await discoverPlugins({
          pluginDir,
          verbose: options.verbose || false
        });

        if (results.length === 0) {
          console.log(chalk.yellow('No plugins found'));
          process.exit(0);
        }

        console.log(chalk.green(`\n✓ Discovered ${results.length} plugin(s)`));
        process.exit(0);
      } catch (error) {
        handleError(error);
      }
    });
}

/**
 * Register the add-plugin command
 */
function registerAddPluginCommand(program: Command): void {
  program
    .command('add-plugin')
    .description('Add a plugin from a git URL or local path')
    .argument('<source>', 'Git URL or local path to plugin')
    .option('-d, --plugin-dir <dir>', 'Directory for cloned plugins', './plugins')
    .option('-r, --registry <path>', 'Path to registry file', './registry.json')
    .option('--overwrite', 'Overwrite existing plugin without prompting')
    .option('--skip', 'Skip existing plugin without prompting')
    .option('--yes', 'Skip all prompts (use defaults)')
    .action(async (
      source: string,
      options: {
        pluginDir?: string;
        registry?: string;
        overwrite?: boolean;
        skip?: boolean;
        yes?: boolean;
      }
    ) => {
      try {
        // Determine conflict resolution strategy
        let onConflict: 'overwrite' | 'skip' | 'prompt' = 'prompt';
        if (options.overwrite) {
          onConflict = 'overwrite';
        } else if (options.skip) {
          onConflict = 'skip';
        }

        await addPlugin({
          source,
          pluginDir: options.pluginDir || './plugins',
          registryPath: options.registry || './registry.json',
          onConflict,
          skipPrompts: options.yes || false
        });

        process.exit(0);
      } catch (error) {
        handleError(error);
      }
    });
}

/**
 * Register the add-marketplace command
 */
function registerAddMarketplaceCommand(program: Command): void {
  program
    .command('add-marketplace')
    .description('Add all plugins from a marketplace (collection of plugins)')
    .argument('<source>', 'Git URL or local path to marketplace')
    .option('-d, --marketplace-dir <dir>', 'Directory for cloned marketplaces', './marketplaces')
    .option('-r, --registry <path>', 'Path to registry file', './registry.json')
    .option('--overwrite', 'Overwrite existing plugins without prompting')
    .option('--skip', 'Skip existing plugins without prompting')
    .option('--yes', 'Skip all prompts (use defaults)')
    .action(async (
      source: string,
      options: {
        marketplaceDir?: string;
        registry?: string;
        overwrite?: boolean;
        skip?: boolean;
        yes?: boolean;
      }
    ) => {
      try {
        // Determine conflict resolution strategy
        let onConflict: 'overwrite' | 'skip' | 'prompt' = 'prompt';
        if (options.overwrite) {
          onConflict = 'overwrite';
        } else if (options.skip) {
          onConflict = 'skip';
        }

        await addMarketplace({
          source,
          marketplaceDir: options.marketplaceDir || './marketplaces',
          registryPath: options.registry || './registry.json',
          onConflict,
          skipPrompts: options.yes || false
        });

        process.exit(0);
      } catch (error) {
        handleError(error);
      }
    });
}

/**
 * Register the select command
 */
function registerSelectCommand(program: Command): void {
  program
    .command('select')
    .description('Interactively select plugin components (TUI)')
    .option('-r, --registry <path>', 'Path to registry file', './registry.json')
    .option('-o, --output <path>', 'Path to output active-config file', './active-config.json')
    .action(async (options: { registry?: string; output?: string }) => {
      try {
        await selectComponents({
          registryPath: options.registry || './registry.json',
          outputPath: options.output || './active-config.json'
        });
        process.exit(0);
      } catch (error) {
        handleError(error);
      }
    });
}

/**
 * Register the apply command
 */
function registerApplyCommand(program: Command): void {
  program
    .command('apply')
    .description('Apply selected configuration to Claude Code')
    .option('-c, --config <path>', 'Path to active-config.json', './active-config.json')
    .option('-o, --output <dir>', 'Output directory', process.env.HOME ? `${process.env.HOME}/.claude/plugins/marketplaces/curated` : './output')
    .option('--dry-run', 'Show actions without executing')
    .option('--verbose', 'Show detailed output')
    .action(async (options: { config?: string; output?: string; dryRun?: boolean; verbose?: boolean }) => {
      try {
        await applyConfig({
          configPath: options.config,
          outputDir: options.output,
          dryRun: options.dryRun || false,
          verbose: options.verbose || false
        });
        process.exit(0);
      } catch (error) {
        handleError(error);
      }
    });
}

/**
 * Global error handler
 */
function handleError(error: unknown): void {
  console.error(); // Empty line for spacing

  if (error instanceof GitError) {
    console.error(chalk.red('✖ Git Error:'), error.message);
    if (error.message.includes('already exists')) {
      console.error(chalk.yellow('\nTip: Remove the directory or use a different target location'));
    }
  } else if (error instanceof DiscoveryError) {
    console.error(chalk.red('✖ Discovery Error:'), error.message);
    if (error.message.includes('does not exist')) {
      console.error(chalk.yellow('\nTip: Check that the path is correct and accessible'));
    }
  } else if (error instanceof RegistryError) {
    console.error(chalk.red('✖ Registry Error:'), error.message);
    if (error.message.includes('not found')) {
      console.error(chalk.yellow('\nTip: Run "curator discover" first to create the registry'));
    }
  } else if (error instanceof CuratorError) {
    console.error(chalk.red('✖ Error:'), error.message);
  } else if (error instanceof Error) {
    console.error(chalk.red('✖ Unexpected Error:'), error.message);
    if (process.env.DEBUG) {
      console.error(chalk.gray('\nStack trace:'));
      console.error(chalk.gray(error.stack));
    }
  } else {
    console.error(chalk.red('✖ Unknown Error:'), String(error));
  }

  console.error(); // Empty line for spacing
  process.exit(1);
}

/**
 * Main CLI entry point
 */
async function main(): Promise<void> {
  const program = createProgram();

  // Register commands
  registerDiscoverCommand(program);
  registerAddPluginCommand(program);
  registerAddMarketplaceCommand(program);
  registerSelectCommand(program);
  registerApplyCommand(program);

  // Add usage examples
  program.addHelpText('after', `

Examples:
  $ curator discover                    Discover plugins in ./plugins
  $ curator discover /path/to/plugins   Discover plugins in custom directory
  $ curator discover --verbose          Show detailed discovery information

  $ curator add-plugin https://github.com/user/plugin.git
  $ curator add-plugin /local/path/to/plugin
  $ curator add-plugin <url> --overwrite
  $ curator add-plugin <url> --skip

  $ curator add-marketplace https://github.com/user/marketplace.git
  $ curator add-marketplace /local/path/to/marketplace
  $ curator add-marketplace <url> --yes  Auto-accept all plugins

  $ curator select                      Launch interactive component selector
  $ curator select --output config.json Specify output file path

  $ curator apply                       Apply selected configuration
  $ curator apply --dry-run             Preview actions without executing
  $ curator apply --verbose             Show detailed output

For more information, visit: https://github.com/your-org/curator
`);

  // Parse command line arguments
  await program.parseAsync(process.argv);
}

// Run the CLI
if (require.main === module) {
  main().catch(handleError);
}

export { createProgram, handleError };
