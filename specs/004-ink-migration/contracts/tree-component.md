# Contract: TreeView Component

**Component**: `TreeView.tsx`
**Purpose**: Render hierarchical tree structure with keyboard navigation and selection
**Parent**: `App` component

## Props Interface

```typescript
interface TreeViewProps {
  // Data
  flatItems: FlatTreeItem[];           // Pre-flattened tree items with depth
  selectedIds: Set<string>;            // Currently selected component IDs

  // Navigation state
  cursorPosition: number;              // Index of currently focused item

  // Event handlers
  onSelect: (id: string, node: TreeNode) => void;     // Space key pressed
  onNavigate: (direction: 'up' | 'down') => void;    // Arrow key pressed
}

interface FlatTreeItem {
  id: string;                          // Unique component ID
  name: string;                        // Display name
  node: TreeNode;                      // Original tree node for selection logic
  depth: number;                       // Indentation level (0 = root)
  isSelectable: boolean;               // False for section headers
}
```

## Responsibilities

1. **Render Tree Items**:
   - Map `flatItems` to visual representation
   - Apply indentation based on `depth`
   - Show checkbox with selection state
   - Highlight current cursor position

2. **Handle Keyboard Input**:
   - Up/Down arrows: Call `onNavigate(direction)`
   - Space: Call `onSelect(id, node)` for current item
   - Ignore input during tab transitions

3. **Visual Feedback**:
   - Cursor highlight (blue background + white text)
   - Selection indicators: `[ ]`, `[✓]`, `[▣]`
   - Color coding: Green for selected, yellow for partial, gray for unselected

## Keyboard Bindings

| Key | Action | Handler |
|-----|--------|---------|
| ↑ (Up Arrow) | Move cursor up | `onNavigate('up')` |
| ↓ (Down Arrow) | Move cursor down | `onNavigate('down')` |
| Space | Toggle selection | `onSelect(currentId, currentNode)` |
| Enter | *Handled by parent* | N/A |
| q | *Handled by parent* | N/A |
| Tab | *Handled by parent* | N/A |

## Rendering Logic

### Checkbox State Determination

```typescript
function getCheckboxSymbol(item: FlatTreeItem, selectedIds: Set<string>): string {
  // Section headers have no checkbox
  if (!item.isSelectable) {
    return "";
  }

  // Leaf node - simple check
  if (!item.node.children || item.node.children.length === 0) {
    return selectedIds.has(item.id) ? "[✓]" : "[ ]";
  }

  // Parent node - check descendants
  const descendants = getAllDescendantIds(item.node);
  const selectedCount = descendants.filter(id => selectedIds.has(id)).length;

  if (selectedCount === 0) return "[ ]";
  if (selectedCount === descendants.length) return "[✓]";
  return "[▣]";  // Partial selection
}
```

### Item Styling

```typescript
function getItemStyle(index: number, cursorPosition: number, isSelected: boolean) {
  const isCursor = index === cursorPosition;

  return {
    backgroundColor: isCursor ? 'blue' : undefined,
    color: isCursor ? 'white' : (isSelected ? 'green' : 'gray'),
    bold: isCursor || isSelected,
  };
}
```

### Layout Structure

```jsx
<Box flexDirection="column" width="100%" height="100%">
  {flatItems.map((item, index) => {
    const indent = "  ".repeat(item.depth);
    const checkbox = getCheckboxSymbol(item, selectedIds);
    const style = getItemStyle(index, cursorPosition, selectedIds.has(item.id));

    return (
      <Box key={item.id}>
        <Text {...style}>
          {indent}{checkbox} {item.name}
        </Text>
      </Box>
    );
  })}
</Box>
```

## State Management

**Internal State**: None (fully controlled component)

**Props Dependencies**:
- Re-renders when `flatItems`, `selectedIds`, or `cursorPosition` change
- Should use `React.memo` with custom comparison for `selectedIds` Set

## Performance

**Optimization Strategy**:
```typescript
export const TreeView = React.memo((props: TreeViewProps) => {
  // Component implementation
}, (prev, next) => {
  // Custom equality check for Set
  if (prev.cursorPosition !== next.cursorPosition) return false;
  if (prev.flatItems !== next.flatItems) return false;
  if (prev.selectedIds.size !== next.selectedIds.size) return false;

  // Deep Set comparison (necessary for correct updates)
  for (const id of next.selectedIds) {
    if (!prev.selectedIds.has(id)) return false;
  }

  return true;
});
```

**Expected Performance**:
- Render time: <50ms for 100 items
- Navigation response: <100ms per keystroke
- No visible lag during cursor movement

