/**
 * Tree utilities for hierarchical plugin component navigation
 * Extracted from select-blessed-v3.ts for Ink migration
 */

import { Plugin, TreeNode } from './types';

/**
 * Flattened tree item for rendering with depth information
 */
export interface FlatTreeItem {
  id: string;
  name: string;
  node: TreeNode;
  depth: number;
  isSelectable: boolean;
}

/**
 * Build hierarchical tree structure from plugin data
 * Maps plugin components to TreeNode hierarchy with sections
 *
 * @param plugin - Plugin object from registry
 * @returns Root TreeNode with all component sections as children
 */
export function buildTreeData(plugin: Plugin): TreeNode {
  const children: TreeNode[] = [];

  // Commands section
  if (plugin.commands?.length) {
    const commandChildren: TreeNode[] = plugin.commands.map((cmd) => {
      const name = cmd.split('/').pop()?.replace('.md', '') || cmd;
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
    const agentChildren: TreeNode[] = plugin.agents.map((agent) => {
      const name = agent.split('/').pop()?.replace('.md', '') || agent;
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
    const skillChildren: TreeNode[] = plugin.skills.map((skill) => {
      const name = skill.split('/').pop() || skill;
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
      const matcherLabel = hook.config.matcher || 'always';
      const commandSnippet = hook.config.command.substring(0, 40);
      const label = `${hook.event}: ${matcherLabel} (${commandSnippet}...)`;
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
    const mcpChildren: TreeNode[] = plugin.mcps.map((mcp) => {
      // Display MCP name and command (similar to blessed)
      return {
        name: mcp.name,
        id: `${plugin.name}:mcp:${mcp.name}`,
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

/**
 * Flatten tree structure into linear array for rendering
 * Each item includes depth for indentation
 *
 * @param node - Root TreeNode to flatten
 * @param depth - Current depth level (default 0)
 * @returns Array of FlatTreeItem with depth and selectability info
 */
export function flattenTree(
  node: TreeNode,
  depth: number = 0
): FlatTreeItem[] {
  const items: FlatTreeItem[] = [];

  // Section and root nodes are not selectable
  const isSelectable =
    !node.id.includes(':section:') && !node.id.endsWith(':root');

  items.push({
    id: node.id,
    name: node.name,
    node: node,
    depth: depth,
    isSelectable: isSelectable,
  });

  // Recursively add children if expanded
  if (node.children && node.extended) {
    for (const child of node.children) {
      items.push(...flattenTree(child, depth + 1));
    }
  }

  return items;
}
