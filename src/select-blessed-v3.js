#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.main = main;
var blessed = require("blessed");
var fs_1 = require("fs");
var path_1 = require("path");
// Load registry
function loadRegistry() {
    var registryPath = (0, path_1.resolve)(process.cwd(), "registry.json");
    try {
        var content = (0, fs_1.readFileSync)(registryPath, "utf-8");
        return JSON.parse(content);
    }
    catch (error) {
        if (error.code === 'ENOENT') {
            throw new Error('Registry file not found. Run curator add-plugin first.');
        }
        if (error instanceof SyntaxError) {
            throw new Error("Malformed registry.json: ".concat(error.message));
        }
        throw error;
    }
}
/**
 * Filter registry based on selected component IDs
 * T062-T067: Core filtering logic with immutability
 *
 * @param registry - Full registry from registry.json
 * @param selectedIds - Set of component IDs in format "plugin:type:path"
 * @returns Filtered registry with only selected components
 */
function filterRegistry(registry, selectedIds) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
    // T062: Create new registry object (immutability)
    var filtered = {
        version: registry.version,
        plugins: []
    };
    var _loop_1 = function (plugin) {
        var filteredPlugin = {
            name: plugin.name,
            source: plugin.source, // T064: Preserve metadata
            // T065: Empty arrays for unselected types (never undefined)
            commands: ((_a = plugin.commands) === null || _a === void 0 ? void 0 : _a.filter(function (cmd) {
                return selectedIds.has("".concat(plugin.name, ":command:").concat(cmd));
            })) || [],
            agents: ((_b = plugin.agents) === null || _b === void 0 ? void 0 : _b.filter(function (agent) {
                return selectedIds.has("".concat(plugin.name, ":agent:").concat(agent));
            })) || [],
            skills: ((_c = plugin.skills) === null || _c === void 0 ? void 0 : _c.filter(function (skill) {
                return selectedIds.has("".concat(plugin.name, ":skill:").concat(skill));
            })) || [],
            hooks: ((_d = plugin.hooks) === null || _d === void 0 ? void 0 : _d.filter(function (hook, idx) {
                return selectedIds.has("".concat(plugin.name, ":hook:").concat(hook.event, ":").concat(idx));
            })) || [],
            mcps: ((_e = plugin.mcps) === null || _e === void 0 ? void 0 : _e.filter(function (mcp) {
                return selectedIds.has("".concat(plugin.name, ":mcp:").concat(mcp));
            })) || []
        };
        // T066: Plugin exclusion when zero components selected
        var hasComponents = (((_f = filteredPlugin.commands) === null || _f === void 0 ? void 0 : _f.length) || 0) > 0 ||
            (((_g = filteredPlugin.agents) === null || _g === void 0 ? void 0 : _g.length) || 0) > 0 ||
            (((_h = filteredPlugin.skills) === null || _h === void 0 ? void 0 : _h.length) || 0) > 0 ||
            (((_j = filteredPlugin.hooks) === null || _j === void 0 ? void 0 : _j.length) || 0) > 0 ||
            (((_k = filteredPlugin.mcps) === null || _k === void 0 ? void 0 : _k.length) || 0) > 0;
        if (hasComponents) {
            filtered.plugins.push(filteredPlugin);
        }
    };
    // T063: Core logic - Set-based lookup and component ID parsing
    for (var _i = 0, _l = registry.plugins; _i < _l.length; _i++) {
        var plugin = _l[_i];
        _loop_1(plugin);
    }
    // T067: Immutability verified - input registry never mutated
    return filtered;
}
/**
 * Write active config to file using atomic write pattern
 * T068-T073: File write operations with error handling
 *
 * @param config - Filtered registry to write
 * @param targetPath - Output file path (default: active-config.json)
 */
