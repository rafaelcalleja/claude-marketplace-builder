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

interface TreeItem {
  id: string;
  label: string;
  type: "plugin" | "type" | "item";
  children?: string[]; // IDs of children for hierarchical selection
  parent?: string;
  depth: number;
}

// Load registry
function loadRegistry(): Registry {
  const registryPath = resolve(process.cwd(), "registry.json");
  return JSON.parse(readFileSync(registryPath, "utf-8"));
}

// Build flat list with hierarchy info
function buildTree(registry: Registry): TreeItem[] {
  const items: TreeItem[] = [];
  let idCounter = 0;

  for (const plugin of registry.plugins) {
    const pluginId = `item_${idCounter++}`;
    const childIds: string[] = [];

    // Plugin header
    items.push({
      id: pluginId,
      label: `╔═══ ${plugin.name.toUpperCase()} ═══╗`,
      type: "plugin",
      children: [],
      depth: 0,
    });

    // Commands
    if (plugin.commands?.length) {
      const typeId = `item_${idCounter++}`;
      const typeChildren: string[] = [];

      items.push({
        id: typeId,
        label: `║ ⚙  COMMANDS (${plugin.commands.length})`,
        type: "type",
        children: [],
        parent: pluginId,
        depth: 1,
      });

      for (const cmd of plugin.commands) {
        const itemId = `item_${idCounter++}`;
        const name = cmd.split("/").pop()?.replace(".md", "") || cmd;
        const fullId = `${plugin.name}:command:${cmd}`;

        items.push({
          id: itemId,
          label: `║   └─ ${name}`,
          type: "item",
          parent: typeId,
          depth: 2,
        });

        (items.find((i) => i.id === itemId) as any).fullId = fullId;
        typeChildren.push(itemId);
        childIds.push(itemId);
      }

      items.find((i) => i.id === typeId)!.children = typeChildren;
      childIds.push(typeId);
    }

    // Agents
    if (plugin.agents?.length) {
      const typeId = `item_${idCounter++}`;
      const typeChildren: string[] = [];

      items.push({
        id: typeId,
        label: `║ 🤖 AGENTS (${plugin.agents.length})`,
        type: "type",
        children: [],
        parent: pluginId,
        depth: 1,
      });

      for (const agent of plugin.agents) {
        const itemId = `item_${idCounter++}`;
        const name = agent.split("/").pop()?.replace(".md", "") || agent;
        const fullId = `${plugin.name}:agent:${agent}`;

        items.push({
          id: itemId,
          label: `║   └─ ${name}`,
          type: "item",
          parent: typeId,
          depth: 2,
        });

        (items.find((i) => i.id === itemId) as any).fullId = fullId;
        typeChildren.push(itemId);
        childIds.push(itemId);
      }

      items.find((i) => i.id === typeId)!.children = typeChildren;
      childIds.push(typeId);
    }

    // Skills
    if (plugin.skills?.length) {
      const typeId = `item_${idCounter++}`;
      const typeChildren: string[] = [];

      items.push({
        id: typeId,
        label: `║ ✨ SKILLS (${plugin.skills.length})`,
        type: "type",
        children: [],
        parent: pluginId,
        depth: 1,
      });

      for (const skill of plugin.skills) {
        const itemId = `item_${idCounter++}`;
        const name = skill.split("/").pop() || skill;
        const fullId = `${plugin.name}:skill:${skill}`;

        items.push({
          id: itemId,
          label: `║   └─ ${name}`,
          type: "item",
          parent: typeId,
          depth: 2,
        });

        (items.find((i) => i.id === itemId) as any).fullId = fullId;
        typeChildren.push(itemId);
        childIds.push(itemId);
      }

      items.find((i) => i.id === typeId)!.children = typeChildren;
      childIds.push(typeId);
    }

    // Hooks
    if (plugin.hooks?.length) {
      const typeId = `item_${idCounter++}`;
      const typeChildren: string[] = [];

      items.push({
        id: typeId,
        label: `║ 🪝 HOOKS (${plugin.hooks.length})`,
        type: "type",
        children: [],
        parent: pluginId,
        depth: 1,
      });

      for (let idx = 0; idx < plugin.hooks.length; idx++) {
        const hook = plugin.hooks[idx];
        const itemId = `item_${idCounter++}`;
        const fullId = `${plugin.name}:hook:${hook.event}:${idx}`;

        items.push({
          id: itemId,
          label: `║   └─ ${hook.event}`,
          type: "item",
          parent: typeId,
          depth: 2,
        });

        (items.find((i) => i.id === itemId) as any).fullId = fullId;
        typeChildren.push(itemId);
        childIds.push(itemId);
      }

      items.find((i) => i.id === typeId)!.children = typeChildren;
      childIds.push(typeId);
    }

    // MCPs
    if (plugin.mcps?.length) {
      const typeId = `item_${idCounter++}`;
      const typeChildren: string[] = [];

      items.push({
        id: typeId,
        label: `║ 🔌 MCPs (${plugin.mcps.length})`,
        type: "type",
        children: [],
        parent: pluginId,
        depth: 1,
      });

      for (const mcp of plugin.mcps) {
        const itemId = `item_${idCounter++}`;
        const fullId = `${plugin.name}:mcp:${mcp}`;

        items.push({
          id: itemId,
          label: `║   └─ ${mcp}`,
          type: "item",
          parent: typeId,
          depth: 2,
        });

        (items.find((i) => i.id === itemId) as any).fullId = fullId;
        typeChildren.push(itemId);
        childIds.push(itemId);
      }

      items.find((i) => i.id === typeId)!.children = typeChildren;
      childIds.push(typeId);
    }

    // Close plugin box
    items.push({
      id: `item_${idCounter++}`,
      label: `╚${"═".repeat(plugin.name.length + 8)}╝`,
      type: "plugin",
      depth: 0,
    });

    items.find((i) => i.id === pluginId)!.children = childIds;
  }

  return items;
}

