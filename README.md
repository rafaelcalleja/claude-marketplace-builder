# Plugin Curator

A lightweight CLI tool for curating Claude Code plugins by selecting individual components (commands, agents, skills, hooks, and MCPs).

## Overview

Plugin Curator allows you to:
- Discover and index plugins and marketplaces (local or remote)
- Store all component metadata in a self-contained registry with config fragments
- Browse and select individual components via an interactive TUI
- Apply selected configuration to Claude Code with zero file I/O
- Work offline after initial indexing

## Features

- **Config Fragments**: Hooks and MCPs stored inline with complete configuration
- **Zero File I/O**: Apply command reads only from registry (sub-10ms performance)
- **Registry as single source of truth**: All component data stored locally
- **Interactive TUI**: Navigate with arrow keys, select individual hooks/MCPs
- **Support for all component types**: Commands, Agents, Skills, Hooks, MCPs
- **Local and remote sources**: Clone from Git URLs or use local paths
- **Matcher grouping**: Intelligently merges hooks with same (event, matcher) pairs

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Build the project
npm run build

# 3. Discover plugins
curator discover ./plugins

# 4. Select components (Interactive TUI)
curator select

# 5. Apply configuration to Claude Code
curator apply
```

## Installation

### Prerequisites

- Node.js 18+
- npm or yarn
- Git (for cloning remote plugins)

### From Source

```bash
# Clone repository
git clone <repo-url>
cd plugin-curator

# Install dependencies
npm install

# Build TypeScript
npm run build

# Run
./dist/cli.js --help
# Or use the curator alias if installed globally
curator --help
```

## Commands

### `curator discover [plugin-dir]`

Discover plugins and components in a directory. Generates `registry.json` with config fragments.

```bash
# Discover in default ./plugins directory
curator discover

# Discover in custom directory
curator discover /path/to/plugins

# Verbose output
curator discover --verbose

# Custom registry path
curator discover --registry ./my-registry.json
```

### `curator add-plugin <source>`

Add a single plugin from Git URL or local path.

```bash
# Remote (clones to ./plugins)
curator add-plugin https://github.com/user/my-plugin

# Local
curator add-plugin ../local-plugins/my-plugin

# Custom plugin directory
curator add-plugin <url> --plugin-dir ./custom-plugins

# Auto-overwrite existing
curator add-plugin <url> --overwrite

# Auto-skip existing
curator add-plugin <url> --skip
```

### `curator add-marketplace <source>`

Add all plugins from a marketplace.

```bash
# Remote (clones to ./marketplaces)
curator add-marketplace https://github.com/user/marketplace

# Local
curator add-marketplace ../local-marketplaces/my-marketplace

# Custom marketplace directory
curator add-marketplace <url> --marketplace-dir ./custom-dir

# Skip all prompts
curator add-marketplace <url> --yes
```

### `curator select`

Launch interactive TUI to select components. Generates `active-config.json`.

```bash
# Default (reads ./registry.json, writes ./active-config.json)
curator select

# Custom paths
curator select --registry ./my-registry.json --output ./my-config.json
```

**TUI Controls:**
- `↑↓` - Navigate
- `Space` - Toggle selection
- `Tab` - Next plugin
- `Enter` - Confirm and save
- `q` - Quit without saving

### `curator apply`

Apply selected configuration to Claude Code. Reads `active-config.json` and generates hooks and MCP files.

```bash
# Default (reads ./active-config.json)
curator apply

# Verbose output
curator apply --verbose

# Dry run (preview without writing)
curator apply --dry-run

# Custom paths
curator apply --config ./my-config.json --output ~/.claude/custom-dir
```

**Output:**
- `~/.claude/plugins/marketplaces/curated/hooks/hooks.json` - Merged hooks with matcher grouping
- `~/.claude/plugins/marketplaces/curated/.mcp.json` - Merged MCP servers

**Performance:** Sub-10ms execution with zero plugin file I/O

## Registry Format

**File:** `registry.json` (Version 1.0 with Config Fragments)

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "plugin-name",
      "source": "url-or-path",
      "commands": ["commands/file.md"],
      "agents": ["agents/file.md"],
      "skills": ["skills/folder"],
      "hooks": [
        {
          "id": "plugin-name:SessionStart:0",
          "event": "SessionStart",
          "config": {
            "type": "command",
            "matcher": "Edit",
            "command": "echo 'hook command'",
            "timeout": 5000
          }
        }
      ],
      "mcps": [
        {
          "id": "plugin-name:server-name",
          "name": "server-name",
          "config": {
            "command": "node",
            "args": ["server.js"],
            "env": {
              "API_KEY": "value"
            }
          }
        }
      ]
    }
  ]
}
```

