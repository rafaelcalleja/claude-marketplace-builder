"use strict";
/**
 * Add-Plugin Command
 *
 * Adds a plugin to the registry from a git URL or local path.
 * Handles plugin discovery, conflict detection, and registry updates.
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
exports.addPlugin = addPlugin;
var fs_1 = require("fs");
var path_1 = require("path");
var chalk_1 = require("chalk");
var git_ops_1 = require("../lib/git-ops");
var discover_1 = require("./discover");
var registry_1 = require("../lib/registry");
var filesystem_1 = require("../lib/filesystem");
var errors_1 = require("../lib/errors");
/**
 * Add a plugin to the registry
 *
 * @param options - Add-plugin options
 * @returns The updated registry
 */
function addPlugin(options) {
    return __awaiter(this, void 0, void 0, function () {
        var source, _a, pluginDir, _b, registryPath, _c, onConflict, _d, skipPrompts, isGitUrl, pluginPath, shouldCopyPlugin, discovery, discoveredPlugin_1, targetPath, registry, error_1, existingIndex, resolution, error_2, errorMessage;
        var _e, _f, _g, _h, _j;
        return __generator(this, function (_k) {
            switch (_k.label) {
                case 0:
                    source = options.source, _a = options.pluginDir, pluginDir = _a === void 0 ? './plugins' : _a, _b = options.registryPath, registryPath = _b === void 0 ? './registry.json' : _b, _c = options.onConflict, onConflict = _c === void 0 ? 'prompt' : _c, _d = options.skipPrompts, skipPrompts = _d === void 0 ? false : _d;
                    _k.label = 1;
                case 1:
                    _k.trys.push([1, 14, , 15]);
                    isGitUrl = isValidGitUrl(source);
                    pluginPath = void 0;
                    shouldCopyPlugin = false;
                    if (!isGitUrl) return [3 /*break*/, 3];
                    // Clone git repository - this already puts it in pluginDir
                    console.log(chalk_1.default.blue("Cloning plugin from ".concat(source, "...")));
                    return [4 /*yield*/, clonePluginFromGit(source, pluginDir)];
                case 2:
                    pluginPath = _k.sent();
                    console.log(chalk_1.default.green("\u2713 Cloned to ".concat(pluginPath)));
                    return [3 /*break*/, 4];
                case 3:
                    // Use local path for discovery
                    pluginPath = resolveLocalPath(source);
                    console.log(chalk_1.default.blue("Adding plugin from local path: ".concat(pluginPath)));
                    // We'll need to copy the plugin after discovery
                    shouldCopyPlugin = true;
                    _k.label = 4;
                case 4:
                    // Discover plugin components
                    console.log(chalk_1.default.blue('Discovering plugin components...'));
                    return [4 /*yield*/, (0, discover_1.discoverSinglePlugin)(pluginPath, false)];
                case 5:
                    discovery = _k.sent();
                    discoveredPlugin_1 = discovery.plugin;
                    console.log(chalk_1.default.green("\u2713 Discovered plugin: ".concat(discoveredPlugin_1.name)));
                    if (!shouldCopyPlugin) return [3 /*break*/, 8];
                    targetPath = (0, path_1.join)(pluginDir, discoveredPlugin_1.name);
                    if (!!(0, fs_1.existsSync)(targetPath)) return [3 /*break*/, 7];
                    console.log(chalk_1.default.blue("Copying plugin to ".concat(targetPath, "...")));
                    return [4 /*yield*/, (0, filesystem_1.copyDirectory)(pluginPath, targetPath)];
                case 6:
                    _k.sent();
                    console.log(chalk_1.default.green("\u2713 Plugin copied to ".concat(targetPath)));
                    return [3 /*break*/, 8];
                case 7:
                    console.log(chalk_1.default.yellow("Plugin directory already exists at ".concat(targetPath)));
                    _k.label = 8;
                case 8:
                    registry = void 0;
                    _k.label = 9;
                case 9:
                    _k.trys.push([9, 11, , 12]);
                    return [4 /*yield*/, (0, registry_1.loadRegistry)(registryPath)];
                case 10:
                    registry = _k.sent();
                    return [3 /*break*/, 12];
                case 11:
                    error_1 = _k.sent();
                    // Registry doesn't exist, create new one
                    if (error_1 instanceof errors_1.RegistryError && error_1.message.includes('not found')) {
                        console.log(chalk_1.default.yellow('Registry not found, creating new one'));
                        registry = { version: '1.0', plugins: [] };
                    }
                    else {
                        throw error_1;
                    }
                    return [3 /*break*/, 12];
                case 12:
                    existingIndex = registry.plugins.findIndex(function (p) { return p.name === discoveredPlugin_1.name && p.source === discoveredPlugin_1.source; });
                    if (existingIndex !== -1) {
                        console.log(chalk_1.default.yellow("\u26A0 Plugin \"".concat(discoveredPlugin_1.name, "\" from ").concat(discoveredPlugin_1.source, " already exists in registry")));
                        resolution = void 0;
                        if (skipPrompts || onConflict !== 'prompt') {
                            resolution = {
                                action: onConflict === 'overwrite' ? 'overwrite' : 'skip',
                                pluginName: discoveredPlugin_1.name
                            };
                        }
                        else {
                            // In a real implementation, this would prompt the user
                            // For now, default to skip
                            resolution = { action: 'skip', pluginName: discoveredPlugin_1.name };
                        }
                        if (resolution.action === 'skip') {
                            console.log(chalk_1.default.yellow("Skipping \"".concat(discoveredPlugin_1.name, "\" from ").concat(discoveredPlugin_1.source)));
                            return [2 /*return*/, registry];
                        }
                        else {
                            console.log(chalk_1.default.yellow("Overwriting \"".concat(discoveredPlugin_1.name, "\" from ").concat(discoveredPlugin_1.source)));
                            registry.plugins[existingIndex] = discoveredPlugin_1;
                        }
                    }
                    else {
                        // Add new plugin (unique by name+source combination)
                        registry.plugins.push(discoveredPlugin_1);
                    }
                    // Validate and save registry
                    (0, registry_1.validateRegistry)(registry);
                    return [4 /*yield*/, (0, registry_1.saveRegistry)(registry, registryPath)];
                case 13:
                    _k.sent();
                    console.log(chalk_1.default.green("\u2713 Plugin \"".concat(discoveredPlugin_1.name, "\" added to registry")));
                    console.log(chalk_1.default.cyan("  Commands: ".concat(((_e = discoveredPlugin_1.commands) === null || _e === void 0 ? void 0 : _e.length) || 0)));
                    console.log(chalk_1.default.cyan("  Agents:   ".concat(((_f = discoveredPlugin_1.agents) === null || _f === void 0 ? void 0 : _f.length) || 0)));
                    console.log(chalk_1.default.cyan("  Skills:   ".concat(((_g = discoveredPlugin_1.skills) === null || _g === void 0 ? void 0 : _g.length) || 0)));
                    console.log(chalk_1.default.cyan("  Hooks:    ".concat(((_h = discoveredPlugin_1.hooks) === null || _h === void 0 ? void 0 : _h.length) || 0)));
                    console.log(chalk_1.default.cyan("  MCPs:     ".concat(((_j = discoveredPlugin_1.mcps) === null || _j === void 0 ? void 0 : _j.length) || 0)));
                    return [2 /*return*/, registry];
                case 14:
                    error_2 = _k.sent();
                    if (error_2 instanceof errors_1.GitError || error_2 instanceof errors_1.DiscoveryError || error_2 instanceof errors_1.RegistryError) {
                        throw error_2;
                    }
                    errorMessage = error_2 instanceof Error ? error_2.message : String(error_2);
                    throw new Error("Failed to add plugin: ".concat(errorMessage));
                case 15: return [2 /*return*/];
            }
        });
    });
}
/**
 * Clone a plugin from a git URL
 */
