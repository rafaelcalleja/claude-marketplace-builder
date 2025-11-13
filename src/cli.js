#!/usr/bin/env node
"use strict";
/**
 * CLI Entry Point
 *
 * Main command-line interface for the Plugin Curator.
 * Provides commands for plugin discovery, management, and configuration.
 */
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProgram = createProgram;
exports.handleError = handleError;
var commander_1 = require("commander");
var fs_1 = require("fs");
var path_1 = require("path");
var chalk_1 = require("chalk");
var discover_1 = require("./commands/discover");
var add_plugin_1 = require("./commands/add-plugin");
var add_marketplace_1 = require("./commands/add-marketplace");
var select_1 = require("./commands/select");
var errors_1 = require("./lib/errors");
// Load package.json for version info
var packageJson = JSON.parse((0, fs_1.readFileSync)((0, path_1.join)(__dirname, '../package.json'), 'utf-8'));
/**
 * Create and configure the CLI program
 */
function createProgram() {
    var program = new commander_1.Command();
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
function registerDiscoverCommand(program) {
    var _this = this;
    program
        .command('discover')
        .description('Discover plugins and components in a directory')
        .argument('[plugin-dir]', 'Directory containing plugins', './plugins')
        .option('--verbose', 'Show detailed discovery information')
        .option('--registry <path>', 'Path to registry file', './registry.json')
        .action(function (pluginDir, options) { return __awaiter(_this, void 0, void 0, function () {
        var results, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    console.log(chalk_1.default.blue("\nDiscovering plugins in: ".concat(pluginDir, "\n")));
                    return [4 /*yield*/, (0, discover_1.discoverPlugins)({
                            pluginDir: pluginDir,
                            verbose: options.verbose || false
                        })];
                case 1:
                    results = _a.sent();
                    if (results.length === 0) {
                        console.log(chalk_1.default.yellow('No plugins found'));
                        process.exit(0);
                    }
                    console.log(chalk_1.default.green("\n\u2713 Discovered ".concat(results.length, " plugin(s)")));
                    process.exit(0);
                    return [3 /*break*/, 3];
                case 2:
                    error_1 = _a.sent();
                    handleError(error_1);
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
}
/**
 * Register the add-plugin command
 */
function registerAddPluginCommand(program) {
    var _this = this;
    program
        .command('add-plugin')
        .description('Add a plugin from a git URL or local path')
        .argument('<source>', 'Git URL or local path to plugin')
        .option('-d, --plugin-dir <dir>', 'Directory for cloned plugins', './plugins')
        .option('-r, --registry <path>', 'Path to registry file', './registry.json')
        .option('--overwrite', 'Overwrite existing plugin without prompting')
        .option('--skip', 'Skip existing plugin without prompting')
        .option('--yes', 'Skip all prompts (use defaults)')
        .action(function (source, options) { return __awaiter(_this, void 0, void 0, function () {
        var onConflict, error_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    onConflict = 'prompt';
                    if (options.overwrite) {
                        onConflict = 'overwrite';
                    }
                    else if (options.skip) {
                        onConflict = 'skip';
                    }
                    return [4 /*yield*/, (0, add_plugin_1.addPlugin)({
                            source: source,
                            pluginDir: options.pluginDir || './plugins',
                            registryPath: options.registry || './registry.json',
                            onConflict: onConflict,
                            skipPrompts: options.yes || false
                        })];
                case 1:
                    _a.sent();
                    process.exit(0);
                    return [3 /*break*/, 3];
                case 2:
                    error_2 = _a.sent();
                    handleError(error_2);
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
}
/**
 * Register the add-marketplace command
 */
function registerAddMarketplaceCommand(program) {
    var _this = this;
    program
        .command('add-marketplace')
        .description('Add all plugins from a marketplace (collection of plugins)')
        .argument('<source>', 'Git URL or local path to marketplace')
        .option('-d, --marketplace-dir <dir>', 'Directory for cloned marketplaces', './marketplaces')
        .option('-r, --registry <path>', 'Path to registry file', './registry.json')
        .option('--overwrite', 'Overwrite existing plugins without prompting')
        .option('--skip', 'Skip existing plugins without prompting')
        .option('--yes', 'Skip all prompts (use defaults)')
        .action(function (source, options) { return __awaiter(_this, void 0, void 0, function () {
        var onConflict, error_3;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    onConflict = 'prompt';
                    if (options.overwrite) {
                        onConflict = 'overwrite';
                    }
                    else if (options.skip) {
                        onConflict = 'skip';
                    }
                    return [4 /*yield*/, (0, add_marketplace_1.addMarketplace)({
                            source: source,
                            marketplaceDir: options.marketplaceDir || './marketplaces',
                            registryPath: options.registry || './registry.json',
                            onConflict: onConflict,
                            skipPrompts: options.yes || false
                        })];
                case 1:
                    _a.sent();
                    process.exit(0);
                    return [3 /*break*/, 3];
                case 2:
                    error_3 = _a.sent();
                    handleError(error_3);
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
}
/**
 * Register the select command
 */
function registerSelectCommand(program) {
    var _this = this;
    program
        .command('select')
        .description('Interactively select plugin components (TUI)')
        .option('-r, --registry <path>', 'Path to registry file', './registry.json')
        .option('-o, --output <path>', 'Path to output active-config file', './active-config.json')
        .action(function (options) { return __awaiter(_this, void 0, void 0, function () {
        var error_4;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    return [4 /*yield*/, (0, select_1.selectComponents)({
                            registryPath: options.registry || './registry.json',
                            outputPath: options.output || './active-config.json'
                        })];
                case 1:
                    _a.sent();
                    process.exit(0);
                    return [3 /*break*/, 3];
                case 2:
                    error_4 = _a.sent();
                    handleError(error_4);
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
}
/**
 * Global error handler
 */
function handleError(error) {
    console.error(); // Empty line for spacing
    if (error instanceof errors_1.GitError) {
        console.error(chalk_1.default.red('✖ Git Error:'), error.message);
        if (error.message.includes('already exists')) {
            console.error(chalk_1.default.yellow('\nTip: Remove the directory or use a different target location'));
        }
    }
    else if (error instanceof errors_1.DiscoveryError) {
        console.error(chalk_1.default.red('✖ Discovery Error:'), error.message);
        if (error.message.includes('does not exist')) {
            console.error(chalk_1.default.yellow('\nTip: Check that the path is correct and accessible'));
        }
    }
    else if (error instanceof errors_1.RegistryError) {
        console.error(chalk_1.default.red('✖ Registry Error:'), error.message);
        if (error.message.includes('not found')) {
            console.error(chalk_1.default.yellow('\nTip: Run "curator discover" first to create the registry'));
        }
    }
    else if (error instanceof errors_1.CuratorError) {
        console.error(chalk_1.default.red('✖ Error:'), error.message);
    }
    else if (error instanceof Error) {
        console.error(chalk_1.default.red('✖ Unexpected Error:'), error.message);
        if (process.env.DEBUG) {
            console.error(chalk_1.default.gray('\nStack trace:'));
            console.error(chalk_1.default.gray(error.stack));
        }
    }
    else {
        console.error(chalk_1.default.red('✖ Unknown Error:'), String(error));
    }
    console.error(); // Empty line for spacing
    process.exit(1);
}
/**
 * Main CLI entry point
 */
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var program;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    program = createProgram();
                    // Register commands
                    registerDiscoverCommand(program);
                    registerAddPluginCommand(program);
                    registerAddMarketplaceCommand(program);
                    registerSelectCommand(program);
                    // Add usage examples
                    program.addHelpText('after', "\n\nExamples:\n  $ curator discover                    Discover plugins in ./plugins\n  $ curator discover /path/to/plugins   Discover plugins in custom directory\n  $ curator discover --verbose          Show detailed discovery information\n\n  $ curator add-plugin https://github.com/user/plugin.git\n  $ curator add-plugin /local/path/to/plugin\n  $ curator add-plugin <url> --overwrite\n  $ curator add-plugin <url> --skip\n\n  $ curator add-marketplace https://github.com/user/marketplace.git\n  $ curator add-marketplace /local/path/to/marketplace\n  $ curator add-marketplace <url> --yes  Auto-accept all plugins\n\n  $ curator select                      Launch interactive component selector\n  $ curator select --output config.json Specify output file path\n\nFor more information, visit: https://github.com/your-org/curator\n");
                    // Parse command line arguments
                    return [4 /*yield*/, program.parseAsync(process.argv)];
                case 1:
                    // Parse command line arguments
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
// Run the CLI
if (require.main === module) {
    main().catch(handleError);
}
