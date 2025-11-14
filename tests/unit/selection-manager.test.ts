/**
 * Unit tests for selection-manager module
 * Tests selection logic for hierarchical trees
 */

import {
  getAllDescendantIds,
  filterSelectableIds,
  isFullySelected,
  isPartiallySelected,
  toggleSelection,
} from '../../src/lib/selection-manager';
import { TreeNode } from '../../src/lib/types';

describe('selection-manager', () => {
  describe('getAllDescendantIds', () => {
    it('should return empty array for leaf node', () => {
      const node: TreeNode = {
        name: 'Leaf',
        id: 'leaf:1',
      };

      expect(getAllDescendantIds(node)).toEqual([]);
    });

    it('should return child IDs for parent node', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent:1',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
        ],
      };

      expect(getAllDescendantIds(node)).toEqual(['child:1', 'child:2']);
    });

    it('should recursively collect descendants from nested tree', () => {
      const node: TreeNode = {
        name: 'Root',
        id: 'root:1',
        children: [
          {
            name: 'Section',
            id: 'section:1',
            children: [
              { name: 'Leaf 1', id: 'leaf:1' },
              { name: 'Leaf 2', id: 'leaf:2' },
            ],
          },
          { name: 'Leaf 3', id: 'leaf:3' },
        ],
      };

      expect(getAllDescendantIds(node)).toEqual(['leaf:1', 'leaf:2', 'leaf:3']);
    });

    it('should exclude section and root node IDs', () => {
      const node: TreeNode = {
        name: 'Root',
        id: 'plugin:root',
        children: [
          {
            name: 'Section',
            id: 'plugin:section:commands',
            children: [{ name: 'Command', id: 'plugin:command:test' }],
          },
        ],
      };

      const descendants = getAllDescendantIds(node);
      expect(descendants).toEqual(['plugin:command:test']);
      expect(descendants).not.toContain('plugin:section:commands');
    });
  });

  describe('filterSelectableIds', () => {
    it('should filter out section and root IDs', () => {
      const ids = new Set([
        'plugin:command:test',
        'plugin:section:commands',
        'plugin:root',
        'plugin:agent:helper',
      ]);

      const filtered = filterSelectableIds(ids);

      expect(filtered).toEqual(['plugin:command:test', 'plugin:agent:helper']);
    });

    it('should return empty array for empty set', () => {
      expect(filterSelectableIds(new Set())).toEqual([]);
    });

    it('should return all IDs if none are section/root', () => {
      const ids = new Set(['cmd:1', 'cmd:2', 'agent:1']);
      expect(filterSelectableIds(ids)).toEqual(['cmd:1', 'cmd:2', 'agent:1']);
    });
  });

  describe('isFullySelected', () => {
    it('should return true for fully selected leaf node', () => {
      const node: TreeNode = { name: 'Leaf', id: 'leaf:1' };
      const selected = new Set(['leaf:1']);

      expect(isFullySelected(node, selected)).toBe(true);
    });

    it('should return false for unselected leaf node', () => {
      const node: TreeNode = { name: 'Leaf', id: 'leaf:1' };
      const selected = new Set<string>();

      expect(isFullySelected(node, selected)).toBe(false);
    });

    it('should return true when all descendants selected', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
        ],
      };
      const selected = new Set(['child:1', 'child:2']);

      expect(isFullySelected(node, selected)).toBe(true);
    });

    it('should return false when some descendants not selected', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
        ],
      };
      const selected = new Set(['child:1']);

      expect(isFullySelected(node, selected)).toBe(false);
    });

    it('should check nested descendants', () => {
      const node: TreeNode = {
        name: 'Root',
        id: 'root',
        children: [
          {
            name: 'Section',
            id: 'section',
            children: [
              { name: 'Leaf 1', id: 'leaf:1' },
              { name: 'Leaf 2', id: 'leaf:2' },
            ],
          },
        ],
      };
      const selected = new Set(['leaf:1', 'leaf:2']);

      expect(isFullySelected(node, selected)).toBe(true);
    });
  });

  describe('isPartiallySelected', () => {
    it('should return false for leaf node', () => {
      const node: TreeNode = { name: 'Leaf', id: 'leaf:1' };
      const selected = new Set(['leaf:1']);

      expect(isPartiallySelected(node, selected)).toBe(false);
    });

    it('should return true when some but not all descendants selected', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
          { name: 'Child 3', id: 'child:3' },
        ],
      };
      const selected = new Set(['child:1']);

      expect(isPartiallySelected(node, selected)).toBe(true);
    });

    it('should return false when all descendants selected', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
        ],
      };
      const selected = new Set(['child:1', 'child:2']);

      expect(isPartiallySelected(node, selected)).toBe(false);
    });

    it('should return false when no descendants selected', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
        ],
      };
      const selected = new Set<string>();

      expect(isPartiallySelected(node, selected)).toBe(false);
    });
  });

  describe('toggleSelection', () => {
    it('should toggle leaf node selection on', () => {
      const node: TreeNode = { name: 'Leaf', id: 'leaf:1' };
      const selected = new Set<string>();

      const newSelected = toggleSelection('leaf:1', node, selected);

      expect(newSelected.has('leaf:1')).toBe(true);
      expect(selected.has('leaf:1')).toBe(false); // Immutability check
    });

    it('should toggle leaf node selection off', () => {
      const node: TreeNode = { name: 'Leaf', id: 'leaf:1' };
      const selected = new Set(['leaf:1']);

      const newSelected = toggleSelection('leaf:1', node, selected);

      expect(newSelected.has('leaf:1')).toBe(false);
    });

    it('should select all descendants when parent toggled on', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
        ],
      };
      const selected = new Set<string>();

      const newSelected = toggleSelection('parent', node, selected);

      expect(newSelected.has('child:1')).toBe(true);
      expect(newSelected.has('child:2')).toBe(true);
    });

    it('should deselect all descendants when all selected', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
        ],
      };
      const selected = new Set(['child:1', 'child:2']);

      const newSelected = toggleSelection('parent', node, selected);

      expect(newSelected.has('child:1')).toBe(false);
      expect(newSelected.has('child:2')).toBe(false);
    });

    it('should select all descendants when partially selected', () => {
      const node: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [
          { name: 'Child 1', id: 'child:1' },
          { name: 'Child 2', id: 'child:2' },
          { name: 'Child 3', id: 'child:3' },
        ],
      };
      const selected = new Set(['child:1']);

      const newSelected = toggleSelection('parent', node, selected);

      expect(newSelected.has('child:1')).toBe(true);
      expect(newSelected.has('child:2')).toBe(true);
      expect(newSelected.has('child:3')).toBe(true);
    });

    it('should handle nested descendants', () => {
      const node: TreeNode = {
        name: 'Root',
        id: 'root',
        children: [
          {
            name: 'Section',
            id: 'section',
            children: [
              { name: 'Leaf 1', id: 'leaf:1' },
              { name: 'Leaf 2', id: 'leaf:2' },
            ],
          },
        ],
      };
      const selected = new Set<string>();

      const newSelected = toggleSelection('root', node, selected);

      expect(newSelected.has('leaf:1')).toBe(true);
      expect(newSelected.has('leaf:2')).toBe(true);
    });

    it('should preserve immutability of original set', () => {
      const node: TreeNode = { name: 'Leaf', id: 'leaf:1' };
      const selected = new Set<string>();

      const newSelected = toggleSelection('leaf:1', node, selected);

      expect(newSelected).not.toBe(selected);
      expect(selected.size).toBe(0);
      expect(newSelected.size).toBe(1);
    });
  });
});
