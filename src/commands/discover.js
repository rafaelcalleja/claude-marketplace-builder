"use strict";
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
exports.discoverPlugins = discoverPlugins;
exports.discoverSinglePlugin = discoverSinglePlugin;
var promises_1 = require("fs/promises");
var fs_1 = require("fs");
var path_1 = require("path");
var fast_glob_1 = require("fast-glob");
var chalk_1 = require("chalk");
var errors_1 = require("../lib/errors");
/**
 * Discover all plugins in a directory
 *
 * @param options - Discovery options
 * @returns Array of discovered plugins with warnings
 */
function discoverPlugins(options) {
    return __awaiter(this, void 0, void 0, function () {
        var pluginDir, _a, verbose, entries, pluginDirs, results, _i, pluginDirs_1, dir, result, error_1, errorMessage;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    pluginDir = options.pluginDir, _a = options.verbose, verbose = _a === void 0 ? false : _a;
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 7, , 8]);
                    // Validate plugin directory exists
                    if (!(0, fs_1.existsSync)(pluginDir)) {
                        throw new errors_1.DiscoveryError("Plugin directory does not exist: ".concat(pluginDir));
                    }
                    return [4 /*yield*/, (0, promises_1.readdir)(pluginDir, { withFileTypes: true })];
                case 2:
                    entries = _b.sent();
                    pluginDirs = entries
                        .filter(function (entry) { return entry.isDirectory(); })
                        .map(function (entry) { return (0, path_1.join)(pluginDir, entry.name); });
                    if (pluginDirs.length === 0) {
                        if (verbose) {
                            console.log(chalk_1.default.yellow('No plugin directories found'));
                        }
                        return [2 /*return*/, []];
                    }
                    results = [];
                    _i = 0, pluginDirs_1 = pluginDirs;
                    _b.label = 3;
                case 3:
                    if (!(_i < pluginDirs_1.length)) return [3 /*break*/, 6];
                    dir = pluginDirs_1[_i];
                    return [4 /*yield*/, discoverPlugin(dir, pluginDir, verbose)];
                case 4:
                    result = _b.sent();
                    results.push(result);
                    _b.label = 5;
                case 5:
                    _i++;
                    return [3 /*break*/, 3];
                case 6:
                    // Print summary
                    if (verbose) {
                        printDiscoverySummary(results);
                    }
                    return [2 /*return*/, results];
                case 7:
                    error_1 = _b.sent();
                    if (error_1 instanceof errors_1.DiscoveryError) {
                        throw error_1;
                    }
                    errorMessage = error_1 instanceof Error ? error_1.message : String(error_1);
                    throw new errors_1.DiscoveryError("Failed to discover plugins: ".concat(errorMessage));
                case 8: return [2 /*return*/];
            }
        });
    });
}
/**
 * Discover a single plugin directory
 *
 * @param pluginPath - Path to the specific plugin directory
 * @param verbose - Whether to show verbose output
 * @returns Discovery result for the single plugin
 */
