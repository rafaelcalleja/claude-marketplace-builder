#!/usr/bin/env node
import blessed from "blessed";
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

interface SelectableItem {
  id: string;
  type: "command" | "agent" | "skill" | "hook" | "mcp";
  label: string;
  fullId: string;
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
  const allItems: SelectableItem[] = [];
  const selected = new Set<string>();

  // Build flat list of all selectable items
  for (const plugin of registry.plugins) {
    if (plugin.commands) {
      for (const cmd of plugin.commands) {
        const name = cmd.split("/").pop()?.replace(".md", "") || cmd;
        const fullId = `${plugin.name}:command:${cmd}`;
        allItems.push({ id: fullId, type: "command", label: name, fullId });
      }
    }
    if (plugin.agents) {
      for (const agent of plugin.agents) {
        const name = agent.split("/").pop()?.replace(".md", "") || agent;
        const fullId = `${plugin.name}:agent:${agent}`;
        allItems.push({ id: fullId, type: "agent", label: name, fullId });
      }
    }
    if (plugin.skills) {
      for (const skill of plugin.skills) {
        const name = skill.split("/").pop() || skill;
        const fullId = `${plugin.name}:skill:${skill}`;
        allItems.push({ id: fullId, type: "skill", label: name, fullId });
      }
    }
    if (plugin.hooks) {
      for (let idx = 0; idx < plugin.hooks.length; idx++) {
        const hook = plugin.hooks[idx];
        const label = hook.command ? `${hook.event}:${hook.command}` : hook.event;
        const fullId = `${plugin.name}:hook:${hook.event}:${idx}`;
        allItems.push({ id: fullId, type: "hook", label, fullId });
      }
    }
    if (plugin.mcps) {
      for (const mcp of plugin.mcps) {
        const fullId = `${plugin.name}:mcp:${mcp}`;
        allItems.push({ id: fullId, type: "mcp", label: mcp, fullId });
      }
    }
  }

  // Create screen
  const screen = blessed.screen({
    smartCSR: true,
    title: "Plugin Curator",
  });

  // Title box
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

  // Help box
  const helpBox = blessed.box({
    top: 3,
    left: 0,
    width: "100%",
    height: 3,
    content:
      " {yellow-fg}↑↓{/yellow-fg} Navigate  {yellow-fg}SPACE{/yellow-fg} Select  {yellow-fg}ENTER{/yellow-fg} Confirm  {yellow-fg}Q{/yellow-fg} Quit",
    tags: true,
    style: {
      fg: "white",
      bg: "black",
    },
  });

  screen.append(titleBox);
  screen.append(helpBox);

  // Create container for plugin boxes
  const container = blessed.box({
    top: 6,
    left: "center",
    width: "90%",
    height: "100%-8",
    scrollable: true,
    alwaysScroll: true,
    scrollbar: {
      ch: "█",
      style: {
        fg: "cyan",
      },
    },
    keys: true,
    vi: true,
    mouse: true,
  });

  screen.append(container);

  let currentTop = 0;
  const pluginBoxes: any[] = [];
  const pluginLists: any[] = [];

  // Create a box for each plugin
  for (const plugin of registry.plugins) {
    const items: string[] = [];
    const itemIds: string[] = [];

    // Add "Select All" option at the top
    items.push(`{bold}{cyan-fg}☑ Select All Plugin{/cyan-fg}{/bold}`);
    itemIds.push(`${plugin.name}:selectall`);

    // Add commands
    if (plugin.commands?.length) {
      items.push(`{bold}» COMMANDS (${plugin.commands.length}){/bold}`);
      itemIds.push(`${plugin.name}:section:commands`);

      for (const cmd of plugin.commands) {
        const name = cmd.split("/").pop()?.replace(".md", "") || cmd;
        const fullId = `${plugin.name}:command:${cmd}`;
        items.push(`  └─ ${name}`);
        itemIds.push(fullId);
      }
    }

    // Add agents
    if (plugin.agents?.length) {
      items.push(`{bold}↠ AGENTS (${plugin.agents.length}){/bold}`);
      itemIds.push(`${plugin.name}:section:agents`);

      for (const agent of plugin.agents) {
        const name = agent.split("/").pop()?.replace(".md", "") || agent;
        const fullId = `${plugin.name}:agent:${agent}`;
        items.push(`  └─ ${name}`);
        itemIds.push(fullId);
      }
    }

    // Add skills
    if (plugin.skills?.length) {
      items.push(`{bold}★ SKILLS (${plugin.skills.length}){/bold}`);
      itemIds.push(`${plugin.name}:section:skills`);

      for (const skill of plugin.skills) {
        const name = skill.split("/").pop() || skill;
        const fullId = `${plugin.name}:skill:${skill}`;
        items.push(`  └─ ${name}`);
        itemIds.push(fullId);
      }
    }

    // Add hooks
    if (plugin.hooks?.length) {
      items.push(`{bold}⚡ HOOKS (${plugin.hooks.length}){/bold}`);
      itemIds.push(`${plugin.name}:section:hooks`);

      for (let idx = 0; idx < plugin.hooks.length; idx++) {
        const hook = plugin.hooks[idx];
        const label = hook.command ? `${hook.event}:${hook.command}` : hook.event;
        const fullId = `${plugin.name}:hook:${hook.event}:${idx}`;
        items.push(`  └─ ${label}`);
        itemIds.push(fullId);
      }
    }

    // Add MCPs
    if (plugin.mcps?.length) {
      items.push(`{bold}⚙ MCPs (${plugin.mcps.length}){/bold}`);
      itemIds.push(`${plugin.name}:section:mcps`);

      for (const mcp of plugin.mcps) {
        const fullId = `${plugin.name}:mcp:${mcp}`;
        items.push(`  └─ ${mcp}`);
        itemIds.push(fullId);
      }
    }

    const boxHeight = items.length + 2; // +2 for borders

    // Create box for this plugin
    const pluginBox = blessed.box({
      top: currentTop,
      left: 0,
      width: "100%",
      height: boxHeight,
      label: ` ${plugin.name.toUpperCase()} `,
      border: {
        type: "line",
      },
      style: {
        border: {
          fg: "cyan",
        },
      },
      tags: true,
    });

    // Create list inside the box
    const list = blessed.list({
      top: 0,
      left: 0,
      width: "100%-2",
      height: "100%-2",
      items: items.map((item, idx) => {
        const id = itemIds[idx];

        // "Select All" checkbox
        if (id.endsWith(":selectall")) {
          const checkbox = "[ ]";
          return `${checkbox} ${item}`;
        }

        // Section headers don't get checkboxes
        if (id.includes(":section:")) {
          return item;
        }

        // Regular items
        const checkbox = selected.has(id) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
        return `${checkbox} ${item}`;
      }),
      tags: true,
      style: {
        selected: {
          bg: "blue",
          fg: "white",
          bold: true,
        },
      },
    });

    pluginBox.append(list);
    container.append(pluginBox);

    pluginBoxes.push(pluginBox);
    pluginLists.push({ list, itemIds });

    currentTop += boxHeight;
  }

