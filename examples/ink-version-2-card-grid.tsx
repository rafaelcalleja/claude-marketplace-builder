#!/usr/bin/env node
/**
 * Ink Version 2: Card Grid Layout
 * Visual, modern, great for browsing
 * Best for: Discovery, visual users, mouse support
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

// Main Component
function PluginSelectorGrid() {
  const { exit } = useApp();
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [selectedPlugin, setSelectedPlugin] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [view, setView] = useState<'plugins' | 'components'>('plugins');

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
    if (view === 'plugins') {
      if (key.upArrow) {
        setSelectedPlugin(prev => Math.max(0, prev - 1));
      } else if (key.downArrow) {
        setSelectedPlugin(prev => Math.min((registry?.plugins.length || 0) - 1, prev + 1));
      } else if (key.return) {
        setView('components');
      } else if (input === 'q') {
        exit();
      }
    } else {
      // Components view
      if (key.escape || key.leftArrow) {
        setView('plugins');
      } else if (input === ' ') {
        // Toggle component selection
        const plugin = registry?.plugins[selectedPlugin];
        if (plugin) {
          toggleAllComponents(plugin);
        }
      } else if (input === 's') {
        saveAndExit();
      } else if (input === 'q') {
        exit();
      }
    }
  });

  function toggleAllComponents(plugin: Plugin) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      const allIds = [
        ...(plugin.commands?.map((_, i) => `${plugin.name}:command:${i}`) || []),
        ...(plugin.agents?.map((_, i) => `${plugin.name}:agent:${i}`) || []),
        ...(plugin.skills?.map((_, i) => `${plugin.name}:skill:${i}`) || []),
        ...(plugin.hooks?.map(h => h.id) || []),
        ...(plugin.mcps?.map(m => m.id) || []),
      ];

      const allSelected = allIds.every(id => next.has(id));
      if (allSelected) {
        allIds.forEach(id => next.delete(id));
      } else {
        allIds.forEach(id => next.add(id));
      }
      return next;
    });
  }

  function saveAndExit() {
    console.log('\nSelected:', Array.from(selectedIds));
    exit();
  }

  if (!registry) {
    return <Text>Loading registry...</Text>;
  }

  const currentPlugin = registry.plugins[selectedPlugin];

  // Calculate selection counts
  const getPluginSelectionCount = (plugin: Plugin) => {
    const allIds = [
      ...(plugin.commands?.map((_, i) => `${plugin.name}:command:${i}`) || []),
      ...(plugin.agents?.map((_, i) => `${plugin.name}:agent:${i}`) || []),
      ...(plugin.skills?.map((_, i) => `${plugin.name}:skill:${i}`) || []),
      ...(plugin.hooks?.map(h => h.id) || []),
      ...(plugin.mcps?.map(m => m.id) || []),
    ];
    const selected = allIds.filter(id => selectedIds.has(id)).length;
    return { selected, total: allIds.length };
  };

  return (
    <Box flexDirection="column" padding={1} width={80}>
      {/* Header */}
      <Box borderStyle="double" borderColor="cyan" paddingX={2} paddingY={1}>
        <Text bold color="cyan">
          🎨 Plugin Curator - Card Grid View
        </Text>
      </Box>

      {/* Navigation hint */}
      <Box marginTop={1} paddingX={1}>
        <Text dimColor>
          {view === 'plugins'
            ? '↑↓: Navigate | Enter: View Details | q: Quit'
            : 'Space: Toggle All | ←/Esc: Back | s: Save | q: Quit'}
        </Text>
      </Box>

      {view === 'plugins' ? (
        // Plugin Grid View
        <Box flexDirection="column" marginTop={1}>
          {registry.plugins.map((plugin, index) => {
            const isFocused = index === selectedPlugin;
            const { selected, total } = getPluginSelectionCount(plugin);
            const percentage = total > 0 ? Math.round((selected / total) * 100) : 0;

            return (
              <Box
                key={plugin.name}
                marginBottom={1}
                borderStyle={isFocused ? 'double' : 'single'}
                borderColor={isFocused ? 'cyan' : 'gray'}
                paddingX={2}
                paddingY={1}
              >
                <Box flexDirection="column" width="100%">
                  {/* Plugin name */}
                  <Box>
                    <Text bold color={isFocused ? 'cyan' : 'white'}>
                      {plugin.name.toUpperCase()}
                    </Text>
                    <Text color="gray"> </Text>
                    <Text color={percentage === 100 ? 'green' : percentage > 0 ? 'yellow' : 'gray'}>
                      [{selected}/{total}]
                    </Text>
                  </Box>

                  {/* Progress bar */}
                  <Box marginTop={1}>
                    <Text color="green">{'█'.repeat(Math.floor(percentage / 5))}</Text>
                    <Text color="gray">{'░'.repeat(20 - Math.floor(percentage / 5))}</Text>
                    <Text color="gray"> {percentage}%</Text>
                  </Box>

                  {/* Component counts */}
                  <Box marginTop={1} flexDirection="row" gap={2}>
                    {plugin.commands?.length ? (
                      <Text color="blue">⌘ {plugin.commands.length}</Text>
                    ) : null}
                    {plugin.agents?.length ? (
                      <Text color="magenta">🤖 {plugin.agents.length}</Text>
                    ) : null}
                    {plugin.skills?.length ? (
                      <Text color="yellow">★ {plugin.skills.length}</Text>
                    ) : null}
                    {plugin.hooks?.length ? (
                      <Text color="cyan">⚡ {plugin.hooks.length}</Text>
                    ) : null}
                    {plugin.mcps?.length ? (
                      <Text color="green">⚙ {plugin.mcps.length}</Text>
                    ) : null}
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>
      ) : (
        // Component Detail View
        <Box flexDirection="column" marginTop={1}>
          <Box borderStyle="round" borderColor="magenta" paddingX={2} paddingY={1}>
            <Box flexDirection="column">
              <Text bold color="magenta">
                📦 {currentPlugin.name.toUpperCase()}
              </Text>

              {/* Commands */}
              {currentPlugin.commands?.length ? (
                <Box flexDirection="column" marginTop={1}>
                  <Text bold color="blue">⌘ Commands ({currentPlugin.commands.length})</Text>
                  <Box flexDirection="column" marginLeft={2}>
                    {currentPlugin.commands.map((cmd, i) => {
                      const id = `${currentPlugin.name}:command:${i}`;
                      const isSelected = selectedIds.has(id);
                      return (
                        <Text key={i} color={isSelected ? 'green' : 'white'}>
                          {isSelected ? '✓' : '○'} {cmd.replace('commands/', '').replace('.md', '')}
                        </Text>
                      );
                    })}
                  </Box>
                </Box>
              ) : null}

              {/* Agents */}
              {currentPlugin.agents?.length ? (
                <Box flexDirection="column" marginTop={1}>
                  <Text bold color="magenta">🤖 Agents ({currentPlugin.agents.length})</Text>
                  <Box flexDirection="column" marginLeft={2}>
                    {currentPlugin.agents.map((agent, i) => {
                      const id = `${currentPlugin.name}:agent:${i}`;
                      const isSelected = selectedIds.has(id);
                      return (
                        <Text key={i} color={isSelected ? 'green' : 'white'}>
                          {isSelected ? '✓' : '○'} {agent.replace('agents/', '').replace('.md', '')}
                        </Text>
                      );
                    })}
                  </Box>
                </Box>
              ) : null}

              {/* Skills */}
              {currentPlugin.skills?.length ? (
                <Box flexDirection="column" marginTop={1}>
                  <Text bold color="yellow">★ Skills ({currentPlugin.skills.length})</Text>
                  <Box flexDirection="column" marginLeft={2}>
                    {currentPlugin.skills.map((skill, i) => {
                      const id = `${currentPlugin.name}:skill:${i}`;
                      const isSelected = selectedIds.has(id);
                      return (
                        <Text key={i} color={isSelected ? 'green' : 'white'}>
                          {isSelected ? '✓' : '○'} {skill.replace('skills/', '')}
                        </Text>
                      );
                    })}
                  </Box>
                </Box>
              ) : null}

              {/* Hooks */}
              {currentPlugin.hooks?.length ? (
                <Box flexDirection="column" marginTop={1}>
                  <Text bold color="cyan">⚡ Hooks ({currentPlugin.hooks.length})</Text>
                  <Box flexDirection="column" marginLeft={2}>
                    {currentPlugin.hooks.map((hook) => {
                      const isSelected = selectedIds.has(hook.id);
                      return (
                        <Text key={hook.id} color={isSelected ? 'green' : 'white'}>
                          {isSelected ? '✓' : '○'} {hook.event}
                        </Text>
                      );
                    })}
                  </Box>
                </Box>
              ) : null}

              {/* MCPs */}
              {currentPlugin.mcps?.length ? (
                <Box flexDirection="column" marginTop={1}>
                  <Text bold color="green">⚙ MCPs ({currentPlugin.mcps.length})</Text>
                  <Box flexDirection="column" marginLeft={2}>
                    {currentPlugin.mcps.map((mcp) => {
                      const isSelected = selectedIds.has(mcp.id);
                      return (
                        <Text key={mcp.id} color={isSelected ? 'green' : 'white'}>
                          {isSelected ? '✓' : '○'} {mcp.name}
                        </Text>
                      );
                    })}
                  </Box>
                </Box>
              ) : null}
            </Box>
          </Box>
        </Box>
      )}

      {/* Footer */}
      <Box marginTop={1} borderStyle="single" borderColor="gray" paddingX={1}>
        <Text dimColor>
          Total Selected: {selectedIds.size} components across {registry.plugins.length} plugins
        </Text>
      </Box>
    </Box>
  );
}

// Render
render(<PluginSelectorGrid />);
