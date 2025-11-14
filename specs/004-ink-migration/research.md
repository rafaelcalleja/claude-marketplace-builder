# Ink Framework Research: Migration from Blessed to React-based TUI

## Executive Summary

Ink is a React-based framework for building interactive command-line applications. It provides a declarative approach to TUI development using familiar React patterns (components, hooks, state management) while rendering to the terminal. This document provides research findings for migrating from blessed (imperative) to Ink (declarative/React).

**Key Technologies:**
- Ink 6.x (latest stable)
- React 18.x
- TypeScript 5.x
- ink-testing-library for testing
- Yoga layout engine (Flexbox for terminals)

---

## 1. Ink Component Patterns

### 1.1 Core Components

#### Box Component
The fundamental layout component - like `<div>` with `display: flex` in browsers.

```tsx
import { Box, Text } from 'ink';

// Basic layout with flexbox
<Box flexDirection="column" padding={2}>
  <Text>Header</Text>
  <Box flexGrow={1}>
    <Text>Content</Text>
  </Box>
</Box>

// Dimensions
<Box width={20} height={10}>
  <Text>Fixed size box</Text>
</Box>

// Percentage-based sizing
<Box width="50%" height="100%">
  <Text>Responsive box</Text>
</Box>

// Borders
<Box borderStyle="round" borderColor="green" padding={1}>
  <Text>Bordered content</Text>
</Box>
```

**Key Props:**
- Layout: `flexDirection`, `flexGrow`, `flexShrink`, `flexBasis`, `flexWrap`
- Alignment: `alignItems`, `alignSelf`, `justifyContent`
- Spacing: `padding`, `margin`, `gap`, `columnGap`, `rowGap`
- Dimensions: `width`, `height`, `minWidth`, `minHeight`
- Borders: `borderStyle`, `borderColor`, `borderTop/Right/Bottom/Left`
- Visibility: `display`, `overflow`, `overflowX`, `overflowY`
- Background: `backgroundColor`

#### Text Component
All text must be wrapped in `<Text>` component.

```tsx
import { Text } from 'ink';

<Text color="green" bold>Success!</Text>
<Text color="#FF0000" backgroundColor="white">Custom colors</Text>
<Text dimColor>Dimmed text</Text>
<Text italic underline>Styled text</Text>
<Text strikethrough>Deleted</Text>
<Text inverse>Inverted colors</Text>

// Text wrapping
<Box width={20}>
  <Text wrap="wrap">Long text will wrap</Text>
  <Text wrap="truncate">Long text will be truncated...</Text>
  <Text wrap="truncate-middle">Long...middle...text</Text>
  <Text wrap="truncate-start">...end of text</Text>
</Box>
```

#### Static Component
For rendering permanent output that doesn't change (logs, completed tasks).

```tsx
import { Static, Box, Text } from 'ink';
import { useState, useEffect } from 'react';

function LogDisplay() {
  const [logs, setLogs] = useState([]);

  return (
    <>
      <Static items={logs}>
        {(log, index) => (
          <Box key={index}>
            <Text color="gray">[{log.timestamp}]</Text>
            <Text> {log.message}</Text>
          </Box>
        )}
      </Static>

      <Box marginTop={1}>
        <Text dimColor>Live updates below...</Text>
      </Box>
    </>
  );
}
```

### 1.2 Hierarchical Tree Views with Keyboard Navigation

Building tree views requires custom components with state management:

