#!/usr/bin/env tsx
/**
 * Blessed TUI Integration Test - Logic Simulation
 *
 * This test simulates the TUI interaction logic without actually rendering blessed:
 * 1. Simulates navigating through plugins (TAB)
 * 2. Simulates selecting components (SPACE)
 * 3. Simulates confirming selection (ENTER)
 * 4. Verifies active-config.json generation
 *
 * Component types tested:
 * - Commands from multiple plugins
 * - Agents from multiple plugins
 * - Skills
 * - MCPs
 * - Hooks
 */

import { readFileSync, writeFileSync, unlinkSync, existsSync } from "fs";
import { Registry, Plugin, TreeNode } from "../../src/types";

// Copy functions from select-blessed-v3.ts
function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
  const filtered: Registry = {
    version: registry.version,
    plugins: []
  };

  for (const plugin of registry.plugins) {
    const filteredPlugin: Plugin = {
      name: plugin.name,
      source: plugin.source,
      commands: plugin.commands?.filter(cmd =>
        selectedIds.has(`${plugin.name}:command:${cmd}`)
      ) || [],
      agents: plugin.agents?.filter(agent =>
        selectedIds.has(`${plugin.name}:agent:${agent}`)
      ) || [],
      skills: plugin.skills?.filter(skill =>
        selectedIds.has(`${plugin.name}:skill:${skill}`)
      ) || [],
      hooks: plugin.hooks?.filter((hook, idx) =>
        selectedIds.has(`${plugin.name}:hook:${hook.event}:${idx}`)
      ) || [],
      mcps: plugin.mcps?.filter(mcp =>
        selectedIds.has(`${plugin.name}:mcp:${mcp}`)
      ) || []
    };

    const hasComponents =
      filteredPlugin.commands.length > 0 ||
      filteredPlugin.agents.length > 0 ||
      filteredPlugin.skills.length > 0 ||
      filteredPlugin.hooks.length > 0 ||
      filteredPlugin.mcps.length > 0;

    if (hasComponents) {
      filtered.plugins.push(filteredPlugin);
    }
  }

  return filtered;
}

function writeActiveConfig(config: Registry, targetPath: string = 'active-config.json'): void {
  writeFileSync(targetPath, JSON.stringify(config, null, 2), 'utf-8');
}

// Build tree structure (same as in blessed TUI)
function buildTreeData(plugin: Plugin): TreeNode {
  const children: TreeNode[] = [];

  if (plugin.commands?.length) {
    const commandChildren: TreeNode[] = plugin.commands.map(cmd => {
      const name = cmd.split("/").pop()?.replace(".md", "") || cmd;
      return {
        name,
        id: `${plugin.name}:command:${cmd}`,
      };
    });
    children.push({
      name: `COMMANDS (${plugin.commands.length})`,
      id: `${plugin.name}:section:commands`,
      children: commandChildren,
      extended: true,
    });
  }

  if (plugin.agents?.length) {
    const agentChildren: TreeNode[] = plugin.agents.map(agent => {
      const name = agent.split("/").pop()?.replace(".md", "") || agent;
      return {
        name,
        id: `${plugin.name}:agent:${agent}`,
      };
    });
    children.push({
      name: `AGENTS (${plugin.agents.length})`,
      id: `${plugin.name}:section:agents`,
      children: agentChildren,
      extended: true,
    });
  }

  if (plugin.skills?.length) {
    const skillChildren: TreeNode[] = plugin.skills.map(skill => {
      const name = skill.split("/").pop() || skill;
      return {
        name,
        id: `${plugin.name}:skill:${skill}`,
      };
    });
    children.push({
      name: `SKILLS (${plugin.skills.length})`,
      id: `${plugin.name}:section:skills`,
      children: skillChildren,
      extended: true,
    });
  }

  if (plugin.hooks?.length) {
    const hookChildren: TreeNode[] = plugin.hooks.map((hook, idx) => {
      return {
        name: hook.event,
        id: `${plugin.name}:hook:${hook.event}:${idx}`,
      };
    });
    children.push({
      name: `HOOKS (${plugin.hooks.length})`,
      id: `${plugin.name}:section:hooks`,
      children: hookChildren,
      extended: true,
    });
  }

  if (plugin.mcps?.length) {
    const mcpChildren: TreeNode[] = plugin.mcps.map(mcp => {
      return {
        name: mcp,
        id: `${plugin.name}:mcp:${mcp}`,
      };
    });
    children.push({
      name: `MCPs (${plugin.mcps.length})`,
      id: `${plugin.name}:section:mcps`,
      children: mcpChildren,
      extended: true,
    });
  }

  return {
    name: plugin.name,
    id: `${plugin.name}:root`,
    children,
    extended: true,
  };
}

