# Contract: Selection State Management

**Module**: `lib/selection-manager.ts` (utility functions)
**Purpose**: Manage component selection state with parent/child bulk operations
**Used by**: `App` component, `TreeView` component

## Interface

```typescript
/**
 * Selection state management utilities
 * All functions are pure - return new Set instances
 */
export interface SelectionManager {
  // Core operations
  toggleSelection: (
    id: string,
    node: TreeNode,
    currentSelected: Set<string>
  ) => Set<string>;

  // Query operations
  isFullySelected: (node: TreeNode, selected: Set<string>) => boolean;
  isPartiallySelected: (node: TreeNode, selected: Set<string>) => boolean;

  // Bulk operations
  selectAll: (node: TreeNode, currentSelected: Set<string>) => Set<string>;
  deselectAll: (node: TreeNode, currentSelected: Set<string>) => Set<string>;

  // Utility operations
  getAllDescendantIds: (node: TreeNode) => string[];
  filterSelectableIds: (ids: Set<string>) => Set<string>;
}
```

## Core Functions

### toggleSelection

**Purpose**: Toggle selection state for a node (leaf or parent with children)

**Signature**:
```typescript
function toggleSelection(
  id: string,
  node: TreeNode,
  currentSelected: Set<string>
): Set<string>
```

**Algorithm**:
```typescript
function toggleSelection(
  id: string,
  node: TreeNode,
  currentSelected: Set<string>
): Set<string> {
  // Create new Set for immutability
  const newSelected = new Set(currentSelected);

  // Get all selectable descendants
  const descendants = getAllDescendantIds(node);

  if (descendants.length === 0) {
    // Leaf node - simple toggle
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
  } else {
    // Parent node - bulk toggle based on current state
    const allSelected = descendants.every(d => newSelected.has(d));

    if (allSelected) {
      // All selected → deselect all
      descendants.forEach(d => newSelected.delete(d));
    } else {
      // Some/none selected → select all
      descendants.forEach(d => newSelected.add(d));
    }
  }

  return newSelected;
}
```

**Examples**:
```typescript
// Leaf node toggle
const selected = new Set(['plugin:command:cmd1']);
const result = toggleSelection('plugin:command:cmd2', leafNode, selected);
// result = Set(['plugin:command:cmd1', 'plugin:command:cmd2'])

// Parent node with no children selected → select all
const selected = new Set();
const result = toggleSelection('plugin:section:commands', parentNode, selected);
// result = Set(['plugin:command:cmd1', 'plugin:command:cmd2', 'plugin:command:cmd3'])

// Parent node with all children selected → deselect all
const selected = new Set(['plugin:command:cmd1', 'plugin:command:cmd2']);
const result = toggleSelection('plugin:section:commands', parentNode, selected);
// result = Set([])  // All deselected
```

### isFullySelected

**Purpose**: Check if all descendants of a node are selected

**Signature**:
```typescript
function isFullySelected(node: TreeNode, selected: Set<string>): boolean
```

**Algorithm**:
```typescript
function isFullySelected(node: TreeNode, selected: Set<string>): boolean {
  const descendants = getAllDescendantIds(node);

  // No descendants = leaf node = check self
  if (descendants.length === 0) {
    return selected.has(node.id);
  }

  // Check if all descendants are selected
  return descendants.every(id => selected.has(id));
}
```

**Usage**:
```typescript
// Determine checkbox state
const checkbox = isFullySelected(node, selectedIds) ? '[✓]' : '[ ]';
```

### isPartiallySelected

**Purpose**: Check if some (but not all) descendants are selected

**Signature**:
```typescript
function isPartiallySelected(node: TreeNode, selected: Set<string>): boolean
```

**Algorithm**:
```typescript
function isPartiallySelected(node: TreeNode, selected: Set<string>): boolean {
  const descendants = getAllDescendantIds(node);

  // No descendants = leaf node = no partial state possible
  if (descendants.length === 0) {
    return false;
  }

  const selectedCount = descendants.filter(id => selected.has(id)).length;

  // Partial = some selected but not all
  return selectedCount > 0 && selectedCount < descendants.length;
}
```

**Usage**:
```typescript
// Three-state checkbox
let checkbox;
if (isFullySelected(node, selectedIds)) {
  checkbox = '[✓]';  // All selected
} else if (isPartiallySelected(node, selectedIds)) {
  checkbox = '[▣]';  // Some selected
} else {
  checkbox = '[ ]';  // None selected
}
```

## Utility Functions

### getAllDescendantIds

**Purpose**: Recursively collect all selectable leaf node IDs

**Signature**:
```typescript
function getAllDescendantIds(node: TreeNode): string[]
```