## Edge Cases

### Empty Tree
```jsx
{flatItems.length === 0 && (
  <Text color="yellow">No components available in this plugin</Text>
)}
```

### Cursor Bounds
- Cursor navigation clamped: `Math.max(0, Math.min(flatItems.length - 1, newPosition))`
- No wrap-around at boundaries

### Non-Selectable Items
- Section headers (`item.isSelectable === false`) still navigable
- Space key on section header selects all children (via `onSelect` with parent node)

### Rapid Input
- Ink's useInput handles debouncing automatically
- Guard flag (`isChangingTab`) prevents input during transitions

## Testing

### Unit Tests
```typescript
describe('TreeView', () => {
  it('renders all flat items', () => {
    const { lastFrame } = render(
      <TreeView
        flatItems={mockFlatItems}
        selectedIds={new Set()}
        cursorPosition={0}
        onSelect={jest.fn()}
        onNavigate={jest.fn()}
      />
    );

    expect(lastFrame()).toContain('COMMANDS (3)');
    expect(lastFrame()).toContain('[ ] command-1');
  });

  it('highlights cursor position', () => {
    const { lastFrame } = render(
      <TreeView {...props} cursorPosition={2} />
    );

    // Check for highlight (implementation-dependent visual marker)
    expect(lastFrame()).toMatch(/highlighted.*item-2/);
  });

  it('shows checkbox states', () => {
    const selected = new Set(['plugin:command:cmd1']);
    const { lastFrame } = render(
      <TreeView {...props} selectedIds={selected} />
    );

    expect(lastFrame()).toContain('[✓] cmd1');
    expect(lastFrame()).toContain('[ ] cmd2');
  });

  it('calls onNavigate on arrow keys', () => {
    const onNavigate = jest.fn();
    const { stdin } = render(
      <TreeView {...props} onNavigate={onNavigate} />
    );

    stdin.write('\x1B[A');  // Up arrow escape code
    expect(onNavigate).toHaveBeenCalledWith('up');

    stdin.write('\x1B[B');  // Down arrow escape code
    expect(onNavigate).toHaveBeenCalledWith('down');
  });

  it('calls onSelect on space key', () => {
    const onSelect = jest.fn();
    const { stdin } = render(
      <TreeView {...props} onSelect={onSelect} cursorPosition={0} />
    );

    stdin.write(' ');  // Space key
    expect(onSelect).toHaveBeenCalledWith(
      flatItems[0].id,
      flatItems[0].node
    );
  });
});
```

### Integration Tests
- Navigation across full tree (100+ items)
- Selection state updates reflected in checkboxes
- Parent/child bulk selection behavior
- Cursor bounds at tree top/bottom

## Dependencies

**Ink Components**:
- `Box`: Layout container
- `Text`: Text rendering with styling

**Ink Hooks**:
- `useInput`: Keyboard event handling

**Internal Utilities**:
- `getAllDescendantIds()`: From `lib/tree-utils.ts`
- `TreeNode` type: From `lib/types.ts`

## Migration Notes

### From Blessed Implementation

**Blessed Code (event-driven)**:
```javascript
currentTree.on('select', (_item, index) => {
  const selectedItem = flatItems[index];
  toggleSelection(selectedItem.id);
  switchToTab(currentTabIndex, index);  // Refresh
});

screen.key(['space'], () => {
  currentTree.emit('select', currentTree.items[selectedIndex], selectedIndex);
});
```

**Ink Code (declarative)**:
```typescript
useInput((input, key) => {
  if (key.upArrow) onNavigate('up');
  if (key.downArrow) onNavigate('down');
  if (input === ' ') {
    const item = flatItems[cursorPosition];
    onSelect(item.id, item.node);
  }
});
```

**Key Differences**:
- No manual refresh needed (React handles)
- State lifted to parent (App component)
- Separation of concerns (rendering vs logic)

## Example Usage

```tsx
import { TreeView } from './components/TreeView';

function App() {
  const [cursorPosition, setCursorPosition] = useState(0);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const handleNavigate = (direction: 'up' | 'down') => {
    setCursorPosition(prev =>
      direction === 'up'
        ? Math.max(0, prev - 1)
        : Math.min(flatItems.length - 1, prev + 1)
    );
  };

  const handleSelect = (id: string, node: TreeNode) => {
    setSelectedIds(prev => toggleSelection(id, node, prev));
  };

  return (
    <TreeView
      flatItems={flatItems}
      selectedIds={selectedIds}
      cursorPosition={cursorPosition}
      onNavigate={handleNavigate}
      onSelect={handleSelect}
    />
  );
}
```
