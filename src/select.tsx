#!/usr/bin/env node
import React, { useState } from "react";
import { render, Box, Text, useInput, useApp } from "ink";
import { readFileSync } from "fs";
import { resolve } from "path";

type TreeNode = {
  id: string;
  label: string;
  children?: TreeNode[];
};

type NodeState = {
  checked: boolean;
  indeterminate: boolean;
};

type StateMap = Record<string, NodeState>;

// Load registry and build tree
function loadPluginTree(): TreeNode[] {
  const registryPath = resolve(process.cwd(), "registry.json");
  const registry = JSON.parse(readFileSync(registryPath, "utf-8"));

  const tree: TreeNode[] = [];

  for (const plugin of registry.plugins) {
    const pluginNode: TreeNode = {
      id: `plugin:${plugin.name}`,
      label: `━━━ ${plugin.name.toUpperCase()} ━━━`,
      children: [],
    };

    // Commands
    if (plugin.commands?.length > 0) {
      const commandsNode: TreeNode = {
        id: `${plugin.name}:commands`,
        label: `COMMANDS (${plugin.commands.length})`,
        children: plugin.commands.map((cmd: string) => ({
          id: `${plugin.name}:command:${cmd}`,
          label: cmd.split("/").pop()?.replace(".md", "") || cmd,
        })),
      };
      pluginNode.children!.push(commandsNode);
    }

    // Agents
    if (plugin.agents?.length > 0) {
      const agentsNode: TreeNode = {
        id: `${plugin.name}:agents`,
        label: `AGENTS (${plugin.agents.length})`,
        children: plugin.agents.map((agent: string) => ({
          id: `${plugin.name}:agent:${agent}`,
          label: agent.split("/").pop()?.replace(".md", "") || agent,
        })),
      };
      pluginNode.children!.push(agentsNode);
    }

    // Skills
    if (plugin.skills?.length > 0) {
      const skillsNode: TreeNode = {
        id: `${plugin.name}:skills`,
        label: `SKILLS (${plugin.skills.length})`,
        children: plugin.skills.map((skill: string) => ({
          id: `${plugin.name}:skill:${skill}`,
          label: skill.split("/").pop() || skill,
        })),
      };
      pluginNode.children!.push(skillsNode);
    }

    // Hooks
    if (plugin.hooks?.length > 0) {
      const hooksNode: TreeNode = {
        id: `${plugin.name}:hooks`,
        label: `HOOKS (${plugin.hooks.length})`,
        children: plugin.hooks.map((hook: any, idx: number) => ({
          id: `${plugin.name}:hook:${hook.event}:${idx}`,
          label: hook.event,
        })),
      };
      pluginNode.children!.push(hooksNode);
    }

    // MCPs
    if (plugin.mcps?.length > 0) {
      const mcpsNode: TreeNode = {
        id: `${plugin.name}:mcps`,
        label: `MCPs (${plugin.mcps.length})`,
        children: plugin.mcps.map((mcp: string) => ({
          id: `${plugin.name}:mcp:${mcp}`,
          label: mcp,
        })),
      };
      pluginNode.children!.push(mcpsNode);
    }

    tree.push(pluginNode);
  }

  return tree;
}

function getInitialState(tree: TreeNode[]): StateMap {
  const state: StateMap = {};
  function traverse(node: TreeNode) {
    state[node.id] = { checked: false, indeterminate: false };
    node.children?.forEach(traverse);
  }
  tree.forEach(traverse);
  return state;
}

function getVisibleNodes(
  tree: TreeNode[]
): { node: TreeNode; depth: number }[] {
  const acc: { node: TreeNode; depth: number }[] = [];
  function traverse(node: TreeNode, depth: number) {
    acc.push({ node, depth });
    node.children?.forEach((child) => traverse(child, depth + 1));
  }
  tree.forEach((node) => traverse(node, 0));
  return acc;
}

function getDescendantIds(node: TreeNode): string[] {
  if (!node.children) return [];
  return node.children.flatMap((child) => [
    child.id,
    ...getDescendantIds(child),
  ]);
}

function getAncestorIds(nodeId: string, tree: TreeNode[]): string[] {
  const path: string[] = [];
  function find(current: TreeNode, ancestors: string[]): boolean {
    if (current.id === nodeId) {
      path.push(...ancestors);
      return true;
    }
    return (
      current.children?.some((child) => find(child, [...ancestors, current.id])) ?? false
    );
  }
  tree.forEach((node) => find(node, []));
  return path.reverse();
}

