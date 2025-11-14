/**
 * Type definitions for Ink components
 * Component interfaces and props for TUI implementation
 */

import { Registry, Plugin, TreeNode } from '../lib/types';
import { FlatTreeItem } from '../lib/tree-utils';

/**
 * Props for StatusBar component
 * Displays title and keyboard help text
 */
export interface StatusBarProps {
  title: string;
  helpText: string;
}

/**
 * Props for PluginTabs component
 * Tab navigation for multiple plugins
 */
export interface PluginTabsProps {
  plugins: Plugin[];
  activeTabIndex: number;
  onTabChange: (index: number) => void;
}

/**
 * Props for TreeView component
 * Hierarchical tree rendering with keyboard navigation
 */
export interface TreeViewProps {
  flatItems: FlatTreeItem[];
  selectedIds: Set<string>;
  cursorPosition: number;
  onSelect: (id: string, node: TreeNode) => void;
  onNavigate: (direction: 'up' | 'down') => void;
}

/**
 * Props for App component
 * Root component managing all state
 */
export interface AppProps {
  registry: Registry;
  onExit: (shouldSave: boolean) => void;
}

/**
 * Selection manager utility interface
 * Not a component, but a collection of pure functions
 */
export interface SelectionManager {
  toggleSelection: (
    id: string,
    node: TreeNode,
    current: Set<string>
  ) => Set<string>;
  isFullySelected: (node: TreeNode, selected: Set<string>) => boolean;
  isPartiallySelected: (node: TreeNode, selected: Set<string>) => boolean;
  getAllDescendantIds: (node: TreeNode) => string[];
  filterSelectableIds: (ids: Set<string>) => string[];
}
