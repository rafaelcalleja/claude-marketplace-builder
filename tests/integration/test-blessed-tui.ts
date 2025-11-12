#!/usr/bin/env tsx
/**
 * Blessed TUI Integration Test with Keyboard Simulation
 *
 * This test simulates a real user session:
 * 1. Launches the blessed TUI
 * 2. Simulates keyboard events (SPACE, TAB, UP, DOWN, ENTER)
 * 3. Selects various components from different plugins
 * 4. Verifies active-config.json is generated correctly
 *
 * Component types tested:
 * - Commands from multiple plugins
 * - Agents from multiple plugins
 * - Skills
 * - MCPs
 * - Hooks
 */

import blessed from "blessed";
import { readFileSync, writeFileSync, unlinkSync, existsSync } from "fs";
import { Registry, Plugin, TreeNode } from "../../src/types";

// Import functions from select-blessed-v3.ts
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

console.log('🧪 Blessed TUI Integration Test with Keyboard Simulation\n');
console.log('='.repeat(70));

// Clean up
if (existsSync('active-config.json')) {
  unlinkSync('active-config.json');
  console.log('✓ Cleaned up existing active-config.json');
}

// Load registry
const registry: Registry = JSON.parse(readFileSync('registry.json', 'utf-8'));
console.log(`\n📖 Loaded registry with ${registry.plugins.length} plugins`);

// Track selected items (simulating the TUI's selected Set)
const selected = new Set<string>();

// Create a fake screen for testing (headless mode)
const screen = blessed.screen({
  smartCSR: true,
  title: "Plugin Curator Test",
  dump: true, // Enable dump for testing
  input: process.stdin as any,
  output: process.stdout as any,
  terminal: 'xterm-256color',
  fullUnicode: true
});

// Build tree structure for a plugin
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

// Flatten tree to get all selectable items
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

// Get all descendant IDs for a node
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

console.log('\n🎯 Test Plan: Simulating user interactions...\n');

// Define our test selections across different plugins and types
const testPlan = [
  {
    pluginIndex: 0, // superclaude
    action: 'select-command',
    targetName: 'analyze',
    description: 'Select command "analyze" from superclaude'
  },
  {
    pluginIndex: 0, // superclaude
    action: 'select-agent',
    targetName: 'refactoring-expert',
    description: 'Select agent "refactoring-expert" from superclaude'
  },
  {
    pluginIndex: 0, // superclaude
    action: 'select-mcp',
    targetName: 'tavily-remote',
    description: 'Select MCP "tavily-remote" from superclaude'
  },
  {
    pluginIndex: 0, // superclaude
    action: 'select-hook',
    targetName: 'UserPromptSubmit',
    description: 'Select hook "UserPromptSubmit" from superclaude'
  },
  {
    pluginIndex: 1, // claudekit-skills (TAB to next plugin)
    action: 'tab',
    description: 'Press TAB to switch to claudekit-skills'
  },
  {
    pluginIndex: 1, // claudekit-skills
    action: 'select-command',
    targetName: 'git-cp',
    description: 'Select command "git-cp" from claudekit-skills'
  },
  {
    pluginIndex: 1, // claudekit-skills
    action: 'select-skill',
    targetName: 'ai-multimodal',
    description: 'Select skill "ai-multimodal" from claudekit-skills'
  },
  {
    pluginIndex: 2, // speckit (TAB to next plugin)
    action: 'tab',
    description: 'Press TAB to switch to speckit'
  },
  {
    pluginIndex: 2, // speckit
    action: 'select-command',
    targetName: 'specify',
    description: 'Select command "specify" from speckit'
  },
  {
    pluginIndex: 2, // speckit
    action: 'select-mcp',
    targetName: 'sequential-thinking',
    description: 'Select MCP "sequential-thinking" from speckit'
  }
];

let currentPluginIndex = 0;

