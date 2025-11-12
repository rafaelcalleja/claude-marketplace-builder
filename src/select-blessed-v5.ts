#!/usr/bin/env node
import blessed from "blessed";
import contrib from "blessed-contrib";
import { readFileSync } from "fs";
import { resolve } from "path";

interface Plugin {
  name: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: any[];
  mcps?: string[];
}

interface Registry {
  plugins: Plugin[];
}

interface TreeNode {
  name: string;
  id: string;
  children?: TreeNode[];
  extended?: boolean;
}

// Load registry
function loadRegistry(): Registry {
  const registryPath = resolve(process.cwd(), "registry.json");
  return JSON.parse(readFileSync(registryPath, "utf-8"));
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
  });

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
      const hookChildren: TreeNode[] = plugin.hooks.map((hook, idx) => {
        const label = hook.command ? `${hook.event}:${hook.command}` : hook.event;
        return {
          name: label,
          id: `${plugin.name}:hook:${hook.event}:${idx}`,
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
      const mcpChildren: TreeNode[] = plugin.mcps.map(mcp => {
        return {
          name: mcp,
          id: `${plugin.name}:mcp:${mcp}`,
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

  function updateTreeLabels(node: TreeNode): any {
    const checkbox = getCheckbox(node.id, node);
    const result: any = {
      name: `${checkbox} ${node.name}`,
      id: node.id,
      extended: node.extended !== undefined ? node.extended : true,
    };

    if (node.children) {
      result.children = node.children.map(child => updateTreeLabels(child));
    }

    return result;
  }

  function convertToContribFormat(node: TreeNode): any {
    const result: any = {
      extended: node.extended !== undefined ? node.extended : true,
      nodeId: node.id, // Store id as custom property
    };

    if (node.children && node.children.length > 0) {
      result.children = {};
      for (const child of node.children) {
        const childData = convertToContribFormat(child);
        const childCheckbox = getCheckbox(child.id, child);
        const childName = `${childCheckbox} ${child.name}`;
        result.children[childName] = childData;
      }
    }

    return result;
  }

  function switchToTab(tabIndex: number, preservePosition?: number) {
    if (isChangingTab) return;
    isChangingTab = true;

    currentTabIndex = tabIndex;
    const plugin = registry.plugins[tabIndex];

    contentBox.children.forEach((child: any) => child.detach());

    const treeData = buildTreeData(plugin);

    // Convert to contrib.tree format
    const contribData = convertToContribFormat(treeData);
    const checkbox = getCheckbox(treeData.id, treeData);
    const rootName = `${checkbox} ${treeData.name}`;

    // Add nodeId to root data
    contribData.nodeId = treeData.id;

    const treeFormatted = {
      extended: true,
      children: {
        [rootName]: contribData
      }
    };

    currentTree = contrib.tree({
      top: 0,
      left: 0,
      width: "100%-2",
      height: "100%-2",
      keys: ['space'],
      vi: true,
      scrollable: true,
      tags: true,
      style: {
        fg: "white",
        selected: {
          bg: "blue",
          fg: "white",
        },
      },
      template: {
        lines: true,
      },
    });

    currentTree.setData(treeFormatted);

    currentTree.on('select', (node: any) => {
      if (!node || !node.nodeId) return;

      const treeNode = findNodeById(treeData, node.nodeId);
      if (!treeNode) return;

      const descendantIds = getAllDescendantIds(treeNode);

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
        if (selected.has(treeNode.id)) {
          selected.delete(treeNode.id);
        } else {
          selected.add(treeNode.id);
        }
      }

      // Refresh tab - contrib.tree doesn't have select index
      switchToTab(currentTabIndex);
    });

    contentBox.append(currentTree);

    // Don't focus immediately - let screen render first
    setImmediate(() => {
      if (currentTree) currentTree.focus();
    });

    tabBar.selectTab(tabIndex);
    screen.render();

    isChangingTab = false;
  }

  function findNodeById(node: TreeNode, id: string): TreeNode | null {
    if (node.id === id) return node;

    if (node.children) {
      for (const child of node.children) {
        const found = findNodeById(child, id);
        if (found) return found;
      }
    }

    return null;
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
    currentTree.emit('action');
  });

  // Confirm
  screen.key(["enter"], () => {
    const selectedItems = Array.from(selected).filter(
      id => !id.includes(":section:") && !id.endsWith(":root")
    );
    screen.destroy();
    cleanup();
    selectedItems.forEach((id) => console.log(id));
    process.exit(0);
  });

  // Quit
  screen.key(["q", "C-c"], () => {
    screen.destroy();
    cleanup();
    process.exit(0);
  });

  screen.render();
}

try {
  main();
} catch (error) {
  cleanup();
  console.error("Error:", error);
  process.exit(1);
}
