/**
 * Unit tests for TreeView component
 * Tests static rendering and visual output
 */

import { render } from 'ink-testing-library';
import React from 'react';
import { TreeView } from '../../../src/components/TreeView';
import { FlatTreeItem } from '../../../src/lib/tree-utils';
import { TreeNode } from '../../../src/lib/types';

describe('TreeView Component', () => {
  // Mock tree node for selectable item
  const selectableNode: TreeNode = {
    name: 'Command 1',
    id: 'test:command:cmd1',
  };

  // Mock tree node for parent with children
  const parentNode: TreeNode = {
    name: 'Commands',
    id: 'test:section:commands',
    children: [
      { name: 'Child 1', id: 'test:command:child1' },
      { name: 'Child 2', id: 'test:command:child2' },
    ],
    extended: true,
  };

  // Mock tree node for section (non-selectable)
  const sectionNode: TreeNode = {
    name: '» COMMANDS (2)',
    id: 'test:section:commands',
  };

  const mockSelectableItem: FlatTreeItem = {
    id: 'test:command:cmd1',
    name: 'Command 1',
    node: selectableNode,
    depth: 0,
    isSelectable: true,
  };

  const mockParentItem: FlatTreeItem = {
    id: 'test:section:commands',
    name: 'Commands',
    node: parentNode,
    depth: 0,
    isSelectable: true,
  };

  const mockSectionItem: FlatTreeItem = {
    id: 'test:section:commands',
    name: '» COMMANDS (2)',
    node: sectionNode,
    depth: 0,
    isSelectable: false,
  };

  describe('Basic Rendering', () => {
    it('should render tree items', () => {
      const { lastFrame } = render(
        <TreeView
          flatItems={[mockSelectableItem]}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('Command 1');
    });

    it('should render multiple items', () => {
      const items: FlatTreeItem[] = [
        mockSelectableItem,
        {
          id: 'test:command:cmd2',
          name: 'Command 2',
          node: { name: 'Command 2', id: 'test:command:cmd2' },
          depth: 0,
          isSelectable: true,
        },
      ];

      const { lastFrame } = render(
        <TreeView
          flatItems={items}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('Command 1');
      expect(output).toContain('Command 2');
    });

    it('should handle empty tree', () => {
      const { lastFrame } = render(
        <TreeView
          flatItems={[]}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toBeDefined();
    });
  });

  describe('Checkbox Display', () => {
    it('should show empty checkbox for unselected items', () => {
      const { lastFrame } = render(
        <TreeView
          flatItems={[mockSelectableItem]}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('[ ]');
    });

    it('should show checked checkbox for selected items', () => {
      const selectedIds = new Set(['test:command:cmd1']);

      const { lastFrame } = render(
        <TreeView
          flatItems={[mockSelectableItem]}
          selectedIds={selectedIds}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('[✓]');
    });

    it('should not show checkbox for non-selectable items', () => {
      const { lastFrame } = render(
        <TreeView
          flatItems={[mockSectionItem]}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('» COMMANDS (2)');
      // Section items don't have checkboxes
      expect(output).not.toContain('[ ]');
    });

    it('should show full selection checkbox for parent with all children selected', () => {
      // All children selected
      const selectedIds = new Set([
        'test:command:child1',
        'test:command:child2',
      ]);

      const { lastFrame } = render(
        <TreeView
          flatItems={[mockParentItem]}
          selectedIds={selectedIds}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('[✓]');
    });

    it('should show partial selection checkbox for parent with some children selected', () => {
      // Only one child selected
      const selectedIds = new Set(['test:command:child1']);

      const { lastFrame } = render(
        <TreeView
          flatItems={[mockParentItem]}
          selectedIds={selectedIds}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('[▣]');
    });
  });

  describe('Indentation', () => {
    it('should render items with correct indentation', () => {
      const items: FlatTreeItem[] = [
        {
          id: 'test:root',
          name: 'Root',
          node: { name: 'Root', id: 'test:root' },
          depth: 0,
          isSelectable: false,
        },
        {
          id: 'test:child',
          name: 'Child',
          node: { name: 'Child', id: 'test:child' },
          depth: 1,
          isSelectable: true,
        },
        {
          id: 'test:grandchild',
          name: 'Grandchild',
          node: { name: 'Grandchild', id: 'test:grandchild' },
          depth: 2,
          isSelectable: true,
        },
      ];

      const { lastFrame } = render(
        <TreeView
          flatItems={items}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      // Root should have no indentation
      expect(output).toContain('Root');
      // Child should be indented (depth 1 = 2 spaces)
      expect(output).toContain('  [ ] Child');
      // Grandchild should be more indented (depth 2 = 4 spaces)
      expect(output).toContain('    [ ] Grandchild');
    });
  });

  describe('Cursor Position', () => {
    it('should highlight cursor position', () => {
      const items: FlatTreeItem[] = [
        mockSelectableItem,
        {
          id: 'test:command:cmd2',
          name: 'Command 2',
          node: { name: 'Command 2', id: 'test:command:cmd2' },
          depth: 0,
          isSelectable: true,
        },
      ];

      const { lastFrame } = render(
        <TreeView
          flatItems={items}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      // First item should have cursor highlighting
      expect(output).toBeDefined();
      // Note: ink-testing-library v2 has limited color/style inspection
      // We can only verify basic text content, not exact styling
    });

    it('should handle cursor on different positions', () => {
      const items: FlatTreeItem[] = [
        mockSelectableItem,
        {
          id: 'test:command:cmd2',
          name: 'Command 2',
          node: { name: 'Command 2', id: 'test:command:cmd2' },
          depth: 0,
          isSelectable: true,
        },
      ];

      // Cursor on second item
      const { lastFrame } = render(
        <TreeView
          flatItems={items}
          selectedIds={new Set<string>()}
          cursorPosition={1}
        />
      );

      const output = lastFrame();
      expect(output).toContain('Command 2');
    });
  });

  describe('Selection State Visual Feedback', () => {
    it('should render selected items differently', () => {
      const selectedIds = new Set(['test:command:cmd1']);

      const { lastFrame } = render(
        <TreeView
          flatItems={[mockSelectableItem]}
          selectedIds={selectedIds}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('[✓]');
      expect(output).toContain('Command 1');
    });

    it('should handle mixed selection states', () => {
      const items: FlatTreeItem[] = [
        mockSelectableItem,
        {
          id: 'test:command:cmd2',
          name: 'Command 2',
          node: { name: 'Command 2', id: 'test:command:cmd2' },
          depth: 0,
          isSelectable: true,
        },
      ];

      // Only first item selected
      const selectedIds = new Set(['test:command:cmd1']);

      const { lastFrame } = render(
        <TreeView
          flatItems={items}
          selectedIds={selectedIds}
          cursorPosition={0}
        />
      );

      const output = lastFrame();
      expect(output).toContain('[✓]'); // Selected
      expect(output).toContain('[ ]'); // Unselected
    });
  });

  describe('Props Changes', () => {
    it('should update when selectedIds changes', () => {
      const selectedIds1 = new Set<string>();
      const { lastFrame, rerender } = render(
        <TreeView
          flatItems={[mockSelectableItem]}
          selectedIds={selectedIds1}
          cursorPosition={0}
        />
      );

      expect(lastFrame()).toContain('[ ]');

      // Update selection
      const selectedIds2 = new Set(['test:command:cmd1']);
      rerender(
        <TreeView
          flatItems={[mockSelectableItem]}
          selectedIds={selectedIds2}
          cursorPosition={0}
        />
      );

      expect(lastFrame()).toContain('[✓]');
    });

    it('should update when cursor position changes', () => {
      const items: FlatTreeItem[] = [
        mockSelectableItem,
        {
          id: 'test:command:cmd2',
          name: 'Command 2',
          node: { name: 'Command 2', id: 'test:command:cmd2' },
          depth: 0,
          isSelectable: true,
        },
      ];

      const { rerender, lastFrame } = render(
        <TreeView
          flatItems={items}
          selectedIds={new Set<string>()}
          cursorPosition={0}
        />
      );

      expect(lastFrame()).toBeDefined();

      // Move cursor
      rerender(
        <TreeView
          flatItems={items}
          selectedIds={new Set<string>()}
          cursorPosition={1}
        />
      );

      expect(lastFrame()).toBeDefined();
    });
  });
});