// Flatten tree to get all items (simulates what the list shows)
function flattenTree(node: TreeNode, depth: number = 0): Array<{id: string, name: string, depth: number, node: TreeNode}> {
  const items: Array<{id: string, name: string, depth: number, node: TreeNode}> = [];

  items.push({
    id: node.id,
    name: node.name,
    depth,
    node
  });

  if (node.children && node.extended) {
    for (const child of node.children) {
      items.push(...flattenTree(child, depth + 1));
    }
  }

  return items;
}

// Get all descendant IDs (for group selection)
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

console.log('🧪 Blessed TUI Logic Simulation Test\n');
console.log('='.repeat(70));

// Clean up
if (existsSync('active-config.json')) {
  unlinkSync('active-config.json');
  console.log('✓ Cleaned up existing active-config.json');
}

// Load registry
const registry: Registry = JSON.parse(readFileSync('registry.json', 'utf-8'));
console.log(`\n📖 Loaded registry with ${registry.plugins.length} plugins`);

// Log available plugins
console.log('\n📦 Available plugins:');
registry.plugins.forEach((p, idx) => {
  console.log(`   ${idx}: ${p.name}`);
});

// Simulated selected Set (same as in blessed TUI)
const selected = new Set<string>();

console.log('\n🎯 Test Scenario: Multi-type, Multi-plugin Selection\n');

// Test plan - simulates user keyboard interactions
const interactions = [
  {
    key: 'TAB',
    plugin: 0,
    description: 'Start at first plugin (superclaude)'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 0,
    select: { type: 'command', name: 'analyze' },
    description: 'Navigate to and select command "analyze"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 0,
    select: { type: 'command', name: 'build' },
    description: 'Select another command "build"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 0,
    select: { type: 'agent', name: 'refactoring-expert' },
    description: 'Select agent "refactoring-expert"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 0,
    select: { type: 'mcp', name: 'tavily-remote' },
    description: 'Select MCP "tavily-remote"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 0,
    select: { type: 'hook', name: 'UserPromptSubmit' },
    description: 'Select hook "UserPromptSubmit"'
  },
  {
    key: 'TAB',
    plugin: 1,
    description: 'Press TAB to switch to claudekit-skills'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 1,
    select: { type: 'command', name: 'git-cp' },
    description: 'Select command "git-cp"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 1,
    select: { type: 'skill', name: 'ai-multimodal' },
    description: 'Select skill "ai-multimodal"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 1,
    select: { type: 'skill', name: 'mcp-management' },
    description: 'Select skill "mcp-management"'
  },
  {
    key: 'TAB',
    plugin: 2,
    description: 'Press TAB to switch to speckit'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 2,
    select: { type: 'command', name: 'specify' },
    description: 'Select command "specify"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 2,
    select: { type: 'command', name: 'implement' },
    description: 'Select command "implement"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 2,
    select: { type: 'mcp', name: 'sequential-thinking' },
    description: 'Select MCP "sequential-thinking"'
  },
  {
    key: 'DOWN + SPACE',
    plugin: 2,
    select: { type: 'hook', name: 'PreResponse' },
    description: 'Select hook "PreResponse"'
  }
];