function writeActiveConfig(config, targetPath) {
    if (targetPath === void 0) { targetPath = 'active-config.json'; }
    var tempPath = ".".concat(targetPath, ".tmp");
    try {
        // T069: Atomic write - write to temp file first
        (0, fs_1.writeFileSync)(tempPath, JSON.stringify(config, null, 2), 'utf-8');
        // T070: Atomic rename - rename temp to final
        try {
            (0, fs_1.renameSync)(tempPath, targetPath);
        }
        catch (err) {
            // Windows fallback: copy + delete
            if (err.code === 'EPERM' || err.code === 'EACCES') {
                (0, fs_1.writeFileSync)(targetPath, (0, fs_1.readFileSync)(tempPath, 'utf-8'), 'utf-8');
                (0, fs_1.unlinkSync)(tempPath);
            }
            else {
                throw err;
            }
        }
        console.log('✓ Generated active-config.json');
    }
    catch (err) {
        // T071: Cleanup temp file on failure
        try {
            (0, fs_1.unlinkSync)(tempPath);
        }
        catch (_a) { }
        // T072-T073: Error handling for filesystem errors
        if (err.code === 'EACCES') {
            console.error("\u2716 Permission denied: Cannot write to ".concat(targetPath));
        }
        else if (err.code === 'ENOSPC') {
            console.error("\u2716 No space left on device");
        }
        else {
            console.error("\u2716 Failed to write active-config.json: ".concat(err.message));
        }
        throw err;
    }
}
// Clean up terminal state
function cleanup() {
    process.stdout.write('\x1B[?25h');
    if (process.stdin.isTTY && process.stdin.setRawMode) {
        process.stdin.setRawMode(false);
    }
    process.stdout.write('\x1Bc');
}
// Main app
function main() {
    return new Promise(function (resolve) {
        var registry = loadRegistry();
        var selected = new Set();
        var screen = blessed.screen({
            smartCSR: true,
            title: "Plugin Curator",
        });
        var titleBox = blessed.box({
            top: 0,
            left: "center",
            width: "100%",
            height: 3,
            content: "{center}{bold}{cyan-fg}PLUGIN CURATOR{/cyan-fg}{/bold}{/center}",
            tags: true,
            style: {
                fg: "white",
                bg: "blue",
            },
        });
        var helpBox = blessed.box({
            top: 3,
            left: 0,
            width: "100%",
            height: 3,
            content: " {yellow-fg}↑↓{/yellow-fg} Navigate  {yellow-fg}SPACE{/yellow-fg} Select  {yellow-fg}TAB{/yellow-fg} Next Plugin  {yellow-fg}ENTER{/yellow-fg} Confirm  {yellow-fg}Q{/yellow-fg} Quit",
            tags: true,
            style: {
                fg: "white",
                bg: "black",
            },
        });
        screen.append(titleBox);
        screen.append(helpBox);
        // Tab bar
        var tabBar = blessed.listbar({
            top: 6,
            left: "center",
            width: "90%",
            height: 3,
            style: {
                bg: "black",
                item: {
                    bg: "black",
                    fg: "white",
                    hover: {
                        bg: "blue",
                        fg: "white",
                    },
                },
                selected: {
                    bg: "blue",
                    fg: "white",
                    bold: true,
                },
            },
            commands: registry.plugins.reduce(function (acc, plugin, idx) {
                acc[plugin.name] = {
                    keys: [],
                    callback: function () { return switchToTab(idx); },
                };
                return acc;
            }, {}),
        });
        screen.append(tabBar);
        // Content area for active plugin
        var contentBox = blessed.box({
            top: 9,
            left: "center",
            width: "90%",
            height: "100%-11",
            border: {
                type: "line",
            },
            style: {
                border: {
                    fg: "cyan",
                },
            },
        });
        screen.append(contentBox);
        var currentTabIndex = 0;
        var currentTree = null;
        var isChangingTab = false;
        function buildTreeData(plugin) {
            var _a, _b, _c, _d, _e;
            var children = [];
            // Commands section
            if ((_a = plugin.commands) === null || _a === void 0 ? void 0 : _a.length) {
                var commandChildren = plugin.commands.map(function (cmd) {
                    var _a;
                    var name = ((_a = cmd.split("/").pop()) === null || _a === void 0 ? void 0 : _a.replace(".md", "")) || cmd;
                    return {
                        name: name,
                        id: "".concat(plugin.name, ":command:").concat(cmd),
                    };
                });
                children.push({
                    name: "\u00BB COMMANDS (".concat(plugin.commands.length, ")"),
                    id: "".concat(plugin.name, ":section:commands"),
                    children: commandChildren,
                    extended: true,
                });
            }
            // Agents section
            if ((_b = plugin.agents) === null || _b === void 0 ? void 0 : _b.length) {
                var agentChildren = plugin.agents.map(function (agent) {
                    var _a;
                    var name = ((_a = agent.split("/").pop()) === null || _a === void 0 ? void 0 : _a.replace(".md", "")) || agent;
                    return {
                        name: name,
                        id: "".concat(plugin.name, ":agent:").concat(agent),
                    };
                });
                children.push({
                    name: "\u21A0 AGENTS (".concat(plugin.agents.length, ")"),
                    id: "".concat(plugin.name, ":section:agents"),
                    children: agentChildren,
                    extended: true,
                });
            }
            // Skills section
            if ((_c = plugin.skills) === null || _c === void 0 ? void 0 : _c.length) {
                var skillChildren = plugin.skills.map(function (skill) {
                    var name = skill.split("/").pop() || skill;
                    return {
                        name: name,
                        id: "".concat(plugin.name, ":skill:").concat(skill),
                    };
                });
                children.push({
                    name: "\u2605 SKILLS (".concat(plugin.skills.length, ")"),
                    id: "".concat(plugin.name, ":section:skills"),
                    children: skillChildren,
                    extended: true,
                });
            }
            // Hooks section
            if ((_d = plugin.hooks) === null || _d === void 0 ? void 0 : _d.length) {
                var hookChildren = plugin.hooks.map(function (hook, idx) {
                    var label = hook.command ? "".concat(hook.event, ":").concat(hook.command) : hook.event;
                    return {
                        name: label,
                        id: "".concat(plugin.name, ":hook:").concat(hook.event, ":").concat(idx),
                    };
                });
                children.push({
                    name: "\u26A1 HOOKS (".concat(plugin.hooks.length, ")"),
                    id: "".concat(plugin.name, ":section:hooks"),
                    children: hookChildren,
                    extended: true,
                });
            }
            // MCPs section
            if ((_e = plugin.mcps) === null || _e === void 0 ? void 0 : _e.length) {
                var mcpChildren = plugin.mcps.map(function (mcp) {
                    return {
                        name: mcp,
                        id: "".concat(plugin.name, ":mcp:").concat(mcp),
                    };
                });
                children.push({
                    name: "\u2699 MCPs (".concat(plugin.mcps.length, ")"),
                    id: "".concat(plugin.name, ":section:mcps"),
                    children: mcpChildren,
                    extended: true,
                });
            }
            return {
                name: plugin.name.toUpperCase(),
                id: "".concat(plugin.name, ":root"),
                children: children,
                extended: true,
            };
        }
        function getCheckbox(id, node) {
            if (node && node.children && node.children.length > 0) {
                // Node with children - check if all children are selected
                var allChildrenSelected = getAllDescendantIds(node).every(function (childId) { return selected.has(childId); });
                var someChildrenSelected = getAllDescendantIds(node).some(function (childId) { return selected.has(childId); });
                if (allChildrenSelected) {
                    return "{green-fg}[✓]{/green-fg}";
                }
                else if (someChildrenSelected) {
                    return "{yellow-fg}[▣]{/yellow-fg}";
                }
                else {
                    return "[ ]";
                }
            }
            else {
                // Leaf node
                return selected.has(id) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
            }
        }
        function getAllDescendantIds(node) {
            var ids = [];
            if (!node.children)
                return ids;
            for (var _i = 0, _a = node.children; _i < _a.length; _i++) {
                var child = _a[_i];
                if (child.children && child.children.length > 0) {
                    ids.push.apply(ids, getAllDescendantIds(child));
                }
                else {
                    ids.push(child.id);
                }
            }
            return ids;
        }
        function switchToTab(tabIndex, preservePosition) {
            if (isChangingTab)
                return;
            if (!screen || screen.destroyed)
                return;
            isChangingTab = true;
            currentTabIndex = tabIndex;
            var plugin = registry.plugins[tabIndex];
            // Clean up event listeners before detaching to prevent memory leaks
            contentBox.children.forEach(function (child) {
                if (child.removeAllListeners) {
                    child.removeAllListeners('select');
                }
                child.detach();
            });
            var treeData = buildTreeData(plugin);
            // Flatten tree to list with proper labels
            var flatItems = [];
            function flattenTree(node, depth) {
                if (depth === void 0) { depth = 0; }
                var indent = "  ".repeat(depth);
                var checkbox = getCheckbox(node.id, node);
                flatItems.push({
                    label: "".concat(indent).concat(checkbox, " ").concat(node.name),
                    id: node.id,
                    node: node,
                });
                if (node.children && node.extended) {
                    for (var _i = 0, _a = node.children; _i < _a.length; _i++) {
                        var child = _a[_i];
                        flattenTree(child, depth + 1);
                    }
                }
            }
            flattenTree(treeData);
            currentTree = blessed.list({
                screen: screen,
                top: 0,
                left: 0,
                width: "100%-2",
                height: "100%-2",
                items: flatItems.map(function (item) { return item.label; }),
                keys: true,
                vi: true,
                scrollable: true,
                alwaysScroll: true,
                scrollbar: {
                    ch: "█",
                    style: {
                        fg: "cyan",
                    },
                },
                tags: true,
                style: {
                    selected: {
                        bg: "blue",
                        fg: "white",
                        bold: true,
                    },
                },
            });
            currentTree.on('select', function (_item, index) {
                var selectedItem = flatItems[index];
                if (!selectedItem)
                    return;
                var descendantIds = getAllDescendantIds(selectedItem.node);
                if (descendantIds.length > 0) {
                    // Node with children - toggle all descendants
                    var allSelected = descendantIds.every(function (id) { return selected.has(id); });
                    if (allSelected) {
                        descendantIds.forEach(function (id) { return selected.delete(id); });
                    }
                    else {
                        descendantIds.forEach(function (id) { return selected.add(id); });
                    }
                }
                else {
                    // Leaf node - toggle itself
                    if (selected.has(selectedItem.id)) {
                        selected.delete(selectedItem.id);
                    }
                    else {
                        selected.add(selectedItem.id);
                    }
                }
                // Refresh tab preserving position
                switchToTab(currentTabIndex, index);
            });
            contentBox.append(currentTree);
            currentTree.focus();
            // Restore position if provided
            if (preservePosition !== undefined && preservePosition < flatItems.length) {
                currentTree.select(preservePosition);
            }
            tabBar.selectTab(tabIndex);
            screen.render();
            isChangingTab = false;
        }
        // Initialize with first tab
        switchToTab(0);
        // Tab navigation
        screen.key(["tab"], function () {
            currentTabIndex = (currentTabIndex + 1) % registry.plugins.length;
            switchToTab(currentTabIndex);
        });
        screen.key(["S-tab"], function () {
            currentTabIndex = (currentTabIndex - 1 + registry.plugins.length) % registry.plugins.length;
            switchToTab(currentTabIndex);
        });
        // Space to select
        screen.key(["space"], function () {
            if (!currentTree)
                return;
            var selectedIndex = currentTree.selected;
            currentTree.emit('action');
            currentTree.emit('select', currentTree.items[selectedIndex], selectedIndex);
        });
        // Confirm - T074-T079: TUI Integration
        screen.key(["enter"], function () {
            // Guard: Don't destroy screen during tab switches
            if (isChangingTab)
                return;
            // T075: Collect selected component IDs (filter out section/root nodes)
            var selectedItems = Array.from(selected).filter(function (id) { return !id.includes(":section:") && !id.endsWith(":root"); });
            screen.destroy();
            cleanup();
            // T079: Handle empty selection case
            if (selectedItems.length === 0) {
                console.log('No items selected. Exiting without creating active-config.json');
                resolve();
                return;
            }
            try {
                // T076: Call filterRegistry() with registry and selected IDs
                var selectedIds = new Set(selectedItems);
                var filteredRegistry = filterRegistry(registry, selectedIds);
                // T077: Call writeActiveConfig() to generate active-config.json
                writeActiveConfig(filteredRegistry);
                // T078: Success message already shown by writeActiveConfig()
                resolve();
            }
            catch (error) {
                console.error('Error generating active-config.json:', error.message);
                process.exit(1);
            }
        });
        // Quit
        screen.key(["q", "C-c"], function () {
            screen.destroy();
            cleanup();
            resolve();
        });
        screen.render();
    });
}
// Only run if executed directly (not imported)
if (require.main === module) {
    try {
        main();
    }
    catch (error) {
        cleanup();
        console.error("Error:", error);
        process.exit(1);
    }
}
