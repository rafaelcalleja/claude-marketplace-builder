# Contract: PluginTabs Component

**Component**: `PluginTabs.tsx`
**Purpose**: Display and navigate between plugin tabs
**Parent**: `App` component

## Props Interface

```typescript
interface PluginTabsProps {
  // Data
  plugins: Plugin[];                   // List of plugins from registry

  // State
  activeTab: number;                   // Currently selected tab index (0-based)

  // Event handlers
  onTabChange: (index: number) => void;  // Tab switch requested
}
```

## Responsibilities

1. **Render Tab Bar**:
   - Show tab for each plugin in `plugins` array
   - Highlight active tab
   - Display plugin name in each tab
   - Center tab bar horizontally

2. **Handle Tab Navigation**:
   - Tab key: Switch to next plugin (wrap to first)
   - Shift+Tab: Switch to previous plugin (wrap to last)
   - Call `onTabChange(newIndex)` on tab switch

3. **Visual Feedback**:
   - Active tab: Blue background, white text, bold
   - Inactive tabs: Black background, white text, normal weight
   - Hover effect: Not applicable (keyboard-only navigation)

## Keyboard Bindings

| Key | Action | Handler |
|-----|--------|---------|
| Tab | Next tab (wrap) | `onTabChange((activeTab + 1) % plugins.length)` |
| Shift+Tab | Previous tab (wrap) | `onTabChange((activeTab - 1 + plugins.length) % plugins.length)` |

## Rendering Logic

### Tab Layout

```jsx
<Box
  flexDirection="row"
  justifyContent="center"
  width="100%"
  height={3}
  marginBottom={1}
>
  {plugins.map((plugin, index) => {
    const isActive = index === activeTab;

    return (
      <Box
        key={plugin.name}
        paddingX={2}
        paddingY={1}
        marginX={1}
        borderStyle="single"
        borderColor={isActive ? 'blue' : 'gray'}
      >
        <Text
          color={isActive ? 'white' : 'gray'}
          backgroundColor={isActive ? 'blue' : undefined}
          bold={isActive}
        >
          {plugin.name}
        </Text>
      </Box>
    );
  })}
</Box>
```

### Tab Wrapping Logic

```typescript
function getNextTabIndex(current: number, direction: 'next' | 'prev', total: number): number {
  if (direction === 'next') {
    return (current + 1) % total;
  } else {
    return (current - 1 + total) % total;
  }
}
```

## State Management

**Internal State**: None (fully controlled component)

**Props Dependencies**:
- Re-renders when `activeTab` or `plugins` change
- Can use `React.memo` for optimization (plugins array stable after init)

## Performance

**Optimization Strategy**:
```typescript
export const PluginTabs = React.memo(({ plugins, activeTab, onTabChange }: PluginTabsProps) => {
  // Component implementation
}, (prev, next) => {
  return prev.activeTab === next.activeTab && prev.plugins === next.plugins;
});
```

**Expected Performance**:
- Render time: <10ms (fixed 3-10 tabs typically)
- Tab switch latency: <50ms

## Edge Cases

### Single Plugin
- Still render tab bar (single tab shown)
- Tab/Shift+Tab have no effect (or wrap to same tab)

```jsx
{plugins.length === 1 && (
  <Box justifyContent="center">
    <Text color="yellow">Single plugin - no tab navigation needed</Text>
  </Box>
)}
```

### No Plugins
- Should not reach this component (handled by App error state)
- Fallback: Render empty box

```jsx
{plugins.length === 0 && (
  <Box justifyContent="center">
    <Text color="red">No plugins available</Text>
  </Box>
)}
```

### Rapid Tab Switching
- `isChangingTab` guard in parent prevents concurrent switches
- Input ignored while guard is true

## Testing

### Unit Tests

