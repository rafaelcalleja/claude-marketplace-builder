#!/usr/bin/env node
/**
 * Ink Version 1: Flat List with Sections
 * Simple, clean, fast navigation
 * Best for: Quick selection, keyboard-first users
 */

import React, { useState, useEffect } from 'react';
import { render, Box, Text, useInput, useApp } from 'ink';
import { readFile } from 'fs/promises';
import { join } from 'path';

// Types
interface Plugin {
  name: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: Array<{ id: string; event: string }>;
  mcps?: Array<{ id: string; name: string }>;
}

interface Registry {
  version: string;
  plugins: Plugin[];
}

interface FlatItem {
  id: string;
  type: 'plugin' | 'command' | 'agent' | 'skill' | 'hook' | 'mcp';
  pluginName: string;
  label: string;
  indent: number;
}

// Main Component
function PluginSelector() {
  const { exit } = useApp();
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [flatItems, setFlatItems] = useState<FlatItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchMode, setSearchMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Load registry
  useEffect(() => {
    loadRegistry();
  }, []);

  async function loadRegistry() {
    try {
      const content = await readFile(join(process.cwd(), 'registry.json'), 'utf-8');
      const data: Registry = JSON.parse(content);
      setRegistry(data);
      setFlatItems(flattenRegistry(data));
    } catch (error) {
      console.error('Failed to load registry:', error);
      exit();
    }
  }

  // Flatten registry into navigable list
  function flattenRegistry(reg: Registry): FlatItem[] {
    const items: FlatItem[] = [];

    for (const plugin of reg.plugins) {
      // Plugin header
      items.push({
        id: `plugin:${plugin.name}`,
        type: 'plugin',
        pluginName: plugin.name,
        label: plugin.name.toUpperCase(),
        indent: 0
      });

      // Commands
      if (plugin.commands?.length) {
        items.push({
          id: `section:${plugin.name}:commands`,
          type: 'command',
          pluginName: plugin.name,
          label: `⌘ COMMANDS (${plugin.commands.length})`,
          indent: 1
        });
        plugin.commands.forEach((cmd, i) => {
          items.push({
            id: `${plugin.name}:command:${i}`,
            type: 'command',
            pluginName: plugin.name,
            label: cmd.replace('commands/', '').replace('.md', ''),
            indent: 2
          });
        });
      }

      // Agents
      if (plugin.agents?.length) {
        items.push({
          id: `section:${plugin.name}:agents`,
          type: 'agent',
          pluginName: plugin.name,
          label: `🤖 AGENTS (${plugin.agents.length})`,
          indent: 1
        });
        plugin.agents.forEach((agent, i) => {
          items.push({
            id: `${plugin.name}:agent:${i}`,
            type: 'agent',
            pluginName: plugin.name,
            label: agent.replace('agents/', '').replace('.md', ''),
            indent: 2
          });
        });
      }

      // Skills
      if (plugin.skills?.length) {
        items.push({
          id: `section:${plugin.name}:skills`,
          type: 'skill',
          pluginName: plugin.name,
          label: `★ SKILLS (${plugin.skills.length})`,
          indent: 1
        });
        plugin.skills.forEach((skill, i) => {
          items.push({
            id: `${plugin.name}:skill:${i}`,
            type: 'skill',
            pluginName: plugin.name,
            label: skill.replace('skills/', ''),
            indent: 2
          });
        });
      }

      // Hooks
      if (plugin.hooks?.length) {
        items.push({
          id: `section:${plugin.name}:hooks`,
          type: 'hook',
          pluginName: plugin.name,
          label: `⚡ HOOKS (${plugin.hooks.length})`,
          indent: 1
        });
        plugin.hooks.forEach((hook) => {
          items.push({
            id: hook.id,
            type: 'hook',
            pluginName: plugin.name,
            label: hook.event,
            indent: 2
          });
        });
      }

      // MCPs
      if (plugin.mcps?.length) {
        items.push({
          id: `section:${plugin.name}:mcps`,
          type: 'mcp',
          pluginName: plugin.name,
          label: `⚙ MCPs (${plugin.mcps.length})`,
          indent: 1
        });
        plugin.mcps.forEach((mcp) => {
          items.push({
            id: mcp.id,
            type: 'mcp',
            pluginName: plugin.name,
            label: mcp.name,
            indent: 2
          });
        });
      }
    }

    return items;
  }

  // Keyboard handling
  useInput((input, key) => {
    if (searchMode) {
      if (key.return) {
        setSearchMode(false);
      } else if (key.backspace) {
        setSearchTerm(prev => prev.slice(0, -1));
      } else if (input) {
        setSearchTerm(prev => prev + input);
      }
      return;
    }

    if (key.upArrow) {
      setSelectedIndex(prev => Math.max(0, prev - 1));
    } else if (key.downArrow) {
      setSelectedIndex(prev => Math.min(flatItems.length - 1, prev + 1));
    } else if (input === ' ') {
      toggleSelection(flatItems[selectedIndex].id);
    } else if (input === '/') {
      setSearchMode(true);
    } else if (key.return) {
      saveAndExit();
    } else if (input === 'q') {
      exit();
    }
  });

  function toggleSelection(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function saveAndExit() {
    console.log('\nSelected:', Array.from(selectedIds));
    exit();
  }

  // Filter items based on search
  const displayItems = searchTerm
    ? flatItems.filter(item =>
        item.label.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : flatItems;

  const getCheckbox = (id: string) => {
    if (id.startsWith('section:') || id.startsWith('plugin:')) {
      return '  '; // Sections don't have checkboxes
    }
    return selectedIds.has(id) ? '[✓]' : '[ ]';
  };

  const getColor = (item: FlatItem, index: number) => {
    if (index === selectedIndex) return 'cyan';
    if (item.id.startsWith('section:')) return 'yellow';
    if (item.id.startsWith('plugin:')) return 'magenta';
    return 'white';
  };

  if (!registry) {
    return <Text>Loading registry...</Text>;
  }

  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box borderStyle="single" borderColor="cyan" paddingX={1}>
        <Text bold color="cyan">
          Plugin Curator - Flat List View
        </Text>
      </Box>

      {/* Status bar */}
      <Box marginTop={1}>
        <Text dimColor>
          Selected: {selectedIds.size} | ↑↓: Navigate | Space: Toggle | /: Search | Enter: Save | q: Quit
        </Text>
      </Box>

      {/* Search box */}
      {searchMode && (
        <Box borderStyle="single" borderColor="yellow" marginTop={1} paddingX={1}>
          <Text color="yellow">Search: {searchTerm}_</Text>
        </Box>
      )}

      {/* Item list */}
      <Box flexDirection="column" marginTop={1}>
        {displayItems.slice(Math.max(0, selectedIndex - 10), selectedIndex + 10).map((item, idx) => {
          const actualIndex = flatItems.indexOf(item);
          const isFocused = actualIndex === selectedIndex;
          const indent = '  '.repeat(item.indent);

          return (
            <Box key={item.id}>
              <Text
                color={getColor(item, actualIndex)}
                backgroundColor={isFocused ? 'blue' : undefined}
                bold={item.indent === 0}
              >
                {indent}{getCheckbox(item.id)} {item.label}
              </Text>
            </Box>
          );
        })}
      </Box>

      {/* Footer */}
      <Box marginTop={1} borderStyle="single" borderColor="gray" paddingX={1}>
        <Text dimColor>
          Showing {displayItems.length} of {flatItems.length} items
        </Text>
      </Box>
    </Box>
  );
}

// Render
render(<PluginSelector />);