```tsx
import { Box, Text, useInput } from 'ink';
import { useState } from 'react';

interface TreeNode {
  id: string;
  label: string;
  children?: TreeNode[];
  expanded?: boolean;
}

function TreeView({ data }: { data: TreeNode[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // Flatten tree for navigation
  const flattenTree = (nodes: TreeNode[], depth = 0): Array<{ node: TreeNode; depth: number }> => {
    const result: Array<{ node: TreeNode; depth: number }> = [];

    for (const node of nodes) {
      result.push({ node, depth });

      if (node.children && expandedNodes.has(node.id)) {
        result.push(...flattenTree(node.children, depth + 1));
      }
    }

    return result;
  };

  const flatNodes = flattenTree(data);

  useInput((input, key) => {
    if (key.upArrow) {
      setSelectedIndex(Math.max(0, selectedIndex - 1));
    }

    if (key.downArrow) {
      setSelectedIndex(Math.min(flatNodes.length - 1, selectedIndex + 1));
    }

    if (key.return || input === ' ') {
      const selected = flatNodes[selectedIndex];
      if (selected.node.children) {
        setExpandedNodes(prev => {
          const next = new Set(prev);
          if (next.has(selected.node.id)) {
            next.delete(selected.node.id);
          } else {
            next.add(selected.node.id);
          }
          return next;
        });
      }
    }
  });

  return (
    <Box flexDirection="column">
      {flatNodes.map(({ node, depth }, index) => (
        <Box key={node.id} paddingLeft={depth * 2}>
          <Text color={index === selectedIndex ? 'cyan' : 'white'}>
            {node.children ? (expandedNodes.has(node.id) ? '▼ ' : '▶ ') : '  '}
            {node.label}
          </Text>
        </Box>
      ))}
    </Box>
  );
}
```

### 1.3 useInput Hook for Keyboard Navigation

The `useInput` hook captures keyboard events:

```tsx
import { useInput, useApp } from 'ink';
import { useState } from 'react';

function KeyboardNavigation() {
  const { exit } = useApp();
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useInput((input, key) => {
    // Exit on 'q'
    if (input === 'q') {
      exit();
    }

    // Arrow key navigation
    if (key.leftArrow) {
      setPosition(pos => ({ ...pos, x: Math.max(0, pos.x - 1) }));
    }

    if (key.rightArrow) {
      setPosition(pos => ({ ...pos, x: Math.min(20, pos.x + 1) }));
    }

    if (key.upArrow) {
      setPosition(pos => ({ ...pos, y: Math.max(0, pos.y - 1) }));
    }

    if (key.downArrow) {
      setPosition(pos => ({ ...pos, y: Math.min(10, pos.y + 1) }));
    }

    // Special keys
    if (key.return) {
      // Handle Enter
    }

    if (key.escape) {
      // Handle Escape
    }

    if (key.tab) {
      // Handle Tab
    }

    if (key.backspace) {
      // Handle Backspace
    }

    if (key.ctrl && input === 'c') {
      // Ctrl+C (usually handled automatically)
    }

    if (key.meta) {
      // Meta/Command key
    }
  });

  return (
    <Box paddingLeft={position.x} paddingTop={position.y}>
      <Text>^_^</Text>
    </Box>
  );
}
```

**Key Properties Available:**
- `key.leftArrow`, `key.rightArrow`, `key.upArrow`, `key.downArrow`
- `key.return` (Enter)
- `key.escape`
- `key.ctrl`
- `key.shift`
- `key.tab`
- `key.backspace`
- `key.delete`
- `key.pageDown`, `key.pageUp`
- `key.meta` (Command/Windows key)

**Options:**
```tsx
useInput((input, key) => {
  // handler
}, {
  isActive: true // Enable/disable input capture
});
```

### 1.4 Focus Management

Ink provides built-in focus management for multi-component navigation:

```tsx
import { useFocus, useFocusManager, Box, Text } from 'ink';

function FocusableItem({ label, id }: { label: string; id?: string }) {
  const { isFocused } = useFocus({
    autoFocus: false,
    isActive: true,
    id // Optional ID for programmatic focus
  });

  return (
    <Text color={isFocused ? 'green' : 'white'}>
      {label} {isFocused && '(focused)'}
    </Text>
  );
}

function FocusManager() {
  const { enableFocus, disableFocus, focusNext, focusPrevious, focus } = useFocusManager();

  useInput((input, key) => {
    if (key.tab && !key.shift) {
      focusNext(); // Ink handles this by default
    }

    if (key.tab && key.shift) {
      focusPrevious(); // Ink handles this by default
    }

    if (input === '1') {
      focus('item-1'); // Focus by ID
    }
  });

  return (
    <Box flexDirection="column">
      <FocusableItem label="First" id="item-1" />
      <FocusableItem label="Second" id="item-2" />
      <FocusableItem label="Third" id="item-3" />
    </Box>
  );
}
```

