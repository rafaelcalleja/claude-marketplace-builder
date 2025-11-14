/**
 * Selection state management for hierarchical tree structures
 * Handles parent-child relationship logic for bulk selection
 */

import { TreeNode } from './types';

/**
 * Get all descendant IDs from a tree node (leaf nodes only)
 * Used for bulk selection of parent nodes
 *
 * @param node - TreeNode to traverse
 * @returns Array of selectable descendant IDs
 */
export function getAllDescendantIds(node: TreeNode): string[] {
  const ids: string[] = [];
  if (!node.children) return ids;

  for (const child of node.children) {
    if (child.children && child.children.length > 0) {
      // Recurse for parent nodes
      ids.push(...getAllDescendantIds(child));
    } else {
      // Only include leaf nodes (not section headers)
      if (!child.id.includes(':section:') && !child.id.endsWith(':root')) {
        ids.push(child.id);
      }
    }
  }

  return ids;
}

/**
 * Filter IDs to only include selectable component IDs
 * Removes section and root node IDs
 *
 * @param ids - Set of IDs to filter
 * @returns Array of selectable IDs only
 */
export function filterSelectableIds(ids: Set<string>): string[] {
  return Array.from(ids).filter(
    (id) => !id.includes(':section:') && !id.endsWith(':root')
  );
}

/**
 * Check if all descendants of a node are fully selected
 *
 * @param node - TreeNode to check
 * @param selected - Set of currently selected IDs
 * @returns true if all descendants are selected
 */
export function isFullySelected(
  node: TreeNode,
  selected: Set<string>
): boolean {
  const descendants = getAllDescendantIds(node);
  if (descendants.length === 0) {
    // Leaf node - check if it's selected
    return selected.has(node.id);
  }
  return descendants.every((id) => selected.has(id));
}

/**
 * Check if some (but not all) descendants of a node are selected
 *
 * @param node - TreeNode to check
 * @param selected - Set of currently selected IDs
 * @returns true if partially selected (some but not all)
 */
export function isPartiallySelected(
  node: TreeNode,
  selected: Set<string>
): boolean {
  const descendants = getAllDescendantIds(node);
  if (descendants.length === 0) return false; // Leaf nodes can't be partial

  const selectedCount = descendants.filter((id) => selected.has(id)).length;
  return selectedCount > 0 && selectedCount < descendants.length;
}

/**
 * Toggle selection for a node and its descendants
 * Implements parent-child bulk selection logic
 *
 * @param id - ID of the node being toggled
 * @param node - TreeNode reference for descendant lookup
 * @param currentSelected - Current selection state
 * @returns New Set with updated selections (immutable)
 */
export function toggleSelection(
  id: string,
  node: TreeNode,
  currentSelected: Set<string>
): Set<string> {
  const newSelected = new Set(currentSelected);
  const descendants = getAllDescendantIds(node);

  if (descendants.length === 0) {
    // Leaf node - simple toggle
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
  } else {
    // Parent node - toggle all descendants
    const allSelected = descendants.every((d) => newSelected.has(d));

    if (allSelected) {
      // Deselect all descendants
      descendants.forEach((d) => newSelected.delete(d));
    } else {
      // Select all descendants
      descendants.forEach((d) => newSelected.add(d));
    }
  }

  return newSelected;
}
