"use strict";
/**
 * Add-Marketplace Command
 *
 * Adds all plugins from a marketplace (collection of plugins).
 * A marketplace is a repository containing a marketplace.json file
 * that lists multiple plugins to be added.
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
exports.addMarketplace = addMarketplace;
var fs_1 = require("fs");
var path_1 = require("path");
var chalk_1 = require("chalk");
var git_ops_1 = require("../lib/git-ops");
var add_plugin_1 = require("./add-plugin");
var filesystem_1 = require("../lib/filesystem");
var registry_1 = require("../lib/registry");
var errors_1 = require("../lib/errors");
/**
 * Add all plugins from a marketplace
 *
 * @param options - Add-marketplace options
 * @returns The updated registry
 */
function addMarketplace(options) {
    return __awaiter(this, void 0, void 0, function () {
        var source, _a, marketplaceDir, _b, pluginDir, _c, registryPath, _d, skipPrompts, _e, onConflict, marketplacePath, isGitUrl, marketplaceFile, pluginFile, rootMarketplaceFile, metadataFile, marketplaceMetadata, pluginSources, pluginsDir, readdir, entries, successCount, skipCount, errorCount, _i, pluginSources_1, pluginSource, resolvedSource, absolutePath, error_1, errorMessage, error_2, errorMessage;
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    source = options.source, _a = options.marketplaceDir, marketplaceDir = _a === void 0 ? './marketplaces' : _a, _b = options.pluginDir, pluginDir = _b === void 0 ? './plugins' : _b, _c = options.registryPath, registryPath = _c === void 0 ? './registry.json' : _c, _d = options.skipPrompts, skipPrompts = _d === void 0 ? false : _d, _e = options.onConflict, onConflict = _e === void 0 ? 'prompt' : _e;
                    _f.label = 1;
                case 1:
                    _f.trys.push([1, 16, , 17]);
                    isGitUrl = isValidGitUrl(source);
                    if (!isGitUrl) return [3 /*break*/, 3];
                    // Clone marketplace repository
                    console.log(chalk_1.default.blue("\uD83D\uDCE5 Cloning marketplace from ".concat(source, "...")));
                    return [4 /*yield*/, cloneMarketplace(source, marketplaceDir)];
                case 2:
                    marketplacePath = _f.sent();
                    console.log(chalk_1.default.green("\u2713 Cloned to ".concat(marketplacePath)));
                    return [3 /*break*/, 4];
                case 3:
                    // Use local path
                    marketplacePath = resolveLocalPath(source);
                    console.log(chalk_1.default.blue("\uD83D\uDCE6 Processing marketplace at: ".concat(marketplacePath)));
                    _f.label = 4;
                case 4:
                    marketplaceFile = (0, path_1.join)(marketplacePath, '.claude-plugin', 'marketplace.json');
                    pluginFile = (0, path_1.join)(marketplacePath, '.claude-plugin', 'plugin.json');
                    rootMarketplaceFile = (0, path_1.join)(marketplacePath, 'marketplace.json');
                    metadataFile = void 0;
                    if ((0, fs_1.existsSync)(marketplaceFile)) {
                        metadataFile = marketplaceFile;
                    }
                    else if ((0, fs_1.existsSync)(pluginFile)) {
                        metadataFile = pluginFile;
                    }
                    else if ((0, fs_1.existsSync)(rootMarketplaceFile)) {
                        metadataFile = rootMarketplaceFile;
                    }
                    else {
                        throw new errors_1.DiscoveryError("No marketplace metadata found at ".concat(marketplaceFile, ", ").concat(pluginFile, ", or ").concat(rootMarketplaceFile));
                    }
                    return [4 /*yield*/, (0, filesystem_1.readJSON)(metadataFile)];
                case 5:
                    marketplaceMetadata = _f.sent();
                    pluginSources = [];
                    if (!(marketplaceMetadata.plugins && Array.isArray(marketplaceMetadata.plugins))) return [3 /*break*/, 6];
                    // Use explicit plugin list from metadata
                    pluginSources = marketplaceMetadata.plugins.map(function (p) { return p.source; }).filter(Boolean);
                    return [3 /*break*/, 9];
                case 6:
                    pluginsDir = (0, path_1.join)(marketplacePath, 'plugins');
                    if (!(0, fs_1.existsSync)(pluginsDir)) return [3 /*break*/, 9];
                    return [4 /*yield*/, Promise.resolve().then(function () { return require('fs/promises'); })];
                case 7:
                    readdir = (_f.sent()).readdir;
                    return [4 /*yield*/, readdir(pluginsDir, { withFileTypes: true })];
                case 8:
                    entries = _f.sent();
                    pluginSources = entries
                        .filter(function (entry) { return entry.isDirectory(); })
                        .map(function (entry) { return (0, path_1.join)('plugins', entry.name); });
                    _f.label = 9;
                case 9:
                    if (pluginSources.length === 0) {
                        console.log(chalk_1.default.yellow('No plugins found in marketplace'));
                        return [2 /*return*/, (0, registry_1.loadRegistry)(registryPath)];
                    }
                    console.log(chalk_1.default.blue("\n\uD83D\uDCE6 Processing ".concat(pluginSources.length, " plugins from marketplace...\n")));
                    successCount = 0;
                    skipCount = 0;
                    errorCount = 0;
                    _i = 0, pluginSources_1 = pluginSources;
                    _f.label = 10;
                case 10:
                    if (!(_i < pluginSources_1.length)) return [3 /*break*/, 15];
                    pluginSource = pluginSources_1[_i];
                    _f.label = 11;
                case 11:
                    _f.trys.push([11, 13, , 14]);
                    resolvedSource = pluginSource;
                    // Resolve relative paths
                    if (!isValidGitUrl(pluginSource)) {
                        absolutePath = (0, path_1.isAbsolute)(pluginSource)
                            ? pluginSource
                            : (0, path_1.resolve)(marketplacePath, pluginSource);
                        if (!(0, fs_1.existsSync)(absolutePath)) {
                            throw new errors_1.DiscoveryError("Plugin path does not exist: ".concat(absolutePath));
                        }
                        resolvedSource = absolutePath;
                    }
                    console.log(chalk_1.default.cyan("  Adding plugin from: ".concat(pluginSource)));
                    // Add the plugin
                    return [4 /*yield*/, (0, add_plugin_1.addPlugin)({
                            source: resolvedSource,
                            pluginDir: pluginDir,
                            registryPath: registryPath,
                            skipPrompts: skipPrompts,
                            onConflict: onConflict
                        })];
                case 12:
                    // Add the plugin
                    _f.sent();
                    successCount++;
                    return [3 /*break*/, 14];
                case 13:
                    error_1 = _f.sent();
                    errorCount++;
                    errorMessage = error_1 instanceof Error ? error_1.message : String(error_1);
                    if (error_1 instanceof errors_1.RegistryError && errorMessage.includes('already exists')) {
                        console.log(chalk_1.default.yellow("  \u26A0\uFE0F  Plugin already exists, skipping"));
                        skipCount++;
                    }
                    else {
                        console.log(chalk_1.default.red("  \u2716 Failed to add plugin: ".concat(errorMessage)));
                    }
                    return [3 /*break*/, 14];
                case 14:
                    _i++;
                    return [3 /*break*/, 10];
                case 15:
                    // Summary
                    console.log(chalk_1.default.green("\n\u2713 Marketplace processing complete"));
                    console.log(chalk_1.default.cyan("  Successfully added: ".concat(successCount)));
                    if (skipCount > 0) {
                        console.log(chalk_1.default.yellow("  Skipped: ".concat(skipCount)));
                    }
                    if (errorCount > 0) {
                        console.log(chalk_1.default.red("  Errors: ".concat(errorCount)));
                    }
                    // Return the updated registry by loading it
                    return [2 /*return*/, (0, registry_1.loadRegistry)(registryPath)];
                case 16:
                    error_2 = _f.sent();
                    if (error_2 instanceof errors_1.GitError || error_2 instanceof errors_1.DiscoveryError || error_2 instanceof errors_1.RegistryError) {
                        throw error_2;
                    }
                    errorMessage = error_2 instanceof Error ? error_2.message : String(error_2);
                    throw new Error("Failed to add marketplace: ".concat(errorMessage));
                case 17: return [2 /*return*/];
            }
        });
    });
}
/**
 * Clone a marketplace from a git URL
 */