  // Focus first list
  if (pluginLists.length > 0) {
    pluginLists[0].list.focus();
  }

  let currentListIndex = 0;

  // Navigation between lists
  screen.key(["down", "j"], () => {
    const currentList = pluginLists[currentListIndex].list;
    if (currentList.selected < currentList.items.length - 1) {
      currentList.down();
    } else if (currentListIndex < pluginLists.length - 1) {
      currentListIndex++;
      pluginLists[currentListIndex].list.focus();
      pluginLists[currentListIndex].list.select(0);
    }
    screen.render();
  });

  screen.key(["up", "k"], () => {
    const currentList = pluginLists[currentListIndex].list;
    if (currentList.selected > 0) {
      currentList.up();
    } else if (currentListIndex > 0) {
      currentListIndex--;
      const prevList = pluginLists[currentListIndex].list;
      prevList.focus();
      prevList.select(prevList.items.length - 1);
    }
    screen.render();
  });

  // Selection
  screen.key(["space"], () => {
    const { list, itemIds } = pluginLists[currentListIndex];
    const idx = list.selected;
    const itemId = itemIds[idx];

    // Handle "Select All" option
    if (itemId.endsWith(":selectall")) {
      const pluginName = itemId.split(":")[0];
      const pluginItemIds = itemIds.filter(
        (id) => !id.includes(":section:") && !id.endsWith(":selectall") && id.startsWith(pluginName)
      );

      // Check if all items are selected
      const allSelected = pluginItemIds.every((id) => selected.has(id));

      if (allSelected) {
        // Deselect all
        pluginItemIds.forEach((id) => selected.delete(id));
      } else {
        // Select all
        pluginItemIds.forEach((id) => selected.add(id));
      }
    } else if (!itemId.includes(":section:")) {
      // Toggle individual item
      if (selected.has(itemId)) {
        selected.delete(itemId);
      } else {
        selected.add(itemId);
      }
    }

    // Update display
    list.setItems(
      list.items.map((item: string, i: number) => {
        const id = itemIds[i];

        // Special handling for "Select All"
        if (id.endsWith(":selectall")) {
          const pluginName = id.split(":")[0];
          const pluginItemIds = itemIds.filter(
            (itemId) => !itemId.includes(":section:") && !itemId.endsWith(":selectall") && itemId.startsWith(pluginName)
          );
          const allSelected = pluginItemIds.length > 0 && pluginItemIds.every((itemId) => selected.has(itemId));
          const someSelected = pluginItemIds.some((itemId) => selected.has(itemId));

          let checkbox;
          if (allSelected) {
            checkbox = "{green-fg}[✓]{/green-fg}";
          } else if (someSelected) {
            checkbox = "{yellow-fg}[▣]{/yellow-fg}";
          } else {
            checkbox = "[ ]";
          }
          const label = item.includes("]") ? item.substring(item.indexOf("]") + 2) : item;
          return `${checkbox} ${label}`;
        }

        // Section headers don't get checkboxes
        if (id.includes(":section:")) {
          return item.includes("]") ? item.substring(item.indexOf("]") + 2) : item;
        }

        // Regular items
        const checkbox = selected.has(id) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
        const label = item.includes("]") ? item.substring(item.indexOf("]") + 2) : item;
        return `${checkbox} ${label}`;
      })
    );

    screen.render();
  });

  // Confirm
  screen.key(["enter"], () => {
    const selectedItems = Array.from(selected).filter(
      id => !id.includes(":section:") && !id.endsWith(":selectall")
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