function discoverSinglePlugin(pluginPath_1) {
    return __awaiter(this, arguments, void 0, function (pluginPath, verbose) {
        var result, error_2, errorMessage;
        if (verbose === void 0) { verbose = false; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    // Validate plugin directory exists
                    if (!(0, fs_1.existsSync)(pluginPath)) {
                        throw new errors_1.DiscoveryError("Plugin directory does not exist: ".concat(pluginPath));
                    }
                    return [4 /*yield*/, discoverPlugin(pluginPath, pluginPath, verbose)];
                case 1:
                    result = _a.sent();
                    return [2 /*return*/, result];
                case 2:
                    error_2 = _a.sent();
                    if (error_2 instanceof errors_1.DiscoveryError) {
                        throw error_2;
                    }
                    errorMessage = error_2 instanceof Error ? error_2.message : String(error_2);
                    throw new errors_1.DiscoveryError("Failed to discover plugin: ".concat(errorMessage));
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Read and parse plugin.json configuration file
 *
 * @param pluginPath - Absolute path to plugin directory
 * @returns Parsed PluginJson or null if missing/malformed
 */
function readPluginJson(pluginPath, warnings) {
    return __awaiter(this, void 0, void 0, function () {
        var pluginJsonPath, content, pluginJson, error_3;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    pluginJsonPath = (0, path_1.join)(pluginPath, '.claude-plugin', 'plugin.json');
                    if (!(0, fs_1.existsSync)(pluginJsonPath)) {
                        return [2 /*return*/, null];
                    }
                    return [4 /*yield*/, (0, promises_1.readFile)(pluginJsonPath, 'utf-8')];
                case 1:
                    content = _a.sent();
                    pluginJson = JSON.parse(content);
                    return [2 /*return*/, pluginJson];
                case 2:
                    error_3 = _a.sent();
                    if (error_3 instanceof Error && error_3.message.includes('JSON')) {
                        warnings.push('Invalid plugin.json format, using defaults');
                    }
                    return [2 /*return*/, null];
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Discover components in a single plugin directory
 */
function discoverPlugin(pluginPath, _baseDir, verbose) {
    return __awaiter(this, void 0, void 0, function () {
        var warnings, pluginJson, pluginName, _a, commands, agents, skills, hooks, mcps, plugin;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    warnings = [];
                    return [4 /*yield*/, readPluginJson(pluginPath, warnings)];
                case 1:
                    pluginJson = _c.sent();
                    pluginName = (_b = pluginJson === null || pluginJson === void 0 ? void 0 : pluginJson.name) !== null && _b !== void 0 ? _b : (0, path_1.basename)(pluginPath);
                    if (verbose) {
                        console.log(chalk_1.default.blue("\nDiscovering plugin: ".concat(pluginName)));
                    }
                    _c.label = 2;
                case 2:
                    _c.trys.push([2, 4, , 5]);
                    return [4 /*yield*/, (0, promises_1.stat)(pluginPath)];
                case 3:
                    _c.sent();
                    return [3 /*break*/, 5];
                case 4:
                    _a = _c.sent();
                    warnings.push("Cannot access directory: ".concat(pluginPath));
                    return [2 /*return*/, {
                            plugin: {
                                name: pluginName,
                                source: pluginPath,
                                commands: [],
                                agents: [],
                                skills: [],
                                hooks: [],
                                mcps: []
                            },
                            warnings: warnings
                        }];
                case 5: return [4 /*yield*/, discoverCommands(pluginPath, pluginJson, verbose)];
                case 6:
                    commands = _c.sent();
                    return [4 /*yield*/, discoverAgents(pluginPath, pluginJson, verbose)];
                case 7:
                    agents = _c.sent();
                    return [4 /*yield*/, discoverSkills(pluginPath, pluginJson, verbose)];
                case 8:
                    skills = _c.sent();
                    return [4 /*yield*/, discoverHooks(pluginPath, pluginJson, verbose)];
                case 9:
                    hooks = _c.sent();
                    return [4 /*yield*/, discoverMcps(pluginPath, pluginJson, verbose)];
                case 10:
                    mcps = _c.sent();
                    plugin = {
                        name: pluginName,
                        source: pluginPath,
                        commands: commands,
                        agents: agents,
                        skills: skills,
                        hooks: hooks,
                        mcps: mcps
                    };
                    return [2 /*return*/, { plugin: plugin, warnings: warnings }];
            }
        });
    });
}
/**
 * Discover command files with custom path support
 * Implements array and string handling per Python implementation (Problem 5)
 */
/**
 * Normalize path: Remove leading './' for consistency
 */
function normalizePath(path) {
    return path.replace(/^\.\//, '');
}
function discoverCommands(pluginPath, pluginJson, verbose) {
    return __awaiter(this, void 0, void 0, function () {
        var commandsPath, normalized_1, pattern, files, normalized, _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _b.trys.push([0, 2, , 3]);
                    commandsPath = pluginJson === null || pluginJson === void 0 ? void 0 : pluginJson.commands;
                    // Handle array of specific files (Problem 5)
                    if (Array.isArray(commandsPath)) {
                        normalized_1 = commandsPath.map(normalizePath);
                        if (verbose && normalized_1.length > 0) {
                            console.log(chalk_1.default.green("  \u2713 Found ".concat(normalized_1.length, " command(s) (from plugin.json)")));
                        }
                        return [2 /*return*/, normalized_1];
                    }
                    pattern = commandsPath
                        ? "".concat(commandsPath, "/**/*.md")
                        : 'commands/**/*.md';
                    return [4 /*yield*/, (0, fast_glob_1.default)(pattern, {
                            cwd: pluginPath,
                            absolute: false,
                            onlyFiles: true
                        })];
                case 1:
                    files = _b.sent();
                    normalized = files.map(normalizePath);
                    if (verbose && normalized.length > 0) {
                        console.log(chalk_1.default.green("  \u2713 Found ".concat(normalized.length, " command(s)")));
                    }
                    return [2 /*return*/, normalized];
                case 2:
                    _a = _b.sent();
                    return [2 /*return*/, []];
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Discover agent files with custom path support
 * Implements array and string handling per Python implementation (Problem 5)
 */
function discoverAgents(pluginPath, pluginJson, verbose) {
    return __awaiter(this, void 0, void 0, function () {
        var agentsPath, normalized_2, pattern, files, normalized, _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _b.trys.push([0, 2, , 3]);
                    agentsPath = pluginJson === null || pluginJson === void 0 ? void 0 : pluginJson.agents;
                    // Handle array of specific files (Problem 5)
                    if (Array.isArray(agentsPath)) {
                        normalized_2 = agentsPath.map(normalizePath);
                        if (verbose && normalized_2.length > 0) {
                            console.log(chalk_1.default.green("  \u2713 Found ".concat(normalized_2.length, " agent(s) (from plugin.json)")));
                        }
                        return [2 /*return*/, normalized_2];
                    }
                    pattern = agentsPath
                        ? "".concat(agentsPath, "/**/*.md")
                        : 'agents/**/*.md';
                    return [4 /*yield*/, (0, fast_glob_1.default)(pattern, {
                            cwd: pluginPath,
                            absolute: false,
                            onlyFiles: true
                        })];
                case 1:
                    files = _b.sent();
                    normalized = files.map(normalizePath);
                    if (verbose && normalized.length > 0) {
                        console.log(chalk_1.default.green("  \u2713 Found ".concat(normalized.length, " agent(s)")));
                    }
                    return [2 /*return*/, normalized];
                case 2:
                    _a = _b.sent();
                    return [2 /*return*/, []];
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Discover skill directories containing SKILL.md files
 * Implements correct validation per Python implementation (Problem 4)
 */
function discoverSkills(pluginPath, pluginJson, verbose) {
    return __awaiter(this, void 0, void 0, function () {
        var normalized, skillsDir, pattern, skillFiles, skills, _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _b.trys.push([0, 2, , 3]);
                    // If explicitly defined in plugin.json, use that list
                    if (pluginJson === null || pluginJson === void 0 ? void 0 : pluginJson.skills) {
                        normalized = pluginJson.skills.map(normalizePath);
                        if (verbose && normalized.length > 0) {
                            console.log(chalk_1.default.green("  \u2713 Found ".concat(normalized.length, " skill(s) (from plugin.json)")));
                        }
                        return [2 /*return*/, normalized];
                    }
                    skillsDir = (0, path_1.join)(pluginPath, 'skills');
                    if (!(0, fs_1.existsSync)(skillsDir)) {
                        return [2 /*return*/, []];
                    }
                    pattern = 'skills/*/SKILL.md';
                    return [4 /*yield*/, (0, fast_glob_1.default)(pattern, {
                            cwd: pluginPath,
                            absolute: false,
                            onlyFiles: true
                        })];
                case 1:
                    skillFiles = _b.sent();
                    skills = skillFiles.map(function (skillPath) {
                        // Remove /SKILL.md suffix to get directory
                        return normalizePath(skillPath.replace(/\/SKILL\.md$/, ''));
                    });
                    if (verbose && skills.length > 0) {
                        console.log(chalk_1.default.green("  \u2713 Found ".concat(skills.length, " skill(s)")));
                    }
                    return [2 /*return*/, skills];
                case 2:
                    _a = _b.sent();
                    return [2 /*return*/, []];
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Discover hooks from hooks/hooks.json or settings.json
 * Implements correct flattening algorithm from Python implementation
 */
function discoverHooks(pluginPath, pluginJson, verbose) {
    return __awaiter(this, void 0, void 0, function () {
        var hooksFile, customPath, candidates, _i, candidates_1, candidate, content, hooksData, result, hooksObj, _a, _b, _c, event_1, matchers, _d, matchers_1, matcherObj, hooksList, _e, hooksList_1, hookObj, error_4;
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    _f.trys.push([0, 2, , 3]);
                    hooksFile = null;
                    if (pluginJson === null || pluginJson === void 0 ? void 0 : pluginJson.hooks) {
                        customPath = (0, path_1.join)(pluginPath, pluginJson.hooks);
                        if ((0, fs_1.existsSync)(customPath)) {
                            hooksFile = customPath;
                        }
                    }
                    if (!hooksFile) {
                        candidates = [
                            (0, path_1.join)(pluginPath, 'hooks', 'hooks.json'),
                            (0, path_1.join)(pluginPath, 'settings.json')
                        ];
                        for (_i = 0, candidates_1 = candidates; _i < candidates_1.length; _i++) {
                            candidate = candidates_1[_i];
                            if ((0, fs_1.existsSync)(candidate)) {
                                hooksFile = candidate;
                                break;
                            }
                        }
                    }
                    if (!hooksFile) {
                        return [2 /*return*/, []];
                    }
                    return [4 /*yield*/, (0, promises_1.readFile)(hooksFile, 'utf-8')];
                case 1:
                    content = _f.sent();
                    hooksData = JSON.parse(content);
                    result = [];
                    hooksObj = hooksData.hooks;
                    if (!hooksObj || typeof hooksObj !== 'object') {
                        return [2 /*return*/, []];
                    }
                    // Level 1: Iterate over event names
                    for (_a = 0, _b = Object.entries(hooksObj); _a < _b.length; _a++) {
                        _c = _b[_a], event_1 = _c[0], matchers = _c[1];
                        if (!Array.isArray(matchers)) {
                            continue;
                        }
                        // Level 2: Iterate over matcher objects
                        for (_d = 0, matchers_1 = matchers; _d < matchers_1.length; _d++) {
                            matcherObj = matchers_1[_d];
                            if (!matcherObj || typeof matcherObj !== 'object') {
                                continue;
                            }
                            hooksList = matcherObj.hooks;
                            if (!Array.isArray(hooksList)) {
                                continue;
                            }
                            // Level 3: Iterate over hooks in this matcher
                            for (_e = 0, hooksList_1 = hooksList; _e < hooksList_1.length; _e++) {
                                hookObj = hooksList_1[_e];
                                if (!hookObj || typeof hookObj !== 'object') {
                                    continue;
                                }
                                // Filter: only include type="command" hooks
                                if (hookObj.type === 'command' && hookObj.command) {
                                    result.push({
                                        event: event_1,
                                        command: hookObj.command
                                    });
                                }
                            }
                        }
                    }
                    if (verbose && result.length > 0) {
                        console.log(chalk_1.default.green("  \u2713 Found ".concat(result.length, " hook(s)")));
                    }
                    return [2 /*return*/, result];
                case 2:
                    error_4 = _f.sent();
                    // Invalid JSON or missing file - not critical
                    if (verbose && error_4 instanceof Error && error_4.message.includes('JSON')) {
                        console.log(chalk_1.default.yellow("  \u26A0 Invalid hooks.json format"));
                    }
                    return [2 /*return*/, []];
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Discover MCP servers from .mcp.json
 * Implements correct file search per Python implementation
 */
function discoverMcps(pluginPath, pluginJson, verbose) {
    return __awaiter(this, void 0, void 0, function () {
        var mcpFile, customPath, defaultPath, content, config, mcpNames, error_5;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    mcpFile = null;
                    if (pluginJson === null || pluginJson === void 0 ? void 0 : pluginJson.mcpServers) {
                        customPath = (0, path_1.join)(pluginPath, pluginJson.mcpServers);
                        if ((0, fs_1.existsSync)(customPath)) {
                            mcpFile = customPath;
                        }
                    }
                    if (!mcpFile) {
                        defaultPath = (0, path_1.join)(pluginPath, '.mcp.json');
                        if ((0, fs_1.existsSync)(defaultPath)) {
                            mcpFile = defaultPath;
                        }
                    }
                    if (!mcpFile) {
                        return [2 /*return*/, []];
                    }
                    return [4 /*yield*/, (0, promises_1.readFile)(mcpFile, 'utf-8')];
                case 1:
                    content = _a.sent();
                    config = JSON.parse(content);
                    mcpNames = [];
                    if (config.mcpServers && typeof config.mcpServers === 'object') {
                        mcpNames = Object.keys(config.mcpServers);
                    }
                    if (verbose && mcpNames.length > 0) {
                        console.log(chalk_1.default.green("  \u2713 Found ".concat(mcpNames.length, " MCP server(s)")));
                    }
                    return [2 /*return*/, mcpNames];
                case 2:
                    error_5 = _a.sent();
                    // Invalid JSON or missing file - not critical
                    if (verbose && error_5 instanceof Error && error_5.message.includes('JSON')) {
                        console.log(chalk_1.default.yellow("  \u26A0 Invalid .mcp.json format"));
                    }
                    return [2 /*return*/, []];
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Print discovery summary with color-coded output
 */
function printDiscoverySummary(results) {
    var _a, _b, _c, _d, _e;
    console.log(chalk_1.default.blue('\n' + '='.repeat(50)));
    console.log(chalk_1.default.blue('Discovery Summary'));
    console.log(chalk_1.default.blue('='.repeat(50)));
    var totals = {
        plugins: results.length,
        commands: 0,
        agents: 0,
        skills: 0,
        hooks: 0,
        mcps: 0,
        warnings: 0
    };
    for (var _i = 0, results_1 = results; _i < results_1.length; _i++) {
        var result = results_1[_i];
        totals.commands += ((_a = result.plugin.commands) === null || _a === void 0 ? void 0 : _a.length) || 0;
        totals.agents += ((_b = result.plugin.agents) === null || _b === void 0 ? void 0 : _b.length) || 0;
        totals.skills += ((_c = result.plugin.skills) === null || _c === void 0 ? void 0 : _c.length) || 0;
        totals.hooks += ((_d = result.plugin.hooks) === null || _d === void 0 ? void 0 : _d.length) || 0;
        totals.mcps += ((_e = result.plugin.mcps) === null || _e === void 0 ? void 0 : _e.length) || 0;
        totals.warnings += result.warnings.length;
    }
    console.log(chalk_1.default.green("\nPlugins discovered: ".concat(totals.plugins)));
    console.log(chalk_1.default.cyan("  Commands:  ".concat(totals.commands)));
    console.log(chalk_1.default.cyan("  Agents:    ".concat(totals.agents)));
    console.log(chalk_1.default.cyan("  Skills:    ".concat(totals.skills)));
    console.log(chalk_1.default.cyan("  Hooks:     ".concat(totals.hooks)));
    console.log(chalk_1.default.cyan("  MCPs:      ".concat(totals.mcps)));
    if (totals.warnings > 0) {
        console.log(chalk_1.default.yellow("\nWarnings: ".concat(totals.warnings)));
        for (var _f = 0, results_2 = results; _f < results_2.length; _f++) {
            var result = results_2[_f];
            for (var _g = 0, _h = result.warnings; _g < _h.length; _g++) {
                var warning = _h[_g];
                console.log(chalk_1.default.yellow("  \u26A0 ".concat(warning)));
            }
        }
    }
    console.log(chalk_1.default.blue('\n' + '='.repeat(50) + '\n'));
}
