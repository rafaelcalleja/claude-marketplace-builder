/**
 * TreeView component for Ink TUI
 * Renders hierarchical tree with keyboard navigation and selection
 * T057: Supports color degradation for terminals without 256-color support
 */

import React, { useEffect } from 'react';
import { Box, Text } from 'ink';
import { FlatTreeItem } from '../lib/tree-utils';
import {
  isFullySelected,
  isPartiallySelected,
} from '../lib/selection-manager';
import { colors } from '../lib/color-support';

export interface TreeViewProps {
  flatItems: FlatTreeItem[];
  selectedIds: Set<string>;
  cursorPosition: number;
  // All keyboard handling in App component - TreeView is purely presentational
}

/**
 * Get checkbox indicator for a tree item
 * Returns styled checkbox based on selection state
 */
function getCheckbox(
  item: FlatTreeItem,
  selectedIds: Set<string>
): string {
  // Section and root nodes don't show checkbox
  if (!item.isSelectable) {
    return '';
  }

  // Check if node has children
  if (item.node.children && item.node.children.length > 0) {
    // Parent node - check for full/partial selection
    if (isFullySelected(item.node, selectedIds)) {
      return '[✓]';
    } else if (isPartiallySelected(item.node, selectedIds)) {
      return '[▣]';
    } else {
      return '[ ]';
    }
  } else {
    // Leaf node - simple check
    return selectedIds.has(item.id) ? '[✓]' : '[ ]';
  }
}

/**
 * Get color for tree item based on selection state
 * T045: Color styling - green=selected, yellow=partial, gray=unselected
 * T057: Uses color degradation for terminal compatibility
 */
function getItemColor(
  item: FlatTreeItem,
  selectedIds: Set<string>,
  isCursor: boolean
): string {
  // Cursor always gets white text (on blue background)
  if (isCursor) {
    return colors.cursor;
  }

  // Section headers and non-selectable items are gray
  if (!item.isSelectable) {
    return colors.sectionHeader;
  }

  // Parent nodes - check full/partial selection
  if (item.node.children && item.node.children.length > 0) {
    if (isFullySelected(item.node, selectedIds)) {
      return colors.selected;
    } else if (isPartiallySelected(item.node, selectedIds)) {
      return colors.partial;
    }
    return colors.unselected; // Unselected parent
  }

  // Leaf nodes - simple selected/unselected
  return selectedIds.has(item.id) ? colors.selected : colors.unselected;
}

/**
 * TreeView component with React.memo optimization (T049)
 * Custom comparison function for Set equality check
 */
const TreeViewComponent: React.FC<TreeViewProps> = ({
  flatItems,
  selectedIds,
  cursorPosition,
}) => {
  // All keyboard handling moved to App component to avoid useInput conflicts
  // TreeView is now a pure presentation component

  // Auto-scroll effect: ensure cursor is visible
  useEffect(() => {
    // This is where we would implement scroll logic if needed
    // For now, Ink handles basic scrolling automatically
  }, [cursorPosition]);

  return (
    <Box flexDirection="column" paddingX={2}>
      {flatItems.map((item, index) => {
        const indent = '  '.repeat(item.depth);
        const checkbox = getCheckbox(item, selectedIds);
        const isCursor = index === cursorPosition;
        const color = getItemColor(item, selectedIds, isCursor);

        // T046: Bold styling for selected items and cursor
        const isBold = isCursor || (item.isSelectable && (
          selectedIds.has(item.id) ||
          (item.node.children && (
            isFullySelected(item.node, selectedIds) ||
            isPartiallySelected(item.node, selectedIds)
          ))
        ));

        return (
          <Box key={item.id}>
            <Text
              color={color}
              backgroundColor={isCursor ? colors.cursorBg : undefined}
              bold={isBold}
            >
              {indent}
              {checkbox && `${checkbox} `}
              {item.name}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
};

/**
 * T049: React.memo optimization with custom Set comparison
 * Prevents unnecessary re-renders when props haven't changed
 */
export const TreeView = React.memo(TreeViewComponent, (prev, next) => {
  // Check cursor position
  if (prev.cursorPosition !== next.cursorPosition) return false;

  // Check flat items reference
  if (prev.flatItems !== next.flatItems) return false;

  // Check selectedIds Set size first (quick check)
  if (prev.selectedIds.size !== next.selectedIds.size) return false;

  // Deep Set comparison - only if sizes match
  for (const id of next.selectedIds) {
    if (!prev.selectedIds.has(id)) return false;
  }

  // Props are equal - skip re-render
  return true;
});