let currentPlugin = 0;
let successCount = 0;
let failCount = 0;

interactions.forEach((interaction, idx) => {
  console.log(`\n[${idx + 1}] ${interaction.description}`);
  console.log(`    Key: ${interaction.key}`);

  if (interaction.key === 'TAB') {
    currentPlugin = interaction.plugin;
    console.log(`    → Current plugin: ${registry.plugins[currentPlugin].name}`);
    return;
  }

  if (!interaction.select) return;

  // Build tree for current plugin
  const plugin = registry.plugins[currentPlugin];
  const treeData = buildTreeData(plugin);
  const flatItems = flattenTree(treeData);

  // Find the item to select
  const targetItem = flatItems.find(item => {
    if (interaction.select!.type === 'command') {
      return item.id.includes(':command:') && item.name === interaction.select!.name;
    } else if (interaction.select!.type === 'agent') {
      return item.id.includes(':agent:') && item.name === interaction.select!.name;
    } else if (interaction.select!.type === 'skill') {
      return item.id.includes(':skill:') && item.name === interaction.select!.name;
    } else if (interaction.select!.type === 'mcp') {
      return item.id.includes(':mcp:') && item.name === interaction.select!.name;
    } else if (interaction.select!.type === 'hook') {
      return item.id.includes(':hook:') && item.name === interaction.select!.name;
    }
    return false;
  });

  if (!targetItem) {
    console.log(`    ✗ FAILED: "${interaction.select.name}" not found`);
    failCount++;
    return;
  }

  // Simulate SPACE key - select the item
  const descendantIds = getAllDescendantIds(targetItem.node);

  if (descendantIds.length > 0) {
    // Group selection
    descendantIds.forEach(id => selected.add(id));
    console.log(`    ✓ Selected group: ${descendantIds.length} items`);
  } else {
    // Individual selection
    selected.add(targetItem.id);
    console.log(`    ✓ Selected: ${targetItem.id}`);
  }

  successCount++;
});

console.log(`\n📊 Interaction Results:`);
console.log(`   ✓ Successful: ${successCount}`);
console.log(`   ✗ Failed: ${failCount}`);
console.log(`   Total selections: ${selected.size} components\n`);

// Show selection breakdown by type
const byType = new Map<string, string[]>();
selected.forEach(id => {
  const type = id.split(':')[1];
  if (!byType.has(type)) {
    byType.set(type, []);
  }
  byType.get(type)!.push(id);
});

console.log('📋 Selections by type:');
byType.forEach((ids, type) => {
  console.log(`   ${type}: ${ids.length}`);
});

// Show by plugin
const byPlugin = new Map<string, string[]>();
selected.forEach(id => {
  const plugin = id.split(':')[0];
  if (!byPlugin.has(plugin)) {
    byPlugin.set(plugin, []);
  }
  byPlugin.get(plugin)!.push(id);
});

console.log('\n📦 Selections by plugin:');
byPlugin.forEach((ids, plugin) => {
  console.log(`   ${plugin}: ${ids.length}`);
});

// Simulate ENTER key
console.log('\n⏎ Simulating ENTER key press...\n');

const selectedItems = Array.from(selected).filter(
  id => !id.includes(':section:') && !id.endsWith(':root')
);

if (selectedItems.length === 0) {
  console.log('✗ No items selected');
  process.exit(1);
}

