# Quickstart Guide: Ink TUI Development

**Feature**: TUI Library Migration from Blessed to Ink
**Date**: 2025-11-13
**Audience**: Developers working on the Ink-based TUI implementation

## Overview

This guide provides setup instructions, development workflows, testing strategies, and debugging tips for working with the new Ink-based TUI.

## Prerequisites

- Node.js 18+ installed
- TypeScript 5.9+ (already in project)
- Familiarity with React hooks and component patterns
- Basic understanding of terminal escape codes (helpful but not required)

## Setup

### 1. Install Dependencies

Ink and React are already installed. To add testing utilities:

```bash
npm install --save-dev ink-testing-library @testing-library/react
```

### 2. TypeScript Configuration

Verify `tsconfig.json` includes JSX support:

```json
{
  "compilerOptions": {
    "jsx": "react",
    "esModuleInterop": true,
    "target": "ES2022",
    "module": "CommonJS"
  },
  "include": ["src/**/*"],
  "exclude": [
    "src/select-blessed*.ts",  // Exclude old blessed files
    "**/*.test.ts",
    "**/*.test.tsx"
  ]
}
```

### 3. Jest Configuration

Update `jest.config.js` to handle TSX files:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
  testMatch: [
    '**/tests/**/*.test.ts',
    '**/tests/**/*.test.tsx',
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/select-blessed*.ts',  // Exclude old blessed files
  ],
};
```

## Project Structure

```text
src/
├── components/          # Ink React components
│   ├── App.tsx         # Main application component
│   ├── PluginTabs.tsx  # Tab navigation
│   ├── TreeView.tsx    # Hierarchical tree view
│   ├── StatusBar.tsx   # Header/help text
│   └── types.ts        # Component-specific types
├── lib/
│   ├── types.ts        # Core types (Registry, Plugin, TreeNode)
│   ├── registry.ts     # Registry operations (filter, write)
│   ├── selection-manager.ts  # Selection state utilities
│   └── tree-utils.ts   # Tree traversal helpers
├── commands/
│   └── select.ts       # CLI command entry point
└── select-ink.tsx      # Main Ink app entry point

tests/
├── integration/
│   └── ink-tui.test.tsx       # Full TUI workflow tests
├── unit/
│   ├── tree-utils.test.ts     # Tree utility tests
│   ├── selection-manager.test.ts  # Selection logic tests
│   └── components/
│       ├── TreeView.test.tsx
│       └── PluginTabs.test.tsx
└── __mocks__/
    └── ink-mocks.ts           # Mocks for testing
```

## Running the TUI

### Development Mode (TypeScript)

```bash
# Run directly with tsx (no build required)
npm run select

# Or explicitly:
npx tsx src/select-ink.tsx
```

### Production Mode (Compiled)

```bash
# Build TypeScript to JavaScript
npm run build

# Run compiled version
node dist/select-ink.js
```

### With Test Registry

```bash
# Create a test registry.json for development
cat > registry.json <<EOF
{
  "version": "1.0.0",
  "plugins": [
    {
      "name": "test-plugin",
      "source": "local",
      "commands": ["commands/test-cmd.md"],
      "agents": ["agents/test-agent.md"],
      "skills": ["test-skill"],
      "hooks": [],
      "mcps": []
    }
  ]
}
EOF

# Run TUI
npm run select
```

## Development Workflow

### 1. Component Development

**Create a new component**:

```typescript
// src/components/MyComponent.tsx
import React from 'react';
import { Box, Text } from 'ink';

interface MyComponentProps {
  message: string;
}

export const MyComponent: React.FC<MyComponentProps> = ({ message }) => {
  return (
    <Box borderStyle="round" padding={1}>
      <Text color="cyan">{message}</Text>
    </Box>
  );
};
```

**Use in App**:

```typescript
// src/components/App.tsx
import { MyComponent } from './MyComponent';

export const App = () => {
  return (
    <Box flexDirection="column">
      <MyComponent message="Hello Ink!" />
      {/* Other components */}
    </Box>
  );
};
```

### 2. Adding Keyboard Shortcuts

**In a component**:

```typescript
import { useInput } from 'ink';

export const MyComponent = () => {
  useInput((input, key) => {
    if (key.return) {
      // Handle Enter key
    }
    if (input === 'q') {
      // Handle 'q' key
    }
    if (key.upArrow) {
      // Handle up arrow
    }
  });

  return <Box>{/* Component UI */}</Box>;
};
```

**Key reference**:
- `key.return` - Enter key
- `key.escape` - Escape key
- `key.upArrow` / `key.downArrow` - Arrow keys
- `key.leftArrow` / `key.rightArrow` - Arrow keys
- `key.tab` - Tab key
- `key.shift` - Shift modifier (check with `key.tab && key.shift`)
- `key.ctrl` - Ctrl modifier
- `input` - Character input (for letters, numbers, symbols)

### 3. State Management

**Component state (useState)**:

```typescript
import { useState } from 'react';