function clonePluginFromGit(gitUrl, pluginDir) {
    return __awaiter(this, void 0, void 0, function () {
        var urlParts, pluginName, targetPath;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    urlParts = gitUrl.replace(/\.git$/, '').split('/');
                    pluginName = urlParts[urlParts.length - 1];
                    targetPath = (0, path_1.resolve)(pluginDir, pluginName);
                    // Clone the repository
                    return [4 /*yield*/, (0, git_ops_1.cloneRepository)(gitUrl, targetPath)];
                case 1:
                    // Clone the repository
                    _a.sent();
                    return [2 /*return*/, targetPath];
            }
        });
    });
}
/**
 * Resolve and validate a local path
 */
function resolveLocalPath(localPath) {
    var resolved = (0, path_1.isAbsolute)(localPath) ? localPath : (0, path_1.resolve)(process.cwd(), localPath);
    if (!(0, fs_1.existsSync)(resolved)) {
        throw new errors_1.DiscoveryError("Local path does not exist: ".concat(resolved));
    }
    // Check if it's a git repository (optional but nice to know)
    var isGit = (0, git_ops_1.isGitRepository)(resolved);
    if (isGit) {
        console.log(chalk_1.default.cyan('  (detected git repository)'));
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
function isValidGitUrl(url) {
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
