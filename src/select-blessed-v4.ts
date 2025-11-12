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

function loadRegistry(): Registry {
  const registryPath = resolve(process.cwd(), "registry.json");
  return JSON.parse(readFileSync(registryPath, "utf-8"));
}

function cleanup() {
  process.stdout.write('\x1B[?25h');
  if (process.stdin.isTTY && process.stdin.setRawMode) {
    process.stdin.setRawMode(false);
  }
  process.stdout.write('\x1Bc');
}

function main() {
  const registry = loadRegistry();
  const selected = new Set<string>();
  const collapsed = new Set<string>();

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
    content: " {yellow-fg}↑↓{/yellow-fg} Navigate  {yellow-fg}SPACE{/yellow-fg} Select/Expand  {yellow-fg}ENTER{/yellow-fg} Confirm  {yellow-fg}Q{/yellow-fg} Quit",
    tags: true,
    style: {
      fg: "white",
      bg: "black",
    },
  });

  screen.append(titleBox);
  screen.append(helpBox);

  const container = blessed.box({
    top: 6,
    left: "center",
    width: "90%",
    height: "100%-8",
    scrollable: true,
    alwaysScroll: true,
    keys: true,
    vi: true,
    mouse: true,
    scrollbar: {
      ch: "█",
      style: {
        fg: "cyan",
      },
    },
  });

  screen.append(container);

  let allItems: any[] = [];
  let currentSelectedIndex = 0;

  function buildItems() {
    const items: any[] = [];

    for (const plugin of registry.plugins) {
      items.push({
        type: "plugin-header",
        plugin: plugin.name,
        label: `{bold}{cyan-fg}${plugin.name.toUpperCase()}{/cyan-fg}{/bold}`,
        id: `${plugin.name}:header`,
      });

      if (plugin.commands?.length) {
        const sectionId = `${plugin.name}:section:commands`;
        const isCollapsed = collapsed.has(sectionId);
        const allCategoryItems = plugin.commands.map(cmd => `${plugin.name}:command:${cmd}`);
        const allSelected = allCategoryItems.every(id => selected.has(id));
        const someSelected = allCategoryItems.some(id => selected.has(id));

        let checkbox;
        if (allSelected) {
          checkbox = "{green-fg}[✓]{/green-fg}";
        } else if (someSelected) {
          checkbox = "{yellow-fg}[▣]{/yellow-fg}";
        } else {
          checkbox = "[ ]";
        }

        const expandIcon = isCollapsed ? "▶" : "▼";

        items.push({
          type: "section",
          plugin: plugin.name,
          section: "commands",
          label: `  ${checkbox} {bold}${expandIcon} COMMANDS (${plugin.commands.length}){/bold}`,
          id: sectionId,
          children: allCategoryItems,
        });

        if (!isCollapsed) {
          for (const cmd of plugin.commands) {
            const fullId = `${plugin.name}:command:${cmd}`;
            const name = cmd.split("/").pop()?.replace(".md", "") || cmd;
            const itemCheckbox = selected.has(fullId) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
            items.push({
              type: "item",
              plugin: plugin.name,
              section: "commands",
              label: `      ${itemCheckbox} ${name}`,
              id: fullId,
            });
          }
        }
      }

      if (plugin.agents?.length) {
        const sectionId = `${plugin.name}:section:agents`;
        const isCollapsed = collapsed.has(sectionId);
        const allCategoryItems = plugin.agents.map(agent => `${plugin.name}:agent:${agent}`);
        const allSelected = allCategoryItems.every(id => selected.has(id));
        const someSelected = allCategoryItems.some(id => selected.has(id));

        let checkbox;
        if (allSelected) {
          checkbox = "{green-fg}[✓]{/green-fg}";
        } else if (someSelected) {
          checkbox = "{yellow-fg}[▣]{/yellow-fg}";
        } else {
          checkbox = "[ ]";
        }

        const expandIcon = isCollapsed ? "▶" : "▼";

        items.push({
          type: "section",
          plugin: plugin.name,
          section: "agents",
          label: `  ${checkbox} {bold}${expandIcon} AGENTS (${plugin.agents.length}){/bold}`,
          id: sectionId,
          children: allCategoryItems,
        });

        if (!isCollapsed) {
          for (const agent of plugin.agents) {
            const fullId = `${plugin.name}:agent:${agent}`;
            const name = agent.split("/").pop()?.replace(".md", "") || agent;
            const itemCheckbox = selected.has(fullId) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
            items.push({
              type: "item",
              plugin: plugin.name,
              section: "agents",
              label: `      ${itemCheckbox} ${name}`,
              id: fullId,
            });
          }
        }
      }

      if (plugin.skills?.length) {
        const sectionId = `${plugin.name}:section:skills`;
        const isCollapsed = collapsed.has(sectionId);
        const allCategoryItems = plugin.skills.map(skill => `${plugin.name}:skill:${skill}`);
        const allSelected = allCategoryItems.every(id => selected.has(id));
        const someSelected = allCategoryItems.some(id => selected.has(id));

        let checkbox;
        if (allSelected) {
          checkbox = "{green-fg}[✓]{/green-fg}";
        } else if (someSelected) {
          checkbox = "{yellow-fg}[▣]{/yellow-fg}";
        } else {
          checkbox = "[ ]";
        }

        const expandIcon = isCollapsed ? "▶" : "▼";

        items.push({
          type: "section",
          plugin: plugin.name,
          section: "skills",
          label: `  ${checkbox} {bold}${expandIcon} SKILLS (${plugin.skills.length}){/bold}`,
          id: sectionId,
          children: allCategoryItems,
        });

        if (!isCollapsed) {
          for (const skill of plugin.skills) {
            const fullId = `${plugin.name}:skill:${skill}`;
            const name = skill.split("/").pop() || skill;
            const itemCheckbox = selected.has(fullId) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
            items.push({
              type: "item",
              plugin: plugin.name,
              section: "skills",
              label: `      ${itemCheckbox} ${name}`,
              id: fullId,
            });
          }
        }
      }

      if (plugin.hooks?.length) {
        const sectionId = `${plugin.name}:section:hooks`;
        const isCollapsed = collapsed.has(sectionId);
        const allCategoryItems = plugin.hooks.map((_, idx) => `${plugin.name}:hook:${plugin.hooks![idx].event}:${idx}`);
        const allSelected = allCategoryItems.every(id => selected.has(id));
        const someSelected = allCategoryItems.some(id => selected.has(id));

        let checkbox;
        if (allSelected) {
          checkbox = "{green-fg}[✓]{/green-fg}";
        } else if (someSelected) {
          checkbox = "{yellow-fg}[▣]{/yellow-fg}";
        } else {
          checkbox = "[ ]";
        }

        const expandIcon = isCollapsed ? "▶" : "▼";

        items.push({
          type: "section",
          plugin: plugin.name,
          section: "hooks",
          label: `  ${checkbox} {bold}${expandIcon} HOOKS (${plugin.hooks.length}){/bold}`,
          id: sectionId,
          children: allCategoryItems,
        });

        if (!isCollapsed) {
          for (let idx = 0; idx < plugin.hooks.length; idx++) {
            const hook = plugin.hooks[idx];
            const fullId = `${plugin.name}:hook:${hook.event}:${idx}`;
            const hookLabel = hook.command ? `${hook.event}:${hook.command}` : hook.event;
            const itemCheckbox = selected.has(fullId) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
            items.push({
              type: "item",
              plugin: plugin.name,
              section: "hooks",
              label: `      ${itemCheckbox} ${hookLabel}`,
              id: fullId,
            });
          }
        }
      }

      if (plugin.mcps?.length) {
        const sectionId = `${plugin.name}:section:mcps`;
        const isCollapsed = collapsed.has(sectionId);
        const allCategoryItems = plugin.mcps.map(mcp => `${plugin.name}:mcp:${mcp}`);
        const allSelected = allCategoryItems.every(id => selected.has(id));
        const someSelected = allCategoryItems.some(id => selected.has(id));

        let checkbox;
        if (allSelected) {
          checkbox = "{green-fg}[✓]{/green-fg}";
        } else if (someSelected) {
          checkbox = "{yellow-fg}[▣]{/yellow-fg}";
        } else {
          checkbox = "[ ]";
        }

        const expandIcon = isCollapsed ? "▶" : "▼";

        items.push({
          type: "section",
          plugin: plugin.name,
          section: "mcps",
          label: `  ${checkbox} {bold}${expandIcon} MCPs (${plugin.mcps.length}){/bold}`,
          id: sectionId,
          children: allCategoryItems,
        });

        if (!isCollapsed) {
          for (const mcp of plugin.mcps) {
            const fullId = `${plugin.name}:mcp:${mcp}`;
            const itemCheckbox = selected.has(fullId) ? "{green-fg}[✓]{/green-fg}" : "[ ]";
            items.push({
              type: "item",
              plugin: plugin.name,
              section: "mcps",
              label: `      ${itemCheckbox} ${mcp}`,
              id: fullId,
            });
          }
        }
      }

      items.push({
        type: "spacer",
        label: "",
        id: `${plugin.name}:spacer`,
      });
    }

    return items;
  }

  function render() {
    allItems = buildItems();
    container.children.forEach((child: any) => child.detach());

    const list = blessed.list({
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      items: allItems.map(item => item.label),
      keys: true,
      vi: true,
      mouse: true,
      tags: true,
      style: {
        selected: {
          bg: "blue",
          fg: "white",
          bold: true,
        },
      },
    });

    list.select(currentSelectedIndex);

    list.on("select", (item: any, index: number) => {
      const selectedItem = allItems[index];
      if (!selectedItem) return;

      if (selectedItem.type === "section") {
        if (collapsed.has(selectedItem.id)) {
          collapsed.delete(selectedItem.id);
        } else {
          collapsed.add(selectedItem.id);
        }
        currentSelectedIndex = index;
        render();
      } else if (selectedItem.type === "item") {
        if (selected.has(selectedItem.id)) {
          selected.delete(selectedItem.id);
        } else {
          selected.add(selectedItem.id);
        }
        currentSelectedIndex = index;
        render();
      }
    });

    container.append(list);
    list.focus();
    screen.render();
  }

  render();

  screen.key(["enter"], () => {
    const selectedItems = Array.from(selected);
    screen.destroy();
    cleanup();
    selectedItems.forEach((id) => console.log(id));
    process.exit(0);
  });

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