### 1.5 State Management Patterns

#### Local Component State
```tsx
import { useState, useEffect } from 'react';
import { Box, Text } from 'ink';

function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCount(c => c + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return <Text>Count: {count}</Text>;
}
```

#### Context for Shared State
```tsx
import { createContext, useContext, useState } from 'react';
import { Box, Text } from 'ink';

const AppContext = createContext({
  selectedItem: null,
  setSelectedItem: () => {}
});

function AppProvider({ children }) {
  const [selectedItem, setSelectedItem] = useState(null);

  return (
    <AppContext.Provider value={{ selectedItem, setSelectedItem }}>
      {children}
    </AppContext.Provider>
  );
}

function ChildComponent() {
  const { selectedItem, setSelectedItem } = useContext(AppContext);

  return <Text>Selected: {selectedItem}</Text>;
}
```

#### useReducer for Complex State
```tsx
import { useReducer } from 'react';

type State = {
  view: 'list' | 'detail';
  selectedIndex: number;
  items: string[];
};

type Action =
  | { type: 'SELECT'; index: number }
  | { type: 'NAVIGATE'; direction: 'up' | 'down' }
  | { type: 'CHANGE_VIEW'; view: 'list' | 'detail' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SELECT':
      return { ...state, selectedIndex: action.index, view: 'detail' };
    case 'NAVIGATE':
      const delta = action.direction === 'up' ? -1 : 1;
      const newIndex = Math.max(0, Math.min(state.items.length - 1, state.selectedIndex + delta));
      return { ...state, selectedIndex: newIndex };
    case 'CHANGE_VIEW':
      return { ...state, view: action.view };
    default:
      return state;
  }
}

function App() {
  const [state, dispatch] = useReducer(reducer, {
    view: 'list',
    selectedIndex: 0,
    items: ['Item 1', 'Item 2', 'Item 3']
  });

  useInput((input, key) => {
    if (key.upArrow) {
      dispatch({ type: 'NAVIGATE', direction: 'up' });
    }
    if (key.downArrow) {
      dispatch({ type: 'NAVIGATE', direction: 'down' });
    }
    if (key.return) {
      dispatch({ type: 'SELECT', index: state.selectedIndex });
    }
  });

  // Render based on state...
}
```

### 1.6 Terminal Dimensions and Resize Events

```tsx
import { useStdout } from 'ink';
import { useState, useEffect } from 'react';

function ResponsiveComponent() {
  const { stdout } = useStdout();
  const [dimensions, setDimensions] = useState({
    columns: stdout.columns,
    rows: stdout.rows
  });

  useEffect(() => {
    const handleResize = () => {
      setDimensions({
        columns: stdout.columns,
        rows: stdout.rows
      });
    };

    stdout.on('resize', handleResize);

    return () => {
      stdout.off('resize', handleResize);
    };
  }, [stdout]);

  return (
    <Box>
      <Text>Terminal size: {dimensions.columns}x{dimensions.rows}</Text>
    </Box>
  );
}
```

---

## 2. Testing with Ink

### 2.1 ink-testing-library Basics

```bash
npm install --save-dev ink-testing-library
```

**Basic Testing:**
```tsx
import React from 'react';
import { render } from 'ink-testing-library';
import { Text } from 'ink';

describe('MyComponent', () => {
  it('renders hello world', () => {
    const { lastFrame } = render(<Text>Hello World</Text>);

    expect(lastFrame()).toBe('Hello World');
  });
});
```

### 2.2 Testing Stateful Components

```tsx
import { render } from 'ink-testing-library';
import { useState } from 'react';
import { Box, Text } from 'ink';

function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setCount(1), 100);
    return () => clearTimeout(timer);
  }, []);

  return <Text>{count}</Text>;
}

describe('Counter', () => {
  it('updates count', async () => {
    const { lastFrame, waitUntilExit } = render(<Counter />);

    expect(lastFrame()).toBe('0');

    // Wait for state update
    await new Promise(resolve => setTimeout(resolve, 150));

    expect(lastFrame()).toBe('1');
  });
});
```

