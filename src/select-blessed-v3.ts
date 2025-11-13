#!/usr/bin/env node
import
    * as blessed from "blessed";
import { readFileSync, writeFileSync, renameSync, unlinkSync } from "fs";
import { resolve } from "path";
import { Registry, Plugin, TreeNode } from "./lib/types";

// Load registry
function loadRegistry(): Registry {
  const registryPath = resolve(process.cwd(), "registry.json");
  try {
    const content = readFileSync(registryPath, "utf-8");
    return JSON.parse(content);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      throw new Error('Registry file not found. Run curator add-plugin first.');
    }
    if (error instanceof SyntaxError) {
      throw new Error(`Malformed registry.json: ${error.message}`);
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
function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
  // T062: Create new registry object (immutability)
  const filtered: Registry = {
    version: registry.version,
    plugins: []
  };

  // T063: Core logic - Set-based lookup and component ID parsing
  for (const plugin of registry.plugins) {
    const filteredPlugin: Plugin = {
      name: plugin.name,
      source: plugin.source, // T064: Preserve metadata
      // T065: Empty arrays for unselected types (never undefined)
      commands: plugin.commands?.filter(cmd =>
        selectedIds.has(`${plugin.name}:command:${cmd}`)
      ) || [],
      agents: plugin.agents?.filter(agent =>
        selectedIds.has(`${plugin.name}:agent:${agent}`)
      ) || [],
      skills: plugin.skills?.filter(skill =>
        selectedIds.has(`${plugin.name}:skill:${skill}`)
      ) || [],
      hooks: plugin.hooks?.filter((hook) =>
        selectedIds.has(hook.id)
      ) || [],
      mcps: plugin.mcps?.filter(mcp =>
        selectedIds.has(mcp.id)
      ) || []
    };

    // T066: Plugin exclusion when zero components selected
    const hasComponents =
      (filteredPlugin.commands?.length || 0) > 0 ||
      (filteredPlugin.agents?.length || 0) > 0 ||
      (filteredPlugin.skills?.length || 0) > 0 ||
      (filteredPlugin.hooks?.length || 0) > 0 ||
      (filteredPlugin.mcps?.length || 0) > 0;

    if (hasComponents) {
      filtered.plugins.push(filteredPlugin);
    }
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
function writeActiveConfig(
  config: Registry,
  targetPath: string = 'active-config.json'
): void {
  const tempPath = `.${targetPath}.tmp`;

  try {
    // T069: Atomic write - write to temp file first
    writeFileSync(tempPath, JSON.stringify(config, null, 2), 'utf-8');

    // T070: Atomic rename - rename temp to final
    try {
      renameSync(tempPath, targetPath);
    } catch (err: any) {
      // Windows fallback: copy + delete
      if (err.code === 'EPERM' || err.code === 'EACCES') {
        writeFileSync(targetPath, readFileSync(tempPath, 'utf-8'), 'utf-8');
        unlinkSync(tempPath);
      } else {
        throw err;
      }
    }

    console.log('✓ Generated active-config.json');
  } catch (err: any) {
    // T071: Cleanup temp file on failure
    try {
      unlinkSync(tempPath);
    } catch {}

    // T072-T073: Error handling for filesystem errors
    if (err.code === 'EACCES') {
      console.error(`✖ Permission denied: Cannot write to ${targetPath}`);
    } else if (err.code === 'ENOSPC') {
      console.error(`✖ No space left on device`);
    } else {
      console.error(`✖ Failed to write active-config.json: ${err.message}`);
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
export function main(): Promise<void> {
  return new Promise((resolve) => {
    const registry = loadRegistry();
    const selected = new Set<string>();

    const screen = blessed.screen({
      smartCSR: true,
      title: "Plugin Curator",
    });

  const titleBox = blessed.box({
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

  const helpBox = blessed.box({
    top: 3,
    left: 0,
    width: "100%",
    height: 3,
    content:
      " {yellow-fg}↑↓{/yellow-fg} Navigate  {yellow-fg}SPACE{/yellow-fg} Select  {yellow-fg}TAB{/yellow-fg} Next Plugin  {yellow-fg}ENTER{/yellow-fg} Confirm  {yellow-fg}Q{/yellow-fg} Quit",
    tags: true,
    style: {
      fg: "white",
      bg: "black",
    },
  });

  screen.append(titleBox);
  screen.append(helpBox);

  // Tab bar
  const tabBar = blessed.listbar({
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
    commands: registry.plugins.reduce((acc, plugin, idx) => {
      acc[plugin.name] = {
        keys: [],
        callback: () => switchToTab(idx),
      };
      return acc;
    }, {} as any),
  } as any);

  screen.append(tabBar);

  // Content area for active plugin
  const contentBox = blessed.box({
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

  let currentTabIndex = 0;
  let currentTree: any = null;
  let isChangingTab = false;

  function buildTreeData(plugin: Plugin): TreeNode {
    const children: TreeNode[] = [];

    // Commands section
    if (plugin.commands?.length) {
      const commandChildren: TreeNode[] = plugin.commands.map(cmd => {
        const name = cmd.split("/").pop()?.replace(".md", "") || cmd;
        return {
          name,
          id: `${plugin.name}:command:${cmd}`,
        };
      });

      children.push({
        name: `» COMMANDS (${plugin.commands.length})`,
        id: `${plugin.name}:section:commands`,
        children: commandChildren,
        extended: true,
      });
    }

    // Agents section
    if (plugin.agents?.length) {
      const agentChildren: TreeNode[] = plugin.agents.map(agent => {
        const name = agent.split("/").pop()?.replace(".md", "") || agent;
        return {
          name,
          id: `${plugin.name}:agent:${agent}`,
        };
      });

      children.push({
        name: `↠ AGENTS (${plugin.agents.length})`,
        id: `${plugin.name}:section:agents`,
        children: agentChildren,
        extended: true,
      });
    }

    // Skills section
    if (plugin.skills?.length) {
      const skillChildren: TreeNode[] = plugin.skills.map(skill => {
        const name = skill.split("/").pop() || skill;
        return {
          name,
          id: `${plugin.name}:skill:${skill}`,
        };
      });

      children.push({
        name: `★ SKILLS (${plugin.skills.length})`,
        id: `${plugin.name}:section:skills`,
        children: skillChildren,
        extended: true,
      });
    }

    // Hooks section
    if (plugin.hooks?.length) {
      const hookChildren: TreeNode[] = plugin.hooks.map((hook) => {
        const matcherLabel = hook.config.matcher || 'always';
        const commandSnippet = hook.config.command.substring(0, 40);
        const label = `${hook.event}: ${matcherLabel} (${commandSnippet}...)`;
        return {
          name: label,
          id: hook.id,
        };
      });

      children.push({
        name: `⚡ HOOKS (${plugin.hooks.length})`,
        id: `${plugin.name}:section:hooks`,
        children: hookChildren,
        extended: true,
      });
    }

    // MCPs section
    if (plugin.mcps?.length) {
      const mcpChildren: TreeNode[] = plugin.mcps.map((mcp) => {
        const label = `${mcp.name}: ${mcp.config.command}`;
        return {
          name: label,
          id: mcp.id,
        };
      });

      children.push({
        name: `⚙ MCPs (${plugin.mcps.length})`,
        id: `${plugin.name}:section:mcps`,
        children: mcpChildren,
        extended: true,
      });
    }

    return {
      name: plugin.name.toUpperCase(),
      id: `${plugin.name}:root`,
      children,
      extended: true,
    };
  }

  function getCheckbox(id: string, node?: TreeNode): string {
    if (node && node.children && node.children.length > 0) {
      // Node with children - check if all children are selected
      const allChildrenSelected = getAllDescendantIds(node).every(childId => selected.has(childId));
      const someChildrenSelected = getAllDescendantIds(node).some(childId => selected.has(childId));

      if (allChildrenSelected) {
        return "{green-fg}[✓]{/green-fg}";
      } else if (someChildrenSelected) {
        return "{yellow-fg}[▣]{/yellow-fg}";
      } else {
        return "[ ]";
      }
    } else {
      // Leaf node
      return selected.has(id) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
    }
  }

  function getAllDescendantIds(node: TreeNode): string[] {
    const ids: string[] = [];
    if (!node.children) return ids;

    for (const child of node.children) {
      if (child.children && child.children.length > 0) {
        ids.push(...getAllDescendantIds(child));
      } else {
        ids.push(child.id);
      }
    }
    return ids;
  }


  function switchToTab(tabIndex: number, preservePosition?: number) {
    if (isChangingTab) return;
    if (!screen || (screen as any).destroyed) return;
    isChangingTab = true;

    currentTabIndex = tabIndex;
    const plugin = registry.plugins[tabIndex];

    // Clean up event listeners before detaching to prevent memory leaks
    contentBox.children.forEach((child: any) => {
      if (child.removeAllListeners) {
        child.removeAllListeners('select');
      }
      child.detach();
    });

    const treeData = buildTreeData(plugin);

    // Flatten tree to list with proper labels
    const flatItems: Array<{label: string, id: string, node: TreeNode}> = [];

    function flattenTree(node: TreeNode, depth: number = 0) {
      const indent = "  ".repeat(depth);
      const checkbox = getCheckbox(node.id, node);
      flatItems.push({
        label: `${indent}${checkbox} ${node.name}`,
        id: node.id,
        node: node,
      });

      if (node.children && node.extended) {
        for (const child of node.children) {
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
      items: flatItems.map(item => item.label),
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

    currentTree.on('select', (_item: any, index: number) => {
      const selectedItem = flatItems[index];
      if (!selectedItem) return;

      const descendantIds = getAllDescendantIds(selectedItem.node);

      if (descendantIds.length > 0) {
        // Node with children - toggle all descendants
        const allSelected = descendantIds.every(id => selected.has(id));

        if (allSelected) {
          descendantIds.forEach(id => selected.delete(id));
        } else {
          descendantIds.forEach(id => selected.add(id));
        }
      } else {
        // Leaf node - toggle itself
        if (selected.has(selectedItem.id)) {
          selected.delete(selectedItem.id);
        } else {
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
  screen.key(["tab"], () => {
    currentTabIndex = (currentTabIndex + 1) % registry.plugins.length;
    switchToTab(currentTabIndex);
  });

  screen.key(["S-tab"], () => {
    currentTabIndex = (currentTabIndex - 1 + registry.plugins.length) % registry.plugins.length;
    switchToTab(currentTabIndex);
  });

  // Space to select
  screen.key(["space"], () => {
    if (!currentTree) return;
    const selectedIndex = currentTree.selected;
    currentTree.emit('action');
    currentTree.emit('select', currentTree.items[selectedIndex], selectedIndex);
  });

  // Confirm - T074-T079: TUI Integration
    screen.key(["enter"], () => {
      // Guard: Don't destroy screen during tab switches
      if (isChangingTab) return;

      // T075: Collect selected component IDs (filter out section/root nodes)
      const selectedItems = Array.from(selected).filter(
        id => !id.includes(":section:") && !id.endsWith(":root")
      );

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
        const selectedIds = new Set(selectedItems);
        const filteredRegistry = filterRegistry(registry, selectedIds);

        // T077: Call writeActiveConfig() to generate active-config.json
        writeActiveConfig(filteredRegistry);
        // T078: Success message already shown by writeActiveConfig()

        resolve();
      } catch (error: any) {
        console.error('Error generating active-config.json:', error.message);
        process.exit(1);
      }
    });

    // Quit
    screen.key(["q", "C-c"], () => {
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
  } catch (error) {
    cleanup();
    console.error("Error:", error);
    process.exit(1);
  }
}