function updateNodeStates(
  nodeId: string,
  tree: TreeNode[],
  prev: StateMap,
  newState: boolean
): StateMap {
  const next = { ...prev };

  function findNode(nodes: TreeNode[]): TreeNode | null {
    for (const node of nodes) {
      if (node.id === nodeId) return node;
      if (node.children) {
        const found = findNode(node.children);
        if (found) return found;
      }
    }
    return null;
  }

  const node = findNode(tree);
  if (!node) return prev;

  // Update node and all descendants
  const descendants = getDescendantIds(node);
  next[nodeId] = { checked: newState, indeterminate: false };
  descendants.forEach((id) => {
    next[id] = { checked: newState, indeterminate: false };
  });

  // Update ancestors
  const ancestors = getAncestorIds(nodeId, tree);
  for (const ancestorId of ancestors) {
    const ancestorNode = findNode(tree);
    if (!ancestorNode) continue;

    function findIn(node: TreeNode, id: string): TreeNode | null {
      if (node.id === id) return node;
      if (!node.children) return null;
      for (const child of node.children) {
        const found = findIn(child, id);
        if (found) return found;
      }
      return null;
    }

    const parentNode = findIn({ id: "root", label: "_root", children: tree }, ancestorId);
    if (!parentNode || !parentNode.children) continue;

    const childStates = parentNode.children.map((child) => next[child.id]);
    const allChecked = childStates.every((st) => st.checked);
    const noneChecked = childStates.every(
      (st) => !st.checked && !st.indeterminate
    );
    next[ancestorId] = {
      checked: allChecked,
      indeterminate: !allChecked && !noneChecked,
    };
  }

  return next;
}

const Checkbox: React.FC<{
  checked: boolean;
  indeterminate?: boolean;
  label: string;
  focused?: boolean;
  indent?: number;
}> = ({ checked, indeterminate, label, focused, indent = 0 }) => (
  <Box>
    <Text color={focused ? "cyan" : undefined} bold={focused}>
      {" ".repeat(indent * 2)}
      {focused ? "→ " : "  "}
      [{indeterminate ? "■" : checked ? "x" : " "}] {label}
    </Text>
  </Box>
);

const CheckboxTree: React.FC<{ treeData: TreeNode[] }> = ({ treeData }) => {
  const [state, setState] = useState(() => getInitialState(treeData));
  const visible = getVisibleNodes(treeData);
  const [selected, setSelected] = useState(0);
  const { exit } = useApp();
  const [confirmed, setConfirmed] = useState(false);

  useInput((input, key) => {
    if (confirmed) return;

    if (key.downArrow || input === "j") {
      setSelected((i) => Math.min(visible.length - 1, i + 1));
    } else if (key.upArrow || input === "k") {
      setSelected((i) => Math.max(0, i - 1));
    } else if (input === " ") {
      const { node } = visible[selected];
      const checked = state[node.id].checked;
      setState((prev) => updateNodeStates(node.id, treeData, prev, !checked));
    } else if (key.return) {
      setConfirmed(true);
      // Print selected IDs to stdout
      const checkedLeafNodes = Object.entries(state)
        .filter(([id, v]) => v.checked && !id.includes(":commands") && !id.includes(":agents") && !id.includes(":skills") && !id.includes(":hooks") && !id.includes(":mcps") && !id.startsWith("plugin:"))
        .map(([id]) => id);

      checkedLeafNodes.forEach(id => console.log(id));
      setTimeout(() => exit(), 100);
    } else if (input === "q" || key.escape) {
      exit();
    }
  });

  const renderTree = () => (
    <Box flexDirection="column">
      {visible.map(({ node, depth }, idx) => (
        <Checkbox
          key={node.id}
          checked={state[node.id].checked}
          indeterminate={state[node.id].indeterminate}
          label={node.label}
          focused={selected === idx && !confirmed}
          indent={depth}
        />
      ))}
    </Box>
  );

  if (confirmed) {
    return <Text color="green">✓ Selection confirmed</Text>;
  }

  return (
    <Box flexDirection="column">
      <Text bold color="yellow">
        Plugin Component Selector
      </Text>
      <Text dimColor>
        ↑/↓ or j/k: navigate | SPACE: select | ENTER: confirm | q/ESC: cancel
      </Text>
      <Text> </Text>
      {renderTree()}
    </Box>
  );
};

try {
  const treeData = loadPluginTree();
  render(<CheckboxTree treeData={treeData} />);
} catch (error) {
  console.error("Error loading registry.json:", error);
  process.exit(1);
}