### 2.3 Simulating Keyboard Events

```tsx
import { render } from 'ink-testing-library';
import { useInput, Text } from 'ink';
import { useState } from 'react';

function KeyHandler() {
  const [key, setKey] = useState('none');

  useInput((input, key) => {
    if (key.upArrow) setKey('up');
    if (key.downArrow) setKey('down');
  });

  return <Text>Key: {key}</Text>;
}

describe('KeyHandler', () => {
  it('handles arrow keys', () => {
    const { lastFrame, stdin } = render(<KeyHandler />);

    expect(lastFrame()).toBe('Key: none');

    // Simulate up arrow key
    stdin.write('\x1B[A');
    expect(lastFrame()).toBe('Key: up');

    // Simulate down arrow key
    stdin.write('\x1B[B');
    expect(lastFrame()).toBe('Key: down');
  });
});
```

**Common Key Codes:**
- Up Arrow: `\x1B[A`
- Down Arrow: `\x1B[B`
- Right Arrow: `\x1B[C`
- Left Arrow: `\x1B[D`
- Enter: `\r` or `\n`
- Escape: `\x1B`
- Tab: `\t`
- Backspace: `\x7F`
- Ctrl+C: `\x03`

### 2.4 Testing with waitUntilExit

```tsx
import { render } from 'ink-testing-library';
import { useApp, Text } from 'ink';
import { useEffect } from 'react';

function AutoExit() {
  const { exit } = useApp();

  useEffect(() => {
    setTimeout(() => exit(), 100);
  }, [exit]);

  return <Text>Exiting...</Text>;
}

describe('AutoExit', () => {
  it('exits automatically', async () => {
    const { waitUntilExit } = render(<AutoExit />);

    await waitUntilExit();

    // Component has unmounted
  });
});
```

### 2.5 Mocking Terminal Environment

```tsx
import { render } from 'ink-testing-library';

describe('Component', () => {
  it('renders with mocked dimensions', () => {
    const { lastFrame, stdout } = render(<MyComponent />, {
      stdout: {
        columns: 80,
        rows: 24,
        write: jest.fn(),
        on: jest.fn(),
        off: jest.fn()
      }
    });

    // Test with specific terminal size
  });
});
```

### 2.6 Testing Strategies

**Snapshot Testing:**
```tsx
it('matches snapshot', () => {
  const { lastFrame } = render(<MyComponent />);
  expect(lastFrame()).toMatchSnapshot();
});
```

**Testing Async Updates:**
```tsx
it('handles async data', async () => {
  const { lastFrame, rerender } = render(<AsyncComponent />);

  expect(lastFrame()).toContain('Loading...');

  await waitFor(() => {
    expect(lastFrame()).toContain('Loaded');
  });
});
```

**Testing User Interactions:**
```tsx
it('handles user input', () => {
  const onSelect = jest.fn();
  const { stdin, lastFrame } = render(<SelectList onSelect={onSelect} />);

  // Navigate down
  stdin.write('\x1B[B');

  // Press Enter
  stdin.write('\r');

  expect(onSelect).toHaveBeenCalled();
});
```

---

## 3. Migration Strategies: Blessed to Ink

### 3.1 Conceptual Mapping

| Blessed (Imperative) | Ink (Declarative) |
|---------------------|-------------------|
| `blessed.screen()` | `render(<App />)` |
| `blessed.list()` | Custom component with `useInput` |
| `screen.render()` | Automatic (React re-renders) |
| `list.focus()` | `useFocus()` hook |
| `element.on('keypress')` | `useInput()` hook |
| `element.setContent()` | State update triggers re-render |
| `screen.destroy()` | `useApp().exit()` |
| Manual position/size | Flexbox layout (`<Box>`) |

### 3.2 Imperative to Declarative Patterns

**Blessed (Imperative):**
```javascript
const screen = blessed.screen();
const list = blessed.list({
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  items: ['Item 1', 'Item 2']
});

screen.append(list);
list.focus();

list.on('select', (item, index) => {
  // Handle selection
});

list.key(['up', 'down'], (ch, key) => {
  // Manual navigation
});

screen.render();
```