**Components:**
- `commands`: Array of relative paths to `.md` files
- `agents`: Array of relative paths to `.md` files
- `skills`: Array of relative paths to folders (containing SKILL.md)
- `hooks`: Array of hook objects with **config fragments** (complete inline configuration)
- `mcps`: Array of MCP objects with **config fragments** (complete server configuration)

**Config Fragments Pattern:**
- Hooks and MCPs store complete configuration inline in registry
- Stable IDs enable TUI selection of individual hooks/MCPs
- Apply command requires zero file I/O (all data in registry)

## Migration Guide

### Upgrading to Config Fragments (v2.0+)

If you have an existing `registry.json` from v1.x (Python version or older TypeScript), you need to regenerate it:

**Why?** The new version uses **config fragments** - hooks and MCPs now store complete configuration inline instead of just names/paths. This enables:
- Zero file I/O during apply (10x faster)
- Individual hook/MCP selection in TUI
- Intelligent matcher grouping

**How to migrate:**

```bash
# 1. Backup old registry (optional)
cp registry.json registry.json.bak

# 2. Re-run discovery to regenerate with config fragments
curator discover ./plugins --verbose

# 3. Re-select components in TUI
curator select

# 4. Apply new configuration
curator apply --verbose
```

**What changed:**
- `hooks`: Was `string[]`, now `Hook[]` with `id`, `event`, and `config` object
- `mcps`: Was `string[]`, now `Mcp[]` with `id`, `name`, and `config` object
- Registry version stays `1.0` (backward compatible structure)
- All extra fields (timeout, env, args) are preserved via spread operators

**Migration is idempotent:** Safe to re-run discovery multiple times

## Component Discovery Rules

The curator automatically discovers components using these rules:

### Commands & Agents
- **Default**: Scans `commands/*.md` and `agents/*.md`
- **Override**: Use `commands` or `agents` field in plugin.json
- **Storage**: Relative paths from plugin root

### Skills
- **Default**: Scans `skills/*/SKILL.md` (folder containing SKILL.md)
- **Override**: Use `skills` field in plugin.json
- **Storage**: Folder paths (parent directory of SKILL.md)

### Hooks
- **Source**: Reads `hooks/hooks.json` or `settings.json`
- **Format**: Extracts `{event, command}` pairs
- **Flattening**: Converts nested hook structure to flat array

### MCPs
- **Source**: Reads `.mcp.json` in plugin root
- **Extraction**: Server names from `mcpServers` object keys

## Project Structure

```
plugin-curator/
├── src/
│   ├── cli.ts                    # Main CLI entry point
│   ├── commands/
│   │   ├── discover.ts           # Plugin discovery with config fragments
│   │   ├── add-plugin.ts         # Add single plugin
│   │   ├── add-marketplace.ts    # Add marketplace
│   │   ├── select.ts             # Component selection wrapper
│   │   └── apply.ts              # Apply configuration (NEW)
│   ├── lib/
│   │   ├── types.ts              # TypeScript interfaces (Hook, Mcp, etc.)
│   │   ├── registry.ts           # Registry operations
│   │   ├── git-ops.ts            # Git clone/pull operations
│   │   ├── errors.ts             # Custom error classes
│   │   └── filesystem.ts         # File utilities
│   └── select-blessed-v3.ts      # TUI implementation (Blessed)
├── tests/
│   ├── unit/                     # Unit tests
│   │   ├── matcher-grouping.test.ts  # CRITICAL: Matcher grouping tests
│   │   └── ...
│   └── integration/              # Integration tests
├── dist/                         # Compiled JavaScript (generated)
├── registry.json                 # Component registry (generated)
├── active-config.json            # Selected config (generated)
├── package.json                  # npm dependencies
├── tsconfig.json                 # TypeScript config
├── jest.config.js                # Jest test config
└── README.md                     # This file
```

