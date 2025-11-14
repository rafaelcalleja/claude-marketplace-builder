# Data Model: Ink TUI Component State

**Feature**: TUI Library Migration from Blessed to Ink
**Date**: 2025-11-13
**Purpose**: Define component state structure, data flow, and tree management for Ink-based TUI

## Overview

The Ink TUI uses React state management to track user interactions, selections, and navigation state across multiple plugin tabs. This document defines the state structure, data flow patterns, and algorithms for managing hierarchical tree selections.

## Component State Structure

### AppState (Root Component)

The top-level application state managed by the `App` component:

```typescript
interface AppState {
  // Core data
  registry: Registry;                    // Loaded from registry.json

  // Navigation state
  currentTabIndex: number;               // Active plugin tab (0-based)

  // Selection state
  selectedIds: Set<string>;              // Component IDs selected across all tabs

  // UI state
  isChangingTab: boolean;                // Guard flag during tab transitions
  exitRequested: boolean;                // True when user pressed Enter/q
}
```

**Initialization**:
```typescript
const [registry] = useState<Registry>(() => loadRegistry());
const [currentTabIndex, setCurrentTabIndex] = useState(0);
const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
const [isChangingTab, setIsChangingTab] = useState(false);
const [exitRequested, setExitRequested] = useState(false);
```

**State Transitions**:
- `currentTabIndex`: Changed by Tab/Shift+Tab keys
- `selectedIds`: Modified by Space key selection
- `isChangingTab`: Set to true during tab switch, false after render complete
- `exitRequested`: Set to true on Enter (save) or q (cancel)

### TreeState (TreeView Component)

State for managing tree navigation within a single tab:

```typescript
interface TreeState {
  // Flattened tree for rendering
  flatItems: FlatTreeItem[];            // Linearized tree with depth info

  // Navigation
  cursorPosition: number;               // Currently focused item (0-based)

  // Visibility (future expansion)
  collapsedNodes: Set<string>;          // IDs of collapsed parent nodes
}

interface FlatTreeItem {
  id: string;                           // Unique component ID
  name: string;                         // Display name
  node: TreeNode;                       // Original tree node reference
  depth: number;                        // Indentation level (0-based)
  isSelectable: boolean;                // False for section headers
}
```

**Derived State**:
```typescript
// Computed from plugin + TreeNode hierarchy
const flatItems = useMemo(() =>
  flattenTree(buildTreeData(currentPlugin)),
  [currentPlugin]
);

const [cursorPosition, setCursorPosition] = useState(0);
```

**Navigation Logic**:
- Up key: `cursorPosition = Math.max(0, cursorPosition - 1)`
- Down key: `cursorPosition = Math.min(flatItems.length - 1, cursorPosition + 1)`
- Tab key: Change tab, reset cursor to 0
- Cursor wraps at boundaries (optional)

### SelectionState (Utility Functions)

Not a component, but a set of pure functions for managing selections:

```typescript
interface SelectionManager {
  // Core operations
  toggle: (id: string, node: TreeNode, current: Set<string>) => Set<string>;

  // Query operations
  isFullySelected: (node: TreeNode, selected: Set<string>) => boolean;
  isPartiallySelected: (node: TreeNode, selected: Set<string>) => boolean;

  // Bulk operations
  selectAll: (node: TreeNode, current: Set<string>) => Set<string>;
  deselectAll: (node: TreeNode, current: Set<string>) => Set<string>;
}
```

**Selection Rules**:
1. **Leaf node toggle**: Add/remove ID from set
2. **Parent node toggle**:
   - If all children selected → deselect all descendants
   - If any children unselected → select all descendants
3. **Partial selection**: Parent shows partial indicator if some (but not all) descendants selected

## Data Flow

### 1. Initialization Flow

```
Application Start
    ↓
loadRegistry() from registry.json
    ↓
Initialize AppState (registry, currentTabIndex=0, selectedIds=empty)
    ↓
Build TreeNode for first plugin
    ↓
Flatten tree to FlatTreeItem[]
    ↓
Render App → PluginTabs → TreeView
```

### 2. Keyboard Navigation Flow

```
User presses Up/Down
    ↓
useInput() hook captures key
    ↓
Update cursorPosition state
    ↓
TreeView re-renders with new highlighted item
```

### 3. Selection Flow

```
User presses Space
    ↓
useInput() captures key
    ↓
Get current item from flatItems[cursorPosition]
    ↓
Call SelectionManager.toggle(id, node, selectedIds)
    ↓
Update selectedIds state (new Set instance)
    ↓
TreeView re-renders with updated checkboxes
```