**Ink (Declarative):**
```tsx
import { useState } from 'react';
import { Box, Text, useInput, useFocus } from 'ink';

function List({ items, onSelect }: { items: string[]; onSelect: (index: number) => void }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { isFocused } = useFocus({ autoFocus: true });

  useInput((input, key) => {
    if (!isFocused) return;

    if (key.upArrow) {
      setSelectedIndex(i => Math.max(0, i - 1));
    }

    if (key.downArrow) {
      setSelectedIndex(i => Math.min(items.length - 1, i + 1));
    }

    if (key.return) {
      onSelect(selectedIndex);
    }
  });

  return (
    <Box flexDirection="column" width="100%" height="100%">
      {items.map((item, index) => (
        <Text key={index} color={index === selectedIndex ? 'cyan' : 'white'}>
          {index === selectedIndex ? '> ' : '  '}
          {item}
        </Text>
      ))}
    </Box>
  );
}

// Usage
function App() {
  const items = ['Item 1', 'Item 2'];

  return (
    <List
      items={items}
      onSelect={(index) => {
        // Handle selection
      }}
    />
  );
}

render(<App />);
```

### 3.3 Event-Driven to React Hooks

**Blessed Events:**
```javascript
element.on('focus', () => { /* ... */ });
element.on('blur', () => { /* ... */ });
element.on('keypress', (ch, key) => { /* ... */ });
```

**Ink Hooks:**
```tsx
// Focus
const { isFocused } = useFocus();
useEffect(() => {
  if (isFocused) {
    // On focus
  } else {
    // On blur
  }
}, [isFocused]);

// Keyboard
useInput((input, key) => {
  // Handle keypress
});

// Lifecycle
useEffect(() => {
  // Component mounted
  return () => {
    // Component unmounted
  };
}, []);
```

### 3.4 State Management Migration

**Blessed (Manual State):**
```javascript
let selectedIndex = 0;
let items = ['A', 'B', 'C'];

function updateDisplay() {
  list.setItems(items);
  list.select(selectedIndex);
  screen.render();
}

list.key('d', () => {
  items.splice(selectedIndex, 1);
  updateDisplay();
});
```

**Ink (React State):**
```tsx
function List() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [items, setItems] = useState(['A', 'B', 'C']);

  useInput((input) => {
    if (input === 'd') {
      setItems(items => items.filter((_, i) => i !== selectedIndex));
      setSelectedIndex(i => Math.min(i, items.length - 2));
    }
  });

  return (
    <Box flexDirection="column">
      {items.map((item, index) => (
        <Text key={index} color={index === selectedIndex ? 'cyan' : 'white'}>
          {item}
        </Text>
      ))}
    </Box>
  );
}
```

### 3.5 Layout Migration

**Blessed Positioning:**
```javascript
const box = blessed.box({
  top: 2,
  left: 5,
  width: 30,
  height: 10
});
```

**Ink Flexbox:**
```tsx
<Box
  marginTop={2}
  marginLeft={5}
  width={30}
  height={10}
>
  <Text>Content</Text>
</Box>
```

**Blessed Percentage Layout:**
```javascript
const sidebar = blessed.box({
  width: '30%',
  height: '100%'
});

const main = blessed.box({
  left: '30%',
  width: '70%',
  height: '100%'
});
```

**Ink Flexbox Layout:**
```tsx
<Box width="100%" height="100%">
  <Box width="30%">
    <Text>Sidebar</Text>
  </Box>
  <Box flexGrow={1}>
    <Text>Main content</Text>
  </Box>
</Box>
```

---

## 4. Terminal State Management

### 4.1 Ink's Automatic Cleanup

Ink automatically handles:
- Terminal mode restoration (raw mode → cooked mode)
- Cursor visibility restoration
- Screen clearing
- Signal handling (SIGINT, SIGTERM)

**Manual Control:**
```tsx
import { useApp, useStdin } from 'ink';

function App() {
  const { exit } = useApp();
  const { setRawMode, isRawModeSupported } = useStdin();

  useEffect(() => {
    if (isRawModeSupported) {
      setRawMode(true);

      return () => {
        setRawMode(false);
      };
    }
  }, [setRawMode, isRawModeSupported]);

  return <Text>App</Text>;
}
```