## Development

### Running Tests

```bash
# All tests with coverage
npm test

# Unit tests only
npm test:unit

# Integration tests only
npm test:integration

# Watch mode
npm test:watch

# Specific test file
npm test -- matcher-grouping.test.ts
```

**Coverage Threshold:** 80% (branches, functions, lines, statements)

### Building

```bash
# TypeScript compilation
npm run build

# Watch mode (auto-rebuild)
npm run dev
```

### Code Statistics

- **Commands**: 5 (discover, add-plugin, add-marketplace, select, apply)
- **Discovery functions**: 5 (commands, agents, skills, hooks, mcps)
- **Test suites**: 20
- **Test cases**: 233+ (all passing)

## Troubleshooting

### Test Failures After Migration

**Issue:** Tests fail with `hook.config is not defined` or similar type errors

**Solution:** Run full rebuild:
```bash
npm run build
npm test
```

**Explanation:** Type definitions changed. Clean build ensures TypeScript compilation picks up new Hook/Mcp interfaces.

### Matcher Grouping Issues

**Issue:** Duplicate entries in `hooks.json` for same event+matcher

**Solution:** Verify the mergeHooks algorithm in `src/commands/apply.ts`:
- Check two-level grouping: first by `event`, then by `matcher`
- Ensure `matcher` normalization: `undefined` → `''`
- Review test: `tests/unit/matcher-grouping.test.ts`

**Debug:**
```bash
curator apply --dry-run --verbose
```

### Apply Command Not Found

**Issue:** `curator apply` not recognized

**Solution:** Rebuild and check CLI registration:
```bash
npm run build
./dist/cli.js apply --help
```

**Check:** `src/cli.ts` line 192-213 should have `registerApplyCommand`

### Type Errors During Build

**Issue:** `Property 'config' does not exist on type 'Hook'`

**Solution:** Verify type definitions in `src/lib/types.ts`:
```typescript
export interface Hook {
  id: string;
  event: string;
  config: {
    type: string;
    matcher?: string;
    command: string;
    [key: string]: any;
  };
}
```

### Performance Issues

**Issue:** Apply command takes >10ms

**Solution:**
1. Verify zero file I/O with strace:
```bash
strace -e openat curator apply 2>&1 | grep -v ".so" | grep "hooks\|mcp"
```
Should show NO reads of plugin source files.

2. Check registry size:
```bash
ls -lh registry.json active-config.json
```

**Expected:** Apply reads only `active-config.json` (no plugin files)

### Git Issues

**Error:** `✖ Git Error: Repository not found`

**Solution:** Check URL and authentication:
```bash
# Test clone manually
git clone <url>

# For private repos, ensure SSH key or token configured
```

### Invalid Registry Format

**Error:** `✖ Registry Error: Malformed registry.json`

**Solution:** Regenerate registry:
```bash
rm registry.json
curator discover ./plugins --verbose
```

### Empty Registry

**Error:** `Registry is empty`

**Solution:** Discover or add plugins first:
```bash
curator discover ./plugins
# OR
curator add-plugin <url-or-path>
```

## Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.x
- **CLI Framework**: [Commander.js](https://github.com/tj/commander.js)
- **TUI Framework**: [Blessed](https://github.com/chjj/blessed)
- **Git Operations**: [simple-git](https://github.com/steveukx/git-js)
- **Testing**: Jest + ts-jest
- **Build**: TypeScript compiler

## Documentation

- [Specification](.specify/SPEC.md) - Full requirements
- [Clarifications](.specify/CLARIFICATIONS.md) - Design decisions
- [Plan](.specify/PLAN.md) - Implementation plan
- [Tasks](.specify/TASKS.md) - Task breakdown

## License

See parent project license.

## Contributing

Contributions welcome! Please ensure:
- Code follows existing style
- Integration tests pass
- Documentation is updated
