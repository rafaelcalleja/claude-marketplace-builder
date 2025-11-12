# Plugin Curator - Node.js Implementation

CLI tool for curating Claude Code plugins with an interactive hierarchical tree selector.

## Features

✅ **Hierarchical Selection**
- Select plugin name → selects ALL components
- Select type (COMMANDS, AGENTS, etc.) → selects all of that type
- Select individual component → selects only that one

✅ **Intuitive Navigation**
- Arrow keys (↑↓) or vim keys (j/k) to navigate
- SPACE to toggle selection
- ENTER to confirm
- q/ESC to cancel

✅ **Visual Indicators**
- `[x]` = Selected item
- `[■]` = Parent with some/all children selected
- `[ ]` = Unselected item
- `→` = Current cursor position

## Installation

```bash
npm install
```

## Usage

### Select Components

```bash
npm run select
```

This will:
1. Load `registry.json`
2. Show interactive tree selector
3. Print selected component IDs to stdout

### Example

```
Plugin Component Selector
↑/↓ or j/k: navigate | SPACE: select | ENTER: confirm | q/ESC: cancel

→ [x] ━━━ AGENT-SDK-DEV ━━━
    [x] COMMANDS (1)
      [x] new-sdk-app
    [x] AGENTS (2)
      [x] agent-sdk-verifier-ts
      [x] agent-sdk-verifier-py
```

**Output:**
```
agent-sdk-dev:command:commands/new-sdk-app.md
agent-sdk-dev:agent:agents/agent-sdk-verifier-ts.md
agent-sdk-dev:agent:agents/agent-sdk-verifier-py.md
```

## Implementation

Built with:
- **Ink** (24k⭐) - React for CLI interfaces
- **TypeScript** - Type safety
- **React Hooks** - State management

### Why Ink?

After comprehensive research using multiple search sources (Perplexity, Tavily, WebSearch), **Ink** emerged as the best solution:

1. **Most Popular** - 24,000 GitHub stars
2. **React-Based** - Familiar component model
3. **TypeScript Native** - Full type support
4. **Keyboard Navigation** - Built-in support
5. **Flexible** - Easy to implement custom tree logic

## Project Structure

```
.
├── src/
│   └── select.tsx       # Main selector implementation
├── package.json         # Dependencies and scripts
├── tsconfig.json        # TypeScript configuration
└── registry.json        # Plugin registry
```

## Development

### Scripts

- `npm run select` - Run the selector
- `npm run build` - Build TypeScript
- `npm run dev` - Development mode with watch

### Architecture

The selector implements:
- **Tree traversal** - Recursive node exploration
- **State management** - React hooks for checked/indeterminate states
- **Parent-child sync** - Selecting parent selects all children
- **Indeterminate state** - Visual feedback for partial selection
- **Keyboard handling** - Arrow keys, vim keys, space, enter