// Main app
function main() {
  const registry = loadRegistry();
  const tree = buildTree(registry);
  const selected = new Set<string>();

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
    content: "{center}{bold}{cyan-fg}🎨 PLUGIN CURATOR{/cyan-fg}{/bold}{/center}",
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

  // List box
  const list = blessed.list({
    top: 6,
    left: "center",
    width: "90%",
    height: "100%-8",
    items: tree.map((item, idx) => {
      const checkbox = selected.has(item.id) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
      return `${checkbox} ${item.label}`;
    }),
    keys: true,
    vi: true,
    mouse: true,
    scrollbar: {
      ch: "█",
      style: {
        fg: "cyan",
      },
    },
    style: {
      selected: {
        bg: "blue",
        fg: "white",
        bold: true,
      },
      item: {
        fg: "white",
      },
      border: {
        fg: "cyan",
      },
    },
    border: {
      type: "line",
    },
    tags: true,
  });

  screen.append(titleBox);
  screen.append(helpBox);
  screen.append(list);

  list.focus();

  // Update list display
  function updateList() {
    const items = tree.map((item) => {
      const isSelected = selected.has(item.id);
      const hasChildren = item.children && item.children.length > 0;
      const allChildrenSelected =
        hasChildren && item.children!.every((childId) => selected.has(childId));

      let checkbox = "[ ]";
      if (isSelected || allChildrenSelected) {
        checkbox = "{green-fg}[✓]{/green-fg}";
      } else if (hasChildren && item.children!.some((childId) => selected.has(childId))) {
        checkbox = "{yellow-fg}[▣]{/yellow-fg}";
      }

      return `${checkbox} ${item.label}`;
    });

    list.setItems(items);
    screen.render();
  }

  // Handle selection
  list.key("space", () => {
    const idx = list.selected;
    const item = tree[idx];

    if (!item) return;

    const isSelected = selected.has(item.id);

    if (item.children && item.children.length > 0) {
      // Has children - toggle all
      if (isSelected) {
        selected.delete(item.id);
        item.children.forEach((childId) => {
          selected.delete(childId);
          const child = tree.find((t) => t.id === childId);
          if (child?.children) {
            child.children.forEach((grandchildId) => selected.delete(grandchildId));
          }
        });
      } else {
        selected.add(item.id);
        item.children.forEach((childId) => {
          selected.add(childId);
          const child = tree.find((t) => t.id === childId);
          if (child?.children) {
            child.children.forEach((grandchildId) => selected.add(grandchildId));
          }
        });
      }
    } else {
      // Leaf item - toggle
      if (isSelected) {
        selected.delete(item.id);
      } else {
        selected.add(item.id);
      }
    }

    updateList();
  });

  // Confirm selection
  list.key("enter", () => {
    // Print selected items
    const selectedItems = tree
      .filter((item) => selected.has(item.id) && item.type === "item")
      .map((item) => (item as any).fullId)
      .filter(Boolean);

    screen.destroy();
    selectedItems.forEach((id) => console.log(id));
    process.exit(0);
  });

  // Quit
  list.key(["q", "C-c"], () => {
    screen.destroy();
    process.exit(0);
  });

  updateList();
  screen.render();
}

try {
  main();
} catch (error) {
  console.error("Error:", error);
  process.exit(1);
}