### 4.2 Handling Process Signals

**Default Behavior:**
```tsx
// Ink handles Ctrl+C by default
render(<App />, {
  exitOnCtrlC: true // Default
});
```

**Custom Signal Handling:**
```tsx
import { useApp } from 'ink';

function App() {
  const { exit } = useApp();

  useEffect(() => {
    const handleSignal = () => {
      // Cleanup before exit
      console.log('Cleaning up...');
      exit();
    };

    process.on('SIGINT', handleSignal);
    process.on('SIGTERM', handleSignal);

    return () => {
      process.off('SIGINT', handleSignal);
      process.off('SIGTERM', handleSignal);
    };
  }, [exit]);

  return <Text>App</Text>;
}

render(<App />, {
  exitOnCtrlC: false // Disable default handler
});
```

### 4.3 Cursor Management

```tsx
import { useStdout } from 'ink';

function App() {
  const { stdout } = useStdout();

  useEffect(() => {
    // Hide cursor
    stdout.write('\x1B[?25l');

    return () => {
      // Show cursor
      stdout.write('\x1B[?25h');
    };
  }, [stdout]);

  return <Text>Cursor hidden</Text>;
}
```

### 4.4 Graceful Shutdown

```tsx
import { useApp } from 'ink';

function App() {
  const { exit } = useApp();

  const handleExit = async () => {
    // Save state
    await saveState();

    // Close connections
    await closeConnections();

    // Exit cleanly
    exit();
  };

  useInput((input) => {
    if (input === 'q') {
      handleExit();
    }
  });

  return <Text>Press 'q' to exit</Text>;
}

// Handle exit promise
const { waitUntilExit } = render(<App />);

waitUntilExit()
  .then(() => {
    console.log('App exited cleanly');
    process.exit(0);
  })
  .catch((error) => {
    console.error('App exited with error:', error);
    process.exit(1);
  });
```

---

## 5. Build Configuration

### 5.1 Dependencies

```json
{
  "dependencies": {
    "ink": "^6.5.0",
    "react": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "ink-testing-library": "^4.0.0",
    "typescript": "^5.6.0",
    "@babel/preset-react": "^7.24.0",
    "@babel/core": "^7.25.0"
  }
}
```

### 5.2 TypeScript Configuration