const [count, setCount] = useState(0);

// Update state
setCount(prev => prev + 1);
```

**Shared state (useContext)**:

```typescript
// contexts/AppContext.tsx
import { createContext, useContext } from 'react';

interface AppContextType {
  selectedIds: Set<string>;
  setSelectedIds: (ids: Set<string>) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};

export const AppProvider: React.FC = ({ children }) => {
  const [selectedIds, setSelectedIds] = useState(new Set());

  return (
    <AppContext.Provider value={{ selectedIds, setSelectedIds }}>
      {children}
    </AppContext.Provider>
  );
};
```

## Testing

### Unit Tests (Components)

**Test a component**:

```typescript
// tests/unit/components/TreeView.test.tsx
import { render } from 'ink-testing-library';
import { TreeView } from '../../../src/components/TreeView';

describe('TreeView', () => {
  const mockProps = {
    flatItems: [
      { id: 'id1', name: 'Item 1', node: mockNode, depth: 0, isSelectable: true },
    ],
    selectedIds: new Set(),
    cursorPosition: 0,
    onSelect: jest.fn(),
    onNavigate: jest.fn(),
  };

  it('renders tree items', () => {
    const { lastFrame } = render(<TreeView {...mockProps} />);
    expect(lastFrame()).toContain('Item 1');
  });

  it('handles keyboard input', () => {
    const onNavigate = jest.fn();
    const { stdin } = render(<TreeView {...mockProps} onNavigate={onNavigate} />);

    stdin.write('\x1B[A');  // Up arrow escape code
    expect(onNavigate).toHaveBeenCalledWith('up');
  });

  it('highlights cursor position', () => {
    const { lastFrame } = render(<TreeView {...mockProps} cursorPosition={0} />);
    // Verify visual highlight in output
    expect(lastFrame()).toMatch(/highlighted/i);
  });
});
```

**Keyboard input escape codes**:
- Up arrow: `'\x1B[A'`
- Down arrow: `'\x1B[B'`
- Right arrow: `'\x1B[C'`
- Left arrow: `'\x1B[D'`
- Enter: `'\r'` or `'\n'`
- Space: `' '`
- Tab: `'\t'`
- Shift+Tab: `'\x1B[Z'`
- Escape: `'\x1B'`

### Integration Tests (Full App)

**Test complete workflow**:

```typescript
// tests/integration/ink-tui.test.tsx
import { render, waitUntilExit } from 'ink-testing-library';
import { App } from '../../src/components/App';
import { loadRegistry } from '../../src/lib/registry';

describe('TUI Integration', () => {
  it('completes selection workflow', async () => {
    const { stdin, lastFrame, waitUntilExit } = render(<App />);

    // Navigate tree
    stdin.write('\x1B[B');  // Down
    stdin.write('\x1B[B');  // Down

    // Select item
    stdin.write(' ');

    // Verify selection
    expect(lastFrame()).toMatch(/\[✓\]/);

    // Confirm
    stdin.write('\r');

    // Wait for exit
    await waitUntilExit();

    // Verify config was written
    // (check file system or mock writeActiveConfig)
  });

  it('cancels without saving', async () => {
    const { stdin, waitUntilExit } = render(<App />);

    // Select something
    stdin.write(' ');

    // Quit without confirming
    stdin.write('q');

    await waitUntilExit();

    // Verify no config written
  });
});
```

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- TreeView.test.tsx

# Run in watch mode
npm test -- --watch

# Run integration tests only
npm test -- tests/integration/
```

## Debugging

### 1. Console Logging

**Ink supports console.log** (output goes to stderr):

```typescript
useEffect(() => {
  console.log('Component mounted');
  console.log('State:', { cursorPosition, selectedIds });
}, [cursorPosition, selectedIds]);
```

**View logs**:
```bash
npm run select 2> debug.log
# Logs go to debug.log, TUI output to stdout
```

### 2. Ink DevTools

**Install**:
```bash
npm install --save-dev ink-devtools
```

**Use in component**:
```typescript
import { render } from 'ink';
import { App } from './components/App';

const { waitUntilExit } = render(<App />, {
  // Enable devtools
  experimental: { devtools: true },
});
```

### 3. Testing State Transitions

**Add debug output to tests**:

```typescript
it('debugs state changes', () => {
  const { lastFrame, stdin, frames } = render(<App />);

  stdin.write('\x1B[B');
  console.log('After down:', lastFrame());

  stdin.write(' ');
  console.log('After space:', lastFrame());

  // frames() returns all frames for replay debugging
  frames().forEach((frame, i) => {
    console.log(`Frame ${i}:`, frame);
  });
});
```

