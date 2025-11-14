/**
 * App component for Ink TUI
 * Root component managing all state and orchestrating sub-components
 */

import React, { useState, useMemo } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import { Registry, Plugin } from '../lib/types';
import { buildTreeData, flattenTree, FlatTreeItem } from '../lib/tree-utils';
import { toggleSelection, filterSelectableIds } from '../lib/selection-manager';
import { StatusBar } from './StatusBar';
import { TreeView } from './TreeView';
import { PluginTabs } from './PluginTabs';
import { filterRegistry } from '../lib/registry';
import { readFileSync, writeFileSync, renameSync, unlinkSync } from 'fs';
import { colors } from '../lib/color-support';

export interface AppProps {
  registry: Registry;
}

/**
 * Write active config to file using atomic write pattern
 * Ported from select-blessed-v3.ts
 */
function writeActiveConfig(
  config: Registry,
  targetPath: string = 'active-config.json'
): void {
  const tempPath = `.${targetPath}.tmp`;

  try {
    // Atomic write - write to temp file first
    writeFileSync(tempPath, JSON.stringify(config, null, 2), 'utf-8');

    // Atomic rename - rename temp to final
    try {
      renameSync(tempPath, targetPath);
    } catch (err: any) {
      // Windows fallback: copy + delete
      if (err.code === 'EPERM' || err.code === 'EACCES') {
        writeFileSync(
          targetPath,
          readFileSync(tempPath, 'utf-8'),
          'utf-8'
        );
        unlinkSync(tempPath);
      } else {
        throw err;
      }
    }

    console.log('✓ Generated active-config.json');
  } catch (err: any) {
    // Cleanup temp file on failure
    try {
      unlinkSync(tempPath);
    } catch {}

    // Error handling for filesystem errors
    if (err.code === 'EACCES') {
      console.error(
        `✖ Permission denied: Cannot write to ${targetPath}`
      );
    } else if (err.code === 'ENOSPC') {
      console.error(`✖ No space left on device`);
    } else {
      console.error(
        `✖ Failed to write active-config.json: ${err.message}`
      );
    }
    throw err;
  }
}

export const App: React.FC<AppProps> = ({ registry }) => {
  const { exit } = useApp();

  // State
  const [currentTabIndex, setCurrentTabIndex] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [cursorPosition, setCursorPosition] = useState(0);
  const [isChangingTab, setIsChangingTab] = useState(false);

  // Handle empty registry - exit early with error message
  if (!registry.plugins || registry.plugins.length === 0) {
    return (
      <Box flexDirection="column" padding={2}>
        <StatusBar title="PLUGIN CURATOR" helpText=" Q Quit" />
        <Box marginTop={1}>
          <Text color="red">No plugins available in registry</Text>
        </Box>
      </Box>
    );
  }

  // Current plugin
  const currentPlugin: Plugin = registry.plugins[currentTabIndex];

  // Build tree data (memoized)
  const treeData = useMemo(
    () => buildTreeData(currentPlugin),
    [currentPlugin]
  );

  // Flatten tree for rendering (memoized)
  const flatItems: FlatTreeItem[] = useMemo(
    () => flattenTree(treeData),
    [treeData]
  );

  // Handle navigation
  const handleNavigate = (direction: 'up' | 'down') => {
    if (direction === 'up') {
      setCursorPosition((prev) => Math.max(0, prev - 1));
    } else {
      setCursorPosition((prev) => Math.min(flatItems.length - 1, prev + 1));
    }
  };

  // Handle selection toggle
  const handleSelect = (id: string, node: any) => {
    setSelectedIds((prev) => toggleSelection(id, node, prev));
  };

  // Handle tab change (called by PluginTabs component)
  const handleTabChange = (index: number) => {
    if (isChangingTab) return; // Guard against concurrent tab switches

    setIsChangingTab(true);
    setCurrentTabIndex(index);
    setCursorPosition(0); // Reset cursor to top when switching tabs

    // Reset flag after a brief delay to allow state to settle
    setTimeout(() => setIsChangingTab(false), 50);
  };

  // Global keyboard handlers - consolidate all input handling here
  useInput((input: string, key: any) => {
    // Prevent input during tab transitions
    if (isChangingTab) return;

    // Arrow keys - navigate tree
    if (key.upArrow) {
      handleNavigate('up');
      return;
    }
    if (key.downArrow) {
      handleNavigate('down');
      return;
    }

    // Tab/Shift+Tab - switch between plugins
    if (key.tab && !key.shift && registry.plugins.length > 1) {
      const nextIndex = (currentTabIndex + 1) % registry.plugins.length;
      handleTabChange(nextIndex);
      return;
    }
    if (key.tab && key.shift && registry.plugins.length > 1) {
      const prevIndex =
        (currentTabIndex - 1 + registry.plugins.length) %
        registry.plugins.length;
      handleTabChange(prevIndex);
      return;
    }

    // Space - toggle selection for current item
    if (input === ' ') {
      const currentItem = flatItems[cursorPosition];
      if (currentItem && currentItem.isSelectable) {
        handleSelect(currentItem.id, currentItem.node);
      }
      return;
    }

    // Enter - confirm selection and save
    if (key.return) {
      const selectableIds = filterSelectableIds(selectedIds);

      if (selectableIds.length === 0) {
        console.log(
          'No items selected. Exiting without creating active-config.json'
        );
        exit();
        return;
      }

      try {
        const filteredRegistry = filterRegistry(
          registry,
          new Set(selectableIds)
        );
        writeActiveConfig(filteredRegistry);
        exit();
      } catch (error: any) {
        console.error(
          'Error generating active-config.json:',
          error.message
        );
        process.exit(1);
      }
      return;
    }

    // Q or Ctrl+C - quit without saving
    if (input === 'q' || (key.ctrl && input === 'c')) {
      exit();
      return;
    }
  });

  // Help text
  const helpText =
    ' ↑↓ Navigate  SPACE Select  TAB Next Plugin  ENTER Confirm  Q Quit';

  // T054: Terminal resize handling - Ink's flexbox layout system handles resize automatically
  // Using responsive dimensions (flexDirection without fixed width/height) ensures proper reflow
  return (
    <Box flexDirection="column" width="100%" height="100%">
      <StatusBar title="PLUGIN CURATOR" helpText={helpText} />

      {/* Plugin tabs - always show but PluginTabs handles single/multi plugin display */}
      <PluginTabs
        plugins={registry.plugins}
        activeTabIndex={currentTabIndex}
        onTabChange={handleTabChange}
      />

      {/* Tree view - T057: uses color degradation for border */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor={colors.border}
        marginX={2}
        marginY={1}
        paddingY={1}
      >
        <TreeView
          flatItems={flatItems}
          selectedIds={selectedIds}
          cursorPosition={cursorPosition}
        />
      </Box>
    </Box>
  );
};