**Algorithm**:
```typescript
function getAllDescendantIds(node: TreeNode): string[] {
  const ids: string[] = [];

  if (!node.children || node.children.length === 0) {
    // Leaf node - return empty (not self, as this is for parent operations)
    return ids;
  }

  for (const child of node.children) {
    if (!child.children || child.children.length === 0) {
      // Leaf child - add if selectable
      if (!child.id.includes(':section:') && !child.id.endsWith(':root')) {
        ids.push(child.id);
      }
    } else {
      // Parent child - recurse
      ids.push(...getAllDescendantIds(child));
    }
  }

  return ids;
}
```

**Examples**:
```typescript
// Plugin structure:
// plugin:root
//   ├─ plugin:section:commands
//   │   ├─ plugin:command:cmd1
//   │   └─ plugin:command:cmd2
//   └─ plugin:section:agents
//       └─ plugin:agent:agent1

getAllDescendantIds(rootNode);
// ['plugin:command:cmd1', 'plugin:command:cmd2', 'plugin:agent:agent1']

getAllDescendantIds(commandsSection);
// ['plugin:command:cmd1', 'plugin:command:cmd2']

getAllDescendantIds(leafNode);
// []
```

### filterSelectableIds

**Purpose**: Remove non-selectable IDs (sections, roots) from a Set

**Signature**:
```typescript
function filterSelectableIds(ids: Set<string>): Set<string>
```

**Algorithm**:
```typescript
function filterSelectableIds(ids: Set<string>): Set<string> {
  const filtered = new Set<string>();

  for (const id of ids) {
    // Exclude section headers and root nodes
    if (!id.includes(':section:') && !id.endsWith(':root')) {
      filtered.add(id);
    }
  }

  return filtered;
}
```

**Usage**:
```typescript
// Before writing config
const selectedItems = filterSelectableIds(selectedIds);
const filteredRegistry = filterRegistry(registry, selectedItems);
```

## Bulk Operations

### selectAll

**Purpose**: Select all descendants of a node

**Signature**:
```typescript
function selectAll(node: TreeNode, currentSelected: Set<string>): Set<string>
```

**Algorithm**:
```typescript
function selectAll(node: TreeNode, currentSelected: Set<string>): Set<string> {
  const newSelected = new Set(currentSelected);
  const descendants = getAllDescendantIds(node);

  descendants.forEach(id => newSelected.add(id));

  return newSelected;
}
```

### deselectAll

**Purpose**: Deselect all descendants of a node

**Signature**:
```typescript
function deselectAll(node: TreeNode, currentSelected: Set<string>): Set<string>
```

**Algorithm**:
```typescript
function deselectAll(node: TreeNode, currentSelected: Set<string>): Set<string> {
  const newSelected = new Set(currentSelected);
  const descendants = getAllDescendantIds(node);

  descendants.forEach(id => newSelected.delete(id));

  return newSelected;
}
```

## Immutability Guarantees

**All functions return new Set instances**:
```typescript
const original = new Set(['id1', 'id2']);
const modified = toggleSelection('id3', node, original);

console.log(original);  // Set(['id1', 'id2']) - unchanged
console.log(modified);  // Set(['id1', 'id2', 'id3']) - new instance
```

**Why immutability matters**:
- React state updates require new object references
- Enables React.memo and memoization optimizations
- Prevents accidental state mutations
- Simplifies debugging and testing

## Performance Characteristics

### Time Complexity

| Operation | Complexity | Notes |
|-----------|------------|-------|
| `toggleSelection` | O(n) | n = number of descendants |
| `isFullySelected` | O(n) | n = number of descendants |
| `isPartiallySelected` | O(n) | n = number of descendants |
| `getAllDescendantIds` | O(n) | n = total nodes in subtree |
| `filterSelectableIds` | O(m) | m = size of input Set |

### Space Complexity

All operations: O(m) where m is the size of the resulting Set

### Optimization Considerations

**Memoization** (optional future optimization):
```typescript
// Cache descendant IDs per node
const descendantCache = new WeakMap<TreeNode, string[]>();

function getAllDescendantIds(node: TreeNode): string[] {
  if (descendantCache.has(node)) {
    return descendantCache.get(node)!;
  }

  const ids = computeDescendantIds(node);
  descendantCache.set(node, ids);
  return ids;
}
```

**Note**: Only beneficial for very large trees (>1000 nodes). Current scope (50-200 components) doesn't warrant this complexity.

## Testing

### Unit Tests