### 4. Breakpoints in VS Code

**launch.json**:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug TUI",
      "runtimeExecutable": "npx",
      "runtimeArgs": ["tsx", "${workspaceFolder}/src/select-ink.tsx"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    },
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Tests",
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["--runInBand", "--no-cache", "${file}"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

## Common Patterns

### 1. Conditional Rendering

```typescript
{isLoading && <Text>Loading...</Text>}
{error && <Text color="red">Error: {error}</Text>}
{!isLoading && !error && <TreeView {...props} />}
```

### 2. Lists and Iteration

```typescript
<Box flexDirection="column">
  {items.map(item => (
    <Text key={item.id}>{item.name}</Text>
  ))}
</Box>
```

### 3. Layouts with Flexbox

```typescript
{/* Horizontal layout */}
<Box flexDirection="row" justifyContent="space-between">
  <Text>Left</Text>
  <Text>Right</Text>
</Box>

{/* Vertical layout with scrolling */}
<Box flexDirection="column" height={10} flexShrink={0}>
  {longList.map(item => <Text key={item.id}>{item.name}</Text>)}
</Box>
```

### 4. Exit Handling

```typescript
const { waitUntilExit } = render(<App />);

waitUntilExit().then(() => {
  // Cleanup after app exits
  console.log('TUI exited');
});
```

## Performance Optimization

### 1. Memoization

```typescript
import { useMemo } from 'react';

const flatItems = useMemo(
  () => flattenTree(treeData),
  [treeData]  // Only recompute when treeData changes
);
```

### 2. Component Memoization

```typescript
import React from 'react';

export const TreeView = React.memo((props: TreeViewProps) => {
  // Component implementation
}, (prevProps, nextProps) => {
  // Return true if props are equal (skip re-render)
  return (
    prevProps.cursorPosition === nextProps.cursorPosition &&
    prevProps.flatItems === nextProps.flatItems &&
    setsEqual(prevProps.selectedIds, nextProps.selectedIds)
  );
});
```

### 3. Avoid Inline Functions

```typescript
// Bad - creates new function on every render
<TreeView onSelect={(id) => handleSelect(id)} />

// Good - stable reference
const handleSelect = useCallback((id: string) => {
  // Handle selection
}, [dependencies]);

<TreeView onSelect={handleSelect} />
```

## Troubleshooting

### Issue: Terminal state not restored after crash

**Cause**: Process killed before Ink cleanup runs

**Solution**:
```typescript
// Add error boundary
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);  // Ink cleanup runs on process.exit
});

process.on('SIGTERM', () => {
  process.exit(0);  // Graceful shutdown
});
```

### Issue: Tests hang with ink-testing-library

**Cause**: App doesn't exit (no waitUntilExit)

**Solution**:
```typescript
it('test with proper exit', async () => {
  const { stdin, waitUntilExit } = render(<App />);

  stdin.write('q');  // Trigger exit

  await waitUntilExit();  // Wait for cleanup
});
```

### Issue: Keyboard input not working

**Cause**: Multiple useInput hooks conflicting

**Solution**: Use single useInput at top level, dispatch to handlers
```typescript
// In App component
useInput((input, key) => {
  if (activeView === 'tree') {
    handleTreeInput(input, key);
  } else if (activeView === 'tabs') {
    handleTabInput(input, key);
  }
});
```

### Issue: Layout not updating on terminal resize

**Cause**: Fixed dimensions instead of responsive

**Solution**: Use percentage widths or let Ink auto-size
```typescript
// Bad
<Box width={80} height={24}>...</Box>

// Good
<Box width="100%" height="100%">...</Box>
```

## Next Steps

1. **Read design docs**: Review [data-model.md](./data-model.md) and [contracts/](./contracts/)
2. **Study blessed implementation**: See [src/select-blessed-v3.ts](../../../src/select-blessed-v3.ts)
3. **Start with utilities**: Implement [tree-utils.ts](../../../src/lib/tree-utils.ts) first
4. **Build components incrementally**: StatusBar → PluginTabs → TreeView → App
5. **Test as you go**: Write tests for each component before moving to next

## References

- [Ink Documentation](https://github.com/vadimdemedes/ink)
- [ink-testing-library](https://github.com/vadimdemedes/ink-testing-library)
- [React Hooks](https://react.dev/reference/react)
- [Terminal Escape Codes](https://en.wikipedia.org/wiki/ANSI_escape_code)
- [Blessed API Reference](https://github.com/chjj/blessed) (for migration comparison)

## Getting Help

- **Project docs**: See [specs/004-ink-migration/](.)
- **Ink examples**: Check [examples/](https://github.com/vadimdemedes/ink/tree/master/examples) in Ink repo
- **Testing issues**: Review [ink-testing-library README](https://github.com/vadimdemedes/ink-testing-library#readme)