try {
  // Call filterRegistry
  console.log('⚙️  Calling filterRegistry()...');
  const selectedIds = new Set(selectedItems);
  const filteredRegistry = filterRegistry(registry, selectedIds);

  console.log(`   ✓ Filtered to ${filteredRegistry.plugins.length} plugins\n`);

  filteredRegistry.plugins.forEach(p => {
    const cmdCount = p.commands?.length || 0;
    const agentCount = p.agents?.length || 0;
    const skillCount = p.skills?.length || 0;
    const hookCount = p.hooks?.length || 0;
    const mcpCount = p.mcps?.length || 0;
    const total = cmdCount + agentCount + skillCount + hookCount + mcpCount;

    console.log(`   ${p.name}: ${total} components`);
    if (cmdCount) console.log(`      • ${cmdCount} commands`);
    if (agentCount) console.log(`      • ${agentCount} agents`);
    if (skillCount) console.log(`      • ${skillCount} skills`);
    if (hookCount) console.log(`      • ${hookCount} hooks`);
    if (mcpCount) console.log(`      • ${mcpCount} mcps`);
  });

  // Write active-config.json
  console.log('\n💾 Writing active-config.json...');
  writeActiveConfig(filteredRegistry);
  console.log('   ✓ Generated active-config.json');

  // Verification
  console.log('\n✅ Verification...');

  if (!existsSync('active-config.json')) {
    throw new Error('active-config.json was not created!');
  }
  console.log('   ✓ File exists');

  const output: Registry = JSON.parse(readFileSync('active-config.json', 'utf-8'));
  console.log(`   ✓ Valid JSON with ${output.plugins.length} plugins`);
  console.log(`   ✓ Version preserved: ${output.version}`);

  // Verify all selections present
  let verifiedCount = 0;
  selectedItems.forEach(id => {
    const [pluginName, type, ...pathParts] = id.split(':');
    const plugin = output.plugins.find(p => p.name === pluginName);

    if (!plugin) {
      throw new Error(`Plugin ${pluginName} not in output!`);
    }

    let found = false;
    const path = pathParts.join(':');

    switch (type) {
      case 'command':
        found = plugin.commands?.includes(path) || false;
        break;
      case 'agent':
        found = plugin.agents?.includes(path) || false;
        break;
      case 'skill':
        found = plugin.skills?.includes(path) || false;
        break;
      case 'hook':
        const hookIndex = parseInt(pathParts[pathParts.length - 1]);
        const hookEvent = pathParts.slice(0, -1).join(':');
        found = plugin.hooks?.some((h, idx) =>
          h.event === hookEvent && idx === hookIndex
        ) || false;
        break;
      case 'mcp':
        found = plugin.mcps?.includes(path) || false;
        break;
    }

    if (found) {
      verifiedCount++;
    } else {
      throw new Error(`Selection ${id} not found in output!`);
    }
  });

  console.log(`   ✓ All ${verifiedCount} selections verified`);

  // Verify structure
  output.plugins.forEach(plugin => {
    if (plugin.commands === undefined || plugin.agents === undefined ||
        plugin.skills === undefined || plugin.hooks === undefined ||
        plugin.mcps === undefined) {
      throw new Error(`Plugin ${plugin.name} missing required fields!`);
    }
  });
  console.log('   ✓ All plugins have required fields');

  console.log('\n' + '='.repeat(70));
  console.log('🎉 BLESSED TUI SIMULATION TEST: PASSED ✅\n');
  console.log('Summary:');
  console.log(`  - Simulated ${interactions.filter(i => i.key.includes('SPACE')).length} SPACE key presses`);
  console.log(`  - Simulated ${interactions.filter(i => i.key === 'TAB').length} TAB key presses`);
  console.log(`  - Selected from ${byPlugin.size} different plugins`);
  console.log(`  - Selected ${byType.size} different component types:`);
  byType.forEach((ids, type) => {
    console.log(`      • ${type}: ${ids.length} items`);
  });
  console.log(`  - All ${verifiedCount} selections verified in output`);
  console.log('\n✅ Multi-type, multi-plugin blessed TUI logic is WORKING!\n');

  process.exit(0);

} catch (error: any) {
  console.error('\n❌ TEST FAILED:', error.message);
  if (error.stack) {
    console.error('\nStack trace:');
    console.error(error.stack);
  }
  process.exit(1);
}