```typescript
describe('SelectionManager', () => {
  describe('toggleSelection', () => {
    it('toggles leaf node on', () => {
      const selected = new Set();
      const result = toggleSelection('plugin:command:cmd1', leafNode, selected);

      expect(result.has('plugin:command:cmd1')).toBe(true);
      expect(selected.size).toBe(0);  // Original unchanged
    });

    it('toggles leaf node off', () => {
      const selected = new Set(['plugin:command:cmd1']);
      const result = toggleSelection('plugin:command:cmd1', leafNode, selected);

      expect(result.has('plugin:command:cmd1')).toBe(false);
    });

    it('selects all children when parent toggled from empty', () => {
      const selected = new Set();
      const result = toggleSelection('plugin:section:commands', parentNode, selected);

      expect(result.has('plugin:command:cmd1')).toBe(true);
      expect(result.has('plugin:command:cmd2')).toBe(true);
      expect(result.size).toBe(2);
    });

    it('deselects all children when parent toggled from full', () => {
      const selected = new Set(['plugin:command:cmd1', 'plugin:command:cmd2']);
      const result = toggleSelection('plugin:section:commands', parentNode, selected);

      expect(result.size).toBe(0);
    });

    it('selects all children when parent toggled from partial', () => {
      const selected = new Set(['plugin:command:cmd1']);
      const result = toggleSelection('plugin:section:commands', parentNode, selected);

      expect(result.has('plugin:command:cmd1')).toBe(true);
      expect(result.has('plugin:command:cmd2')).toBe(true);
    });
  });

  describe('isFullySelected', () => {
    it('returns true for selected leaf', () => {
      const selected = new Set(['plugin:command:cmd1']);
      expect(isFullySelected(leafNode, selected)).toBe(true);
    });

    it('returns false for unselected leaf', () => {
      const selected = new Set();
      expect(isFullySelected(leafNode, selected)).toBe(false);
    });

    it('returns true when all children selected', () => {
      const selected = new Set(['plugin:command:cmd1', 'plugin:command:cmd2']);
      expect(isFullySelected(parentNode, selected)).toBe(true);
    });

    it('returns false when some children unselected', () => {
      const selected = new Set(['plugin:command:cmd1']);
      expect(isFullySelected(parentNode, selected)).toBe(false);
    });
  });

  describe('isPartiallySelected', () => {
    it('returns false for leaf nodes', () => {
      const selected = new Set(['plugin:command:cmd1']);
      expect(isPartiallySelected(leafNode, selected)).toBe(false);
    });

    it('returns true when some children selected', () => {
      const selected = new Set(['plugin:command:cmd1']);
      expect(isPartiallySelected(parentNode, selected)).toBe(true);
    });

    it('returns false when all children selected', () => {
      const selected = new Set(['plugin:command:cmd1', 'plugin:command:cmd2']);
      expect(isPartiallySelected(parentNode, selected)).toBe(false);
    });

    it('returns false when no children selected', () => {
      const selected = new Set();
      expect(isPartiallySelected(parentNode, selected)).toBe(false);
    });
  });

  describe('getAllDescendantIds', () => {
    it('returns empty array for leaf nodes', () => {
      expect(getAllDescendantIds(leafNode)).toEqual([]);
    });

    it('returns immediate children for parent', () => {
      const ids = getAllDescendantIds(parentNode);
      expect(ids).toContain('plugin:command:cmd1');
      expect(ids).toContain('plugin:command:cmd2');
      expect(ids.length).toBe(2);
    });

    it('excludes section headers from results', () => {
      const ids = getAllDescendantIds(rootNode);
      expect(ids.every(id => !id.includes(':section:'))).toBe(true);
    });

    it('recursively collects nested descendants', () => {
      // Root with sections containing commands
      const ids = getAllDescendantIds(rootNode);
      expect(ids).toContain('plugin:command:cmd1');
      expect(ids).toContain('plugin:agent:agent1');
    });
  });

  describe('filterSelectableIds', () => {
    it('removes section and root IDs', () => {
      const ids = new Set([
        'plugin:root',
        'plugin:section:commands',
        'plugin:command:cmd1',
        'plugin:agent:agent1',
      ]);

      const filtered = filterSelectableIds(ids);

      expect(filtered.has('plugin:root')).toBe(false);
      expect(filtered.has('plugin:section:commands')).toBe(false);
      expect(filtered.has('plugin:command:cmd1')).toBe(true);
      expect(filtered.has('plugin:agent:agent1')).toBe(true);
    });

    it('returns new Set instance', () => {
      const original = new Set(['id1']);
      const filtered = filterSelectableIds(original);

      expect(filtered).not.toBe(original);
    });
  });
});
```

## Migration Notes

### From Blessed Implementation

**Blessed Code** (mutable Set):
```javascript
// Direct mutation
if (selected.has(id)) {
  selected.delete(id);
} else {
  selected.add(id);
}

// Refresh UI manually
switchToTab(currentTabIndex, cursorPosition);
```

**Ink Code** (immutable):
```typescript
// Return new Set
const newSelected = toggleSelection(id, node, selectedIds);
setSelectedIds(newSelected);

// React handles UI update automatically
```

**Key Difference**: Immutability + declarative rendering vs mutable state + imperative refresh

## Dependencies

**Internal**:
- `TreeNode` type from `lib/types.ts`

**External**: None (pure functions, no dependencies)

## Export

```typescript
// lib/selection-manager.ts
export {
  toggleSelection,
  isFullySelected,
  isPartiallySelected,
  getAllDescendantIds,
  filterSelectableIds,
  selectAll,
  deselectAll,
};
```