```typescript
describe('PluginTabs', () => {
  const mockPlugins = [
    { name: 'plugin-a', source: 'local', commands: [] },
    { name: 'plugin-b', source: 'local', commands: [] },
    { name: 'plugin-c', source: 'local', commands: [] },
  ];

  it('renders all plugin tabs', () => {
    const { lastFrame } = render(
      <PluginTabs
        plugins={mockPlugins}
        activeTab={0}
        onTabChange={jest.fn()}
      />
    );

    expect(lastFrame()).toContain('plugin-a');
    expect(lastFrame()).toContain('plugin-b');
    expect(lastFrame()).toContain('plugin-c');
  });

  it('highlights active tab', () => {
    const { lastFrame } = render(
      <PluginTabs plugins={mockPlugins} activeTab={1} onTabChange={jest.fn()} />
    );

    // Check visual indicator for active tab (implementation-dependent)
    expect(lastFrame()).toMatch(/\[.*plugin-b.*\]/);  // Bracketed or highlighted
  });

  it('calls onTabChange on Tab key', () => {
    const onTabChange = jest.fn();
    const { stdin } = render(
      <PluginTabs plugins={mockPlugins} activeTab={0} onTabChange={onTabChange} />
    );

    stdin.write('\t');  // Tab key
    expect(onTabChange).toHaveBeenCalledWith(1);
  });

  it('wraps to first tab from last', () => {
    const onTabChange = jest.fn();
    const { stdin } = render(
      <PluginTabs plugins={mockPlugins} activeTab={2} onTabChange={onTabChange} />
    );

    stdin.write('\t');  // Tab key
    expect(onTabChange).toHaveBeenCalledWith(0);  // Wrap around
  });

  it('calls onTabChange on Shift+Tab', () => {
    const onTabChange = jest.fn();
    const { stdin } = render(
      <PluginTabs plugins={mockPlugins} activeTab={1} onTabChange={onTabChange} />
    );

    stdin.write('\x1B[Z');  // Shift+Tab escape code
    expect(onTabChange).toHaveBeenCalledWith(0);
  });

  it('wraps to last tab from first on Shift+Tab', () => {
    const onTabChange = jest.fn();
    const { stdin } = render(
      <PluginTabs plugins={mockPlugins} activeTab={0} onTabChange={onTabChange} />
    );

    stdin.write('\x1B[Z');  // Shift+Tab
    expect(onTabChange).toHaveBeenCalledWith(2);  // Wrap to last
  });
});
```

### Integration Tests
- Tab navigation preserves selections
- Tab switch triggers tree rebuild
- Cursor resets to 0 on tab change

## Dependencies

**Ink Components**:
- `Box`: Layout container
- `Text`: Text rendering with styling

**Ink Hooks**:
- `useInput`: Keyboard event handling

**Internal Types**:
- `Plugin`: From `lib/types.ts`

## Migration Notes

### From Blessed Implementation

**Blessed Code**:
```javascript
const tabBar = blessed.listbar({
  style: {
    selected: { bg: 'blue', fg: 'white', bold: true },
    item: { bg: 'black', fg: 'white' },
  },
  commands: registry.plugins.reduce((acc, plugin, idx) => {
    acc[plugin.name] = {
      keys: [],
      callback: () => switchToTab(idx),
    };
    return acc;
  }, {}),
});

screen.key(['tab'], () => {
  currentTabIndex = (currentTabIndex + 1) % registry.plugins.length;
  switchToTab(currentTabIndex);
});
```

**Ink Code**:
```typescript
useInput((input, key) => {
  if (key.tab && !key.shift) {
    onTabChange((activeTab + 1) % plugins.length);
  }
  if (key.tab && key.shift) {
    onTabChange((activeTab - 1 + plugins.length) % plugins.length);
  }
});

// Render tabs
plugins.map((plugin, index) => (
  <TabButton key={plugin.name} active={index === activeTab}>
    {plugin.name}
  </TabButton>
));
```

**Key Differences**:
- Blessed listbar widget → Custom component with flexbox
- Blessed callbacks → React state updates via onTabChange
- Declarative styling vs imperative style object

## Accessibility Considerations

**Visual Indicators**:
- Active tab: Bold + blue background (clear contrast)
- Inactive tabs: Gray text (visually distinct)
- Borders: Single-line box around each tab

**Keyboard Navigation**:
- Standard Tab/Shift+Tab conventions
- No mouse interaction (TUI limitation)

## Example Usage

```tsx
import { PluginTabs } from './components/PluginTabs';

function App() {
  const [currentTabIndex, setCurrentTabIndex] = useState(0);
  const [isChangingTab, setIsChangingTab] = useState(false);

  const handleTabChange = (index: number) => {
    if (isChangingTab) return;  // Guard

    setIsChangingTab(true);
    setCurrentTabIndex(index);

    // Reset tree state after tab change
    setCursorPosition(0);

    setIsChangingTab(false);
  };

  return (
    <Box flexDirection="column">
      <PluginTabs
        plugins={registry.plugins}
        activeTab={currentTabIndex}
        onTabChange={handleTabChange}
      />

      <TreeView
        flatItems={flattenTree(registry.plugins[currentTabIndex])}
        selectedIds={selectedIds}
        cursorPosition={cursorPosition}
        onSelect={handleSelect}
        onNavigate={handleNavigate}
      />
    </Box>
  );
}
```

## Visual Mockup

```text
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│  plugin-a   │  │  plugin-b   │  │  plugin-c   │  ← Active: plugin-b (blue bg)
└─────────────┘  └─────────────┘  └─────────────┘
```

## Future Enhancements

**Out of Scope for Initial Migration**:
- Mouse click on tabs (Ink supports but not in blessed parity)
- Tab close buttons (not in original design)
- Scrollable tab bar (limited to terminal width)
- Tab reordering (not needed)