### 4. Tab Navigation Flow

```
User presses Tab
    ↓
useInput() captures key
    ↓
Set isChangingTab = true (prevent concurrent tab switches)
    ↓
Calculate next tab index (with wrap-around)
    ↓
Update currentTabIndex state
    ↓
TreeView rebuilds with new plugin data
    ↓
Reset cursorPosition = 0
    ↓
Set isChangingTab = false
    ↓
Render completes (selectedIds preserved)
```

### 5. Confirmation Flow (Enter Key)

```
User presses Enter
    ↓
useInput() captures key
    ↓
Set exitRequested = true
    ↓
Filter selectedIds (remove section/root nodes)
    ↓
Call filterRegistry(registry, selectedIds)
    ↓
Call writeActiveConfig(filteredRegistry)
    ↓
Exit Ink app (useEffect cleanup runs)
```

### 6. Cancel Flow (q or Ctrl+C)

```
User presses q or Ctrl+C
    ↓
useInput() captures key / Ink handles signal
    ↓
Set exitRequested = true (or Ink triggers unmount)
    ↓
Skip config generation
    ↓
Exit Ink app (cleanup runs)
```

## Tree Structure and Algorithms

### TreeNode Hierarchy

Existing type from `src/lib/types.ts`:

```typescript
interface TreeNode {
  name: string;           // Display name
  id: string;             // Unique identifier: "plugin:type:path"
  children?: TreeNode[];  // Child nodes (undefined for leaves)
  extended?: boolean;     // Whether children are visible (always true for now)
}
```

**ID Format**:
- Root: `"pluginName:root"`
- Section: `"pluginName:section:commands"` (not selectable)
- Command: `"pluginName:command:path/to/command.md"`
- Agent: `"pluginName:agent:path/to/agent.md"`
- Skill: `"pluginName:skill:skillName"`
- Hook: `"hookUniqueId"` (from hook.id field)
- MCP: `"mcpUniqueId"` (from mcp.id field)

### Building TreeNode from Plugin

```typescript
function buildTreeData(plugin: Plugin): TreeNode {
  const children: TreeNode[] = [];

  // Commands section
  if (plugin.commands?.length) {
    children.push({
      name: `» COMMANDS (${plugin.commands.length})`,
      id: `${plugin.name}:section:commands`,
      children: plugin.commands.map(cmd => ({
        name: extractDisplayName(cmd),
        id: `${plugin.name}:command:${cmd}`,
      })),
      extended: true,
    });
  }

  // Agents section
  if (plugin.agents?.length) {
    children.push({
      name: `↠ AGENTS (${plugin.agents.length})`,
      id: `${plugin.name}:section:agents`,
      children: plugin.agents.map(agent => ({
        name: extractDisplayName(agent),
        id: `${plugin.name}:agent:${agent}`,
      })),
      extended: true,
    });
  }

  // Skills, Hooks, MCPs sections (similar pattern)
  // ...

  return {
    name: plugin.name.toUpperCase(),
    id: `${plugin.name}:root`,
    children,
    extended: true,
  };
}

function extractDisplayName(path: string): string {
  return path.split("/").pop()?.replace(/\.md$/, "") || path;
}
```

### Flattening Tree for Rendering

```typescript
function flattenTree(node: TreeNode, depth: number = 0): FlatTreeItem[] {
  const items: FlatTreeItem[] = [];

  // Add current node
  const isSelectable = !node.id.includes(":section:") && !node.id.endsWith(":root");
  items.push({
    id: node.id,
    name: node.name,
    node: node,
    depth: depth,
    isSelectable: isSelectable,
  });

  // Recursively add children if expanded
  if (node.children && node.extended) {
    for (const child of node.children) {
      items.push(...flattenTree(child, depth + 1));
    }
  }

  return items;
}
```

**Rendering Logic**:
```typescript
flatItems.map((item, index) => {
  const indent = "  ".repeat(item.depth);
  const checkbox = getCheckbox(item.id, item.node, selectedIds);
  const isCursor = index === cursorPosition;
  const style = isCursor ? { backgroundColor: 'blue' } : {};

  return (
    <Box key={item.id}>
      <Text color={isCursor ? 'white' : 'gray'} style={style}>
        {indent}{checkbox} {item.name}
      </Text>
    </Box>
  );
});
```

### Selection Algorithms

#### Get Checkbox State

