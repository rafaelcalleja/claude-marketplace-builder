#!/usr/bin/env node
/**
 * Ink Version 3: Multi-Column Dashboard
 * Power user interface, maximum information density
 * Best for: Advanced users, large screens, efficiency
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

type Pane = 'plugins' | 'components' | 'preview';

// Main Component
function PluginSelectorColumns() {
  const { exit } = useApp();
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [focusedPane, setFocusedPane] = useState<Pane>('plugins');
  const [selectedPlugin, setSelectedPlugin] = useState(0);
  const [selectedComponent, setSelectedComponent] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<string | null>(null);

  // Load registry
  useEffect(() => {
    loadRegistry();
  }, []);

  async function loadRegistry() {
    try {
      const content = await readFile(join(process.cwd(), 'registry.json'), 'utf-8');
      const data: Registry = JSON.parse(content);
      setRegistry(data);
    } catch (error) {
      console.error('Failed to load registry:', error);
      exit();
    }
  }

  // Keyboard handling
  useInput((input, key) => {
    // Pane switching
    if (key.tab) {
      const panes: Pane[] = ['plugins', 'components', 'preview'];
      const currentIndex = panes.indexOf(focusedPane);
      setFocusedPane(panes[(currentIndex + 1) % panes.length]);
      return;
    }

    // Global shortcuts
    if (input === 'q') {
      exit();
      return;
    } else if (input === 's') {
      saveAndExit();
      return;
    } else if (input === 'a') {
      selectAll();
      return;
    } else if (input === 'd') {
      deselectAll();
      return;
    }

    // Pane-specific navigation
    if (focusedPane === 'plugins') {
      if (key.upArrow) {
        setSelectedPlugin(prev => Math.max(0, prev - 1));
      } else if (key.downArrow) {
        setSelectedPlugin(prev => Math.min((registry?.plugins.length || 0) - 1, prev + 1));
      } else if (key.return || key.rightArrow) {
        setFocusedPane('components');
      }
    } else if (focusedPane === 'components') {
      const components = getCurrentComponents();
      if (key.upArrow) {
        setSelectedComponent(prev => Math.max(0, prev - 1));
      } else if (key.downArrow) {
        setSelectedComponent(prev => Math.min(components.length - 1, prev + 1));
      } else if (input === ' ') {
        toggleComponent(components[selectedComponent]?.id);
      } else if (key.leftArrow || key.escape) {
        setFocusedPane('plugins');
      } else if (key.rightArrow) {
        setFocusedPane('preview');
      } else if (input === '1') {
        setFilterType('command');
      } else if (input === '2') {
        setFilterType('agent');
      } else if (input === '3') {
        setFilterType('skill');
      } else if (input === '4') {
        setFilterType('hook');
      } else if (input === '5') {
        setFilterType('mcp');
      } else if (input === '0') {
        setFilterType(null);
      }
    } else if (focusedPane === 'preview') {
      if (key.leftArrow || key.escape) {
        setFocusedPane('components');
      }
    }
  });

  function getCurrentComponents() {
    if (!registry) return [];
    const plugin = registry.plugins[selectedPlugin];
    if (!plugin) return [];

    const items: Array<{ id: string; type: string; label: string }> = [];

    if (!filterType || filterType === 'command') {
      plugin.commands?.forEach((cmd, i) => {
        items.push({
          id: `${plugin.name}:command:${i}`,
          type: 'command',
          label: cmd.replace('commands/', '').replace('.md', '')
        });
      });
    }

    if (!filterType || filterType === 'agent') {
      plugin.agents?.forEach((agent, i) => {
        items.push({
          id: `${plugin.name}:agent:${i}`,
          type: 'agent',
          label: agent.replace('agents/', '').replace('.md', '')
        });
      });
    }

    if (!filterType || filterType === 'skill') {
      plugin.skills?.forEach((skill, i) => {
        items.push({
          id: `${plugin.name}:skill:${i}`,
          type: 'skill',
          label: skill.replace('skills/', '')
        });
      });
    }

    if (!filterType || filterType === 'hook') {
      plugin.hooks?.forEach((hook) => {
        items.push({
          id: hook.id,
          type: 'hook',
          label: hook.event
        });
      });
    }

    if (!filterType || filterType === 'mcp') {
      plugin.mcps?.forEach((mcp) => {
        items.push({
          id: mcp.id,
          type: 'mcp',
          label: mcp.name
        });
      });
    }

    return items;
  }

  function toggleComponent(id: string | undefined) {
    if (!id) return;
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

  function selectAll() {
    if (!registry) return;
    const all = new Set<string>();
    registry.plugins.forEach(plugin => {
      plugin.commands?.forEach((_, i) => all.add(`${plugin.name}:command:${i}`));
      plugin.agents?.forEach((_, i) => all.add(`${plugin.name}:agent:${i}`));
      plugin.skills?.forEach((_, i) => all.add(`${plugin.name}:skill:${i}`));
      plugin.hooks?.forEach(h => all.add(h.id));
      plugin.mcps?.forEach(m => all.add(m.id));
    });
    setSelectedIds(all);
  }

  function deselectAll() {
    setSelectedIds(new Set());
  }

  function saveAndExit() {
    console.log('\nSelected:', Array.from(selectedIds));
    exit();
  }

  if (!registry) {
    return <Text>Loading registry...</Text>;
  }

  const currentPlugin = registry.plugins[selectedPlugin];
  const components = getCurrentComponents();
  const currentComponent = components[selectedComponent];

  // Get icon for type
  const getTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      command: '⌘',
      agent: '🤖',
      skill: '★',
      hook: '⚡',
      mcp: '⚙'
    };
    return icons[type] || '•';
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      command: 'blue',
      agent: 'magenta',
      skill: 'yellow',
      hook: 'cyan',
      mcp: 'green'
    };
    return colors[type] || 'white';
  };

  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box borderStyle="double" borderColor="cyan" paddingX={2}>
        <Box width="100%" justifyContent="space-between">
          <Text bold color="cyan">
            ⚡ Plugin Curator - Multi-Column Dashboard
          </Text>
          <Text color="gray">
            Tab: Switch Panes | a: All | d: Clear | s: Save | q: Quit
          </Text>
        </Box>
      </Box>

      {/* Main 3-column layout */}
      <Box marginTop={1} height={30}>
        {/* Column 1: Plugins */}
        <Box
          width={30}
          borderStyle="single"
          borderColor={focusedPane === 'plugins' ? 'cyan' : 'gray'}
          flexDirection="column"
          paddingX={1}
        >
          <Box borderBottom borderColor="gray" paddingBottom={1}>
            <Text bold color={focusedPane === 'plugins' ? 'cyan' : 'white'}>
              📦 PLUGINS ({registry.plugins.length})
            </Text>
          </Box>

          <Box flexDirection="column" marginTop={1}>
            {registry.plugins.slice(0, 15).map((plugin, index) => {
              const isFocused = index === selectedPlugin && focusedPane === 'plugins';
              const pluginComponents = [
                ...(plugin.commands || []),
                ...(plugin.agents || []),
                ...(plugin.skills || []),
                ...(plugin.hooks || []),
                ...(plugin.mcps || [])
              ];
              const selected = pluginComponents.filter((_, i) => {
                const id = `${plugin.name}:component:${i}`;
                return selectedIds.has(id);
              }).length;

              return (
                <Box key={plugin.name}>
                  <Text
                    color={isFocused ? 'cyan' : 'white'}
                    backgroundColor={isFocused ? 'blue' : undefined}
                    bold={isFocused}
                  >
                    {index === selectedPlugin ? '▶ ' : '  '}
                    {plugin.name.slice(0, 20)}
                  </Text>
                  {selected > 0 && (
                    <Text color="green"> [{selected}]</Text>
                  )}
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Column 2: Components */}
        <Box
          width={35}
          marginLeft={1}
          borderStyle="single"
          borderColor={focusedPane === 'components' ? 'cyan' : 'gray'}
          flexDirection="column"
          paddingX={1}
        >
          <Box borderBottom borderColor="gray" paddingBottom={1}>
            <Text bold color={focusedPane === 'components' ? 'cyan' : 'white'}>
              {currentPlugin ? `🔧 ${currentPlugin.name.toUpperCase()}` : 'COMPONENTS'}
            </Text>
          </Box>

          {/* Filter bar */}
          <Box marginTop={1} marginBottom={1}>
            <Text dimColor>
              Filter: {' '}
              <Text color={filterType === 'command' ? 'blue' : 'gray'}>1:⌘</Text> {' '}
              <Text color={filterType === 'agent' ? 'magenta' : 'gray'}>2:🤖</Text> {' '}
              <Text color={filterType === 'skill' ? 'yellow' : 'gray'}>3:★</Text> {' '}
              <Text color={filterType === 'hook' ? 'cyan' : 'gray'}>4:⚡</Text> {' '}
              <Text color={filterType === 'mcp' ? 'green' : 'gray'}>5:⚙</Text> {' '}
              <Text color={!filterType ? 'white' : 'gray'}>0:All</Text>
            </Text>
          </Box>

          <Box flexDirection="column">
            {components.slice(0, 20).map((item, index) => {
              const isFocused = index === selectedComponent && focusedPane === 'components';
              const isSelected = selectedIds.has(item.id);
              const icon = getTypeIcon(item.type);
              const color = getTypeColor(item.type);

              return (
                <Box key={item.id}>
                  <Text
                    color={isFocused ? 'cyan' : color}
                    backgroundColor={isFocused ? 'blue' : undefined}
                  >
                    {isSelected ? '[✓]' : '[ ]'} {icon} {item.label.slice(0, 25)}
                  </Text>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Column 3: Preview/Stats */}
        <Box
          flexGrow={1}
          marginLeft={1}
          borderStyle="single"
          borderColor={focusedPane === 'preview' ? 'cyan' : 'gray'}
          flexDirection="column"
          paddingX={1}
        >
          <Box borderBottom borderColor="gray" paddingBottom={1}>
            <Text bold color={focusedPane === 'preview' ? 'cyan' : 'white'}>
              📊 PREVIEW
            </Text>
          </Box>

          <Box flexDirection="column" marginTop={1}>
            {currentComponent ? (
              <>
                <Text bold color="cyan">{currentComponent.label}</Text>
                <Text color="gray" marginTop={1}>Type: {currentComponent.type}</Text>
                <Text color="gray">ID: {currentComponent.id}</Text>
                <Text color={selectedIds.has(currentComponent.id) ? 'green' : 'red'} marginTop={1}>
                  Status: {selectedIds.has(currentComponent.id) ? '✓ SELECTED' : '○ Not Selected'}
                </Text>

                {/* Mock preview content */}
                <Box borderStyle="round" borderColor="gray" marginTop={2} paddingX={1}>
                  <Box flexDirection="column">
                    <Text dimColor>Preview:</Text>
                    <Text marginTop={1}>
                      {currentComponent.type === 'command' && 'Execute command from CLI'}
                      {currentComponent.type === 'agent' && 'AI assistant for specialized tasks'}
                      {currentComponent.type === 'skill' && 'Reusable capability package'}
                      {currentComponent.type === 'hook' && 'Event-driven automation'}
                      {currentComponent.type === 'mcp' && 'Model Context Protocol server'}
                    </Text>
                  </Box>
                </Box>
              </>
            ) : (
              <Text dimColor>Select a component to preview</Text>
            )}
          </Box>

          {/* Statistics */}
          <Box marginTop={2} borderStyle="single" borderColor="gray" paddingX={1}>
            <Box flexDirection="column">
              <Text bold>📈 Selection Stats</Text>
              <Text marginTop={1}>
                Total: <Text color="cyan">{selectedIds.size}</Text> selected
              </Text>
              <Text>
                Plugins: <Text color="magenta">{registry.plugins.filter(p => {
                  const ids = [
                    ...(p.commands?.map((_, i) => `${p.name}:command:${i}`) || []),
                    ...(p.agents?.map((_, i) => `${p.name}:agent:${i}`) || []),
                    ...(p.skills?.map((_, i) => `${p.name}:skill:${i}`) || []),
                    ...(p.hooks?.map(h => h.id) || []),
                    ...(p.mcps?.map(m => m.id) || []),
                  ];
                  return ids.some(id => selectedIds.has(id));
                }).length}</Text> active
              </Text>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Footer status bar */}
      <Box marginTop={1} borderStyle="single" borderColor="gray" paddingX={1}>
        <Box width="100%" justifyContent="space-between">
          <Text>
            Pane: <Text color="cyan">{focusedPane}</Text>
          </Text>
          <Text>
            Selected: <Text color="green">{selectedIds.size}</Text> / {' '}
            {registry.plugins.reduce((acc, p) =>
              acc + (p.commands?.length || 0) + (p.agents?.length || 0) +
              (p.skills?.length || 0) + (p.hooks?.length || 0) + (p.mcps?.length || 0), 0
            )}
          </Text>
          <Text dimColor>
            Space: Toggle | Enter: Select | ↑↓: Navigate
          </Text>
        </Box>
      </Box>
    </Box>
  );
}

// Render
render(<PluginSelectorColumns />);