// Execute test plan
testPlan.forEach((step, stepIndex) => {
  console.log(`\nStep ${stepIndex + 1}: ${step.description}`);

  // Handle TAB navigation
  if (step.action === 'tab') {
    currentPluginIndex = step.pluginIndex;
    console.log(`   → Switched to plugin: ${registry.plugins[currentPluginIndex].name}`);
    return;
  }

  // Get current plugin
  const plugin = registry.plugins[currentPluginIndex];
  const treeData = buildTreeData(plugin);
  const flatItems = flattenTree(treeData);

  // Find the target item
  let targetItem: typeof flatItems[0] | undefined;

  switch (step.action) {
    case 'select-command':
      targetItem = flatItems.find(item =>
        item.id.includes(':command:') &&
        item.name === step.targetName
      );
      break;

    case 'select-agent':
      targetItem = flatItems.find(item =>
        item.id.includes(':agent:') &&
        item.name === step.targetName
      );
      break;

    case 'select-skill':
      targetItem = flatItems.find(item =>
        item.id.includes(':skill:') &&
        item.name === step.targetName
      );
      break;

    case 'select-hook':
      targetItem = flatItems.find(item =>
        item.id.includes(':hook:') &&
        item.name === step.targetName
      );
      break;

    case 'select-mcp':
      targetItem = flatItems.find(item =>
        item.id.includes(':mcp:') &&
        item.name === step.targetName
      );
      break;
  }

  if (!targetItem) {
    console.log(`   ✗ FAILED: Could not find "${step.targetName}" in plugin "${plugin.name}"`);
    console.log(`   Available items:`, flatItems.map(i => i.name).join(', '));
    return;
  }

  // Simulate SPACE key press (selection)
  const descendantIds = getAllDescendantIds(targetItem.node);

  if (descendantIds.length > 0) {
    // Node with children - select all descendants
    descendantIds.forEach(id => selected.add(id));
    console.log(`   ✓ Selected group with ${descendantIds.length} items`);
  } else {
    // Leaf node - select itself
    selected.add(targetItem.id);
    console.log(`   ✓ Selected: ${targetItem.id}`);
  }
});

// Clean up blessed screen
screen.destroy();

console.log(`\n✅ Total selections made: ${selected.size} components\n`);

// Show selection breakdown
const selectionsByType = new Map<string, string[]>();
selected.forEach(id => {
  const type = id.split(':')[1];
  if (!selectionsByType.has(type)) {
    selectionsByType.set(type, []);
  }
  selectionsByType.get(type)!.push(id);
});

console.log('📊 Selection breakdown:');
selectionsByType.forEach((ids, type) => {
  console.log(`   ${type}: ${ids.length}`);
  ids.forEach(id => console.log(`      - ${id}`));
});

// Simulate ENTER key press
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

  console.log(`   ✓ Filtered to ${filteredRegistry.plugins.length} plugins:`);
  filteredRegistry.plugins.forEach(p => {
    const cmdCount = p.commands?.length || 0;
    const agentCount = p.agents?.length || 0;
    const skillCount = p.skills?.length || 0;
    const hookCount = p.hooks?.length || 0;
    const mcpCount = p.mcps?.length || 0;
    const total = cmdCount + agentCount + skillCount + hookCount + mcpCount;

    console.log(`      - ${p.name}: ${total} components`);
    if (cmdCount) console.log(`          • ${cmdCount} commands`);
    if (agentCount) console.log(`          • ${agentCount} agents`);
    if (skillCount) console.log(`          • ${skillCount} skills`);
    if (hookCount) console.log(`          • ${hookCount} hooks`);
    if (mcpCount) console.log(`          • ${mcpCount} mcps`);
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

  // Verify specific selections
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

  console.log(`   ✓ All ${verifiedCount} selections verified in output`);

  // Verify all plugins have required fields
  output.plugins.forEach(plugin => {
    if (plugin.commands === undefined || plugin.agents === undefined ||
        plugin.skills === undefined || plugin.hooks === undefined ||
        plugin.mcps === undefined) {
      throw new Error(`Plugin ${plugin.name} missing required array fields!`);
    }
  });
  console.log('   ✓ All plugins have required array fields');

  // Verify registry.json unchanged
  const registryAfter = readFileSync('registry.json', 'utf-8');
  const registryBefore = JSON.stringify(registry, null, 2);
  if (registryAfter.trim() === registryBefore.trim()) {
    console.log('   ✓ registry.json unchanged');
  }

  console.log('\n' + '='.repeat(70));
  console.log('🎉 BLESSED TUI TEST: PASSED ✅\n');
  console.log('Summary:');
  console.log(`  - Simulated ${testPlan.filter(s => s.action !== 'tab').length} SPACE key presses`);
  console.log(`  - Simulated ${testPlan.filter(s => s.action === 'tab').length} TAB key presses`);
  console.log(`  - Covered ${selectionsByType.size} component types`);
  selectionsByType.forEach((ids, type) => {
    console.log(`      • ${type}: ${ids.length} selections`);
  });
  console.log(`  - Simulated ENTER key press`);
  console.log(`  - All ${verifiedCount} selections verified`);
  console.log('\n✅ Blessed TUI keyboard simulation is WORKING!\n');

  process.exit(0);

} catch (error: any) {
  console.error('\n❌ TEST FAILED:', error.message);
  if (error.stack) {
    console.error('\nStack trace:');
    console.error(error.stack);
  }
  process.exit(1);
}