```typescript
function getCheckbox(id: string, node: TreeNode, selected: Set<string>): string {
  // Section or root nodes (not selectable)
  if (id.includes(":section:") || id.endsWith(":root")) {
    return "";
  }

  // Leaf node
  if (!node.children || node.children.length === 0) {
    return selected.has(id) ? "[✓]" : "[ ]";
  }

  // Parent node - check descendant selection state
  const descendants = getAllDescendantIds(node);
  const selectedCount = descendants.filter(d => selected.has(d)).length;

  if (selectedCount === 0) {
    return "[ ]";  // None selected
  } else if (selectedCount === descendants.length) {
    return "[✓]";  // All selected
  } else {
    return "[▣]";  // Partial selection
  }
}
```

#### Get All Descendant IDs

```typescript
function getAllDescendantIds(node: TreeNode): string[] {
  const ids: string[] = [];

  if (!node.children) return ids;

  for (const child of node.children) {
    // Only include selectable leaf nodes
    if (!child.children || child.children.length === 0) {
      if (!child.id.includes(":section:") && !child.id.endsWith(":root")) {
        ids.push(child.id);
      }
    } else {
      // Recurse for parent nodes
      ids.push(...getAllDescendantIds(child));
    }
  }

  return ids;
}
```

#### Toggle Selection

```typescript
function toggleSelection(
  id: string,
  node: TreeNode,
  currentSelected: Set<string>
): Set<string> {
  const newSelected = new Set(currentSelected); // Immutable update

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
    // Parent node - check if all descendants are selected
    const allSelected = descendants.every(d => newSelected.has(d));

    if (allSelected) {
      // Deselect all descendants
      descendants.forEach(d => newSelected.delete(d));
    } else {
      // Select all descendants
      descendants.forEach(d => newSelected.add(d));
    }
  }

  return newSelected;
}
```

## State Persistence

**Across Tab Navigation**:
- `selectedIds` Set persists in App component state
- When user switches tabs, selections remain unchanged
- TreeView rebuilds with new plugin data but queries same selectedIds Set

**No File Persistence**:
- Selections are ephemeral (in-memory only)
- Only persisted when user presses Enter → writes active-config.json
- Closing/canceling loses all selections (expected behavior)

## Performance Considerations

### Memoization

```typescript
// Expensive tree operations should be memoized
const treeData = useMemo(
  () => buildTreeData(registry.plugins[currentTabIndex]),
  [registry, currentTabIndex]
);

const flatItems = useMemo(
  () => flattenTree(treeData),
  [treeData]
);
```

### Selection Set Performance

- Using `Set<string>` for O(1) lookup during rendering
- All selection operations create new Set (immutability for React)
- Typical registry: 3-10 plugins, 50-200 components → Set size < 200

### Rendering Optimization

```typescript
// Only re-render when relevant state changes
const TreeView = React.memo(({
  flatItems,
  selectedIds,
  cursorPosition,
  onSelect,
  onNavigate
}: TreeViewProps) => {
  // Component implementation
}, (prevProps, nextProps) => {
  // Custom comparison for Set equality
  return (
    prevProps.flatItems === nextProps.flatItems &&
    prevProps.cursorPosition === nextProps.cursorPosition &&
    setsEqual(prevProps.selectedIds, nextProps.selectedIds)
  );
});
```

## Edge Cases

### Empty Registry
- No plugins: Show error message, don't render tree
- Plugin with no components: Show empty tree with message

### Invalid IDs
- Filter out `:section:` and `:root` IDs before calling filterRegistry()
- Handle missing IDs gracefully (skip instead of error)

### Concurrent Tab Switches
- `isChangingTab` guard prevents overlapping tab transitions
- Keyboard input ignored while flag is true

### Terminal Resize
- Ink handles automatically with flexbox layout
- No special state management needed

## Migration Notes

### Changes from Blessed Implementation

1. **State Management**: Imperative (`selected` Set mutated directly) → React state (immutable updates)
2. **Event Handling**: Blessed event listeners → useInput() hook
3. **Rendering**: Direct terminal manipulation → React component tree
4. **Cleanup**: Manual cleanup functions → useEffect cleanup + Ink auto-cleanup

### Preserved Behaviors

- ID format and structure unchanged
- Selection algorithm logic unchanged (copied from blessed)
- Tree flattening logic unchanged (adapted to return typed array)
- Keyboard shortcuts unchanged (same keys trigger same state transitions)

## Related Files

- **Type Definitions**: `src/lib/types.ts` (Registry, Plugin, TreeNode)
- **Registry Operations**: `src/lib/registry.ts` (filterRegistry, writeActiveConfig)
- **Component Contracts**: `contracts/` (detailed component props)
- **Blessed Reference**: `src/select-blessed-v3.ts` (original implementation)