function cloneMarketplace(gitUrl, marketplaceDir) {
    return __awaiter(this, void 0, void 0, function () {
        var _a, owner, repo, targetPath;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = extractOwnerAndRepo(gitUrl), owner = _a.owner, repo = _a.repo;
                    targetPath = (0, path_1.resolve)(marketplaceDir, owner, repo);
                    // Clone the repository
                    return [4 /*yield*/, (0, git_ops_1.cloneRepository)(gitUrl, targetPath)];
                case 1:
                    // Clone the repository
                    _b.sent();
                    return [2 /*return*/, targetPath];
            }
        });
    });
}
/**
 * Extract owner and repo from a git URL
 *
 * Examples:
 * - https://github.com/org-a/marketplace.git -> { owner: 'org-a', repo: 'marketplace' }
 * - git@github.com:owner/repo.git -> { owner: 'owner', repo: 'repo' }
 * - https://gitlab.com/company/team/project.git -> { owner: 'team', repo: 'project' }
 */
function extractOwnerAndRepo(gitUrl) {
    // Remove .git extension
    var cleanUrl = gitUrl.replace(/\.git$/, '');
    // Handle SSH format: git@github.com:owner/repo
    if (cleanUrl.includes('@') && cleanUrl.includes(':')) {
        // Extract the part after the colon: owner/repo
        cleanUrl = cleanUrl.split(':')[1];
    }
    else {
        // Handle HTTPS/HTTP format: remove protocol and domain
        // https://github.com/owner/repo -> owner/repo
        cleanUrl = cleanUrl.replace(/^https?:\/\//, '');
        cleanUrl = cleanUrl.replace(/^git:\/\//, '');
        // Remove domain (everything up to first slash after domain)
        var parts = cleanUrl.split('/');
        if (parts.length > 2) {
            // Skip domain, take the rest
            cleanUrl = parts.slice(1).join('/');
        }
    }
    // Now we have something like: owner/repo or org/team/project
    var pathParts = cleanUrl.split('/').filter(function (p) { return p.length > 0; });
    // Take last 2 parts (owner and repo)
    // For nested paths like org/team/project, use team/project
    if (pathParts.length >= 2) {
        var owner = pathParts[pathParts.length - 2];
        var repo = pathParts[pathParts.length - 1];
        return { owner: owner, repo: repo };
    }
    else if (pathParts.length === 1) {
        // Fallback: use 'default' as owner
        return { owner: 'default', repo: pathParts[0] };
    }
    // Fallback: use timestamp to ensure uniqueness
    return { owner: 'unknown', repo: "marketplace-".concat(Date.now()) };
}
/**
 * Resolve and validate a local path
 */
function resolveLocalPath(localPath) {
    var resolved = (0, path_1.isAbsolute)(localPath) ? localPath : (0, path_1.resolve)(process.cwd(), localPath);
    if (!(0, fs_1.existsSync)(resolved)) {
        throw new errors_1.DiscoveryError("Local path does not exist: ".concat(resolved));
    }
    return resolved;
}
/**
 * Validate if a string is a valid git URL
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