**tsconfig.json:**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020"],
    "jsx": "react",
    "moduleResolution": "node",
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts", "**/*.test.tsx"]
}
```

### 5.3 Jest Configuration

**jest.config.js:**
```javascript
export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        jsx: 'react'
      }
    }]
  },
  testMatch: [
    '**/__tests__/**/*.ts?(x)',
    '**/?(*.)+(spec|test).ts?(x)'
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/__tests__/**'
  ]
};
```

### 5.4 Package Scripts

**package.json:**
```json
{
  "scripts": {
    "build": "tsc",
    "dev": "tsx src/index.tsx",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "lint": "eslint src --ext .ts,.tsx",
    "type-check": "tsc --noEmit"
  }
}
```

### 5.5 Creating an Ink App

**Quick Start with create-ink-app:**
```bash
# JavaScript
npx create-ink-app my-cli-app

# TypeScript
npx create-ink-app --typescript my-cli-app
```

**Manual Setup:**
```bash
npm init -y
npm install ink react
npm install --save-dev typescript @types/react ink-testing-library
```

---

## 6. Useful Third-Party Components

### Popular Ink Components

- **[ink-select-input](https://github.com/vadimdemedes/ink-select-input)** - Select/dropdown input
- **[ink-text-input](https://github.com/vadimdemedes/ink-text-input)** - Text input field
- **[ink-spinner](https://github.com/vadimdemedes/ink-spinner)** - Loading spinner
- **[ink-multi-select](https://github.com/karaggeorge/ink-multi-select)** - Multi-select list
- **[ink-table](https://github.com/maticzav/ink-table)** - Data tables
- **[ink-progress-bar](https://github.com/brigand/ink-progress-bar)** - Progress bars
- **[ink-link](https://github.com/sindresorhus/ink-link)** - Clickable terminal links
- **[ink-gradient](https://github.com/sindresorhus/ink-gradient)** - Gradient text
- **[ink-big-text](https://github.com/sindresorhus/ink-big-text)** - ASCII art text

---

## 7. Best Practices and Patterns

### 7.1 Component Organization

```
src/
  components/
    TreeView.tsx
    ListView.tsx
    StatusBar.tsx
  hooks/
    useKeyboard.ts
    useNavigation.ts
  contexts/
    AppContext.tsx
  types/
    index.ts
  index.tsx
```

### 7.2 Custom Hooks

```tsx
// useNavigation.ts
export function useNavigation(itemCount: number) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useInput((input, key) => {
    if (key.upArrow) {
      setSelectedIndex(i => Math.max(0, i - 1));
    }
    if (key.downArrow) {
      setSelectedIndex(i => Math.min(itemCount - 1, i + 1));
    }
  });

  return { selectedIndex, setSelectedIndex };
}

// Usage
function List({ items }) {
  const { selectedIndex } = useNavigation(items.length);
  // ...
}
```

### 7.3 Performance Optimization

```tsx
import { memo } from 'react';

// Memoize expensive components
const ExpensiveListItem = memo(({ item, isSelected }) => (
  <Box>
    <Text color={isSelected ? 'cyan' : 'white'}>{item}</Text>
  </Box>
));

// Use callbacks to prevent recreating functions
const handleSelect = useCallback((index) => {
  // Handle selection
}, [/* dependencies */]);
```

### 7.4 Error Boundaries

```tsx
import { Component } from 'react';
import { Box, Text } from 'ink';

class ErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box flexDirection="column" padding={1}>
          <Text color="red" bold>Error occurred:</Text>
          <Text>{this.state.error?.message}</Text>
        </Box>
      );
    }

    return this.props.children;
  }
}
```

---

## 8. Key Differences Summary

### Blessed vs Ink

| Aspect | Blessed | Ink |
|--------|---------|-----|
| **Paradigm** | Imperative | Declarative (React) |
| **State** | Manual tracking | React state/hooks |
| **Layout** | Absolute positioning | Flexbox |
| **Rendering** | Manual `screen.render()` | Automatic re-renders |
| **Events** | Event emitters | React hooks |
| **Testing** | Difficult | Easy with testing library |
| **TypeScript** | Limited support | First-class support |
| **Learning Curve** | Custom API | React knowledge transfers |

---

## 9. Migration Checklist

- [ ] Set up TypeScript with JSX support
- [ ] Install Ink, React, and testing dependencies
- [ ] Convert screen setup to `render(<App />)`
- [ ] Replace blessed widgets with Ink components
- [ ] Convert event handlers to `useInput` hooks
- [ ] Migrate state management to React hooks
- [ ] Replace absolute positioning with Flexbox
- [ ] Implement focus management with `useFocus`
- [ ] Add tests using ink-testing-library
- [ ] Handle cleanup with `useApp().exit()`
- [ ] Test terminal resize handling
- [ ] Verify signal handling (Ctrl+C)

---

## 10. Additional Resources

- **Official Documentation:** https://github.com/vadimdemedes/ink
- **ink-testing-library:** https://github.com/vadimdemedes/ink-testing-library
- **Examples:** https://github.com/vadimdemedes/ink/tree/master/examples
- **React Documentation:** https://react.dev
- **TypeScript Handbook:** https://www.typescriptlang.org/docs/
- **Yoga Layout:** https://yogalayout.dev/

---

## Conclusion

Migrating from blessed to Ink represents a shift from imperative to declarative programming. While this requires rethinking how UI is built, the benefits include:

1. **Better maintainability** through React's component model
2. **Easier testing** with ink-testing-library
3. **Type safety** with TypeScript
4. **Familiar patterns** for React developers
5. **Automatic state management** and re-rendering
6. **Modern development experience** with hot reload and debugging tools

The key is to embrace React patterns (components, hooks, declarative rendering) rather than trying to directly port imperative blessed code.
