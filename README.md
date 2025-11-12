# Plugin Curator

A lightweight CLI tool for curating Claude Code plugins by selecting individual components (commands, agents, skills, hooks, and MCPs).

## Overview

Plugin Curator allows you to:
- Index plugins and marketplaces (local or remote)
- Store all component paths in a self-contained registry
- Browse and select individual components via an interactive TUI
- Work offline after initial indexing

## Features

- **Registry as single source of truth**: All paths stored locally
- **Simple paths-based format**: No external dependencies after indexing
- **Interactive TUI**: Navigate with arrow keys, select with space
- **Support for all component types**: Commands, Agents, Skills, Hooks, MCPs
- **Local and remote sources**: Clone from Git URLs or use local paths

## Quick Start

```bash
cd plugin-curator

# 1. Setup virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Index a plugin
python curator.py add-plugin ../plugins/superclaude-framework

# 4. Select components (TUI)
python curator.py select
```

## Installation

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

## Commands

### `add-marketplace <url-or-path>`
Index all plugins from a marketplace.

```bash
# Remote
python curator.py add-marketplace https://github.com/user/marketplace

# Local
python curator.py add-marketplace ../.claude-plugin/marketplace.json
```

### `add-plugin <url-or-path>`
Index a single plugin.

```bash
# Remote
python curator.py add-plugin https://github.com/user/my-plugin

# Local
python curator.py add-plugin ../plugins/my-plugin
```

### `select`
Launch TUI to select components. Prints selected items to stdout.

```bash
python curator.py select

# Output:
# plugin:command:commands/exec-issue.md
# plugin:agent:agents/reviewer.md
# plugin:hook:SessionStart
```

## Registry Format

**File:** `registry.json`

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
      "hooks": [{"event": "Event", "command": "cmd"}],
      "mcps": ["server-name"]
    }
  ]
}
```

**Components:**
- `commands`: Paths to `.md` files
- `agents`: Paths to `.md` files
- `skills`: Paths to folders (with SKILL.md)
- `hooks`: Event → command pairs
- `mcps`: MCP server names

## Examples

See: `examples/registry-real.json`

## TUI Controls

When running `python curator.py select`:

- **Navigation**: `↑↓` arrow keys or `j/k` (vim-style)
- **Select/Deselect**: `Space` to toggle checkbox
- **Confirm**: `Enter` to output selected IDs and exit
- **Cancel**: `q` or `Esc` to exit without selection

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
├── curator.py           # Main CLI tool (~440 lines)
├── requirements.txt     # Python dependencies
├── registry.json        # Component registry (generated)
├── test-integration.sh  # Integration test script
├── README.md           # This file
├── .gitignore          # Git ignore patterns
└── venv/               # Virtual environment
```

## Development

### Running Tests

```bash
./test-integration.sh
```

This will:
1. Clean previous test data
2. Index test plugins
3. Verify registry contents
4. Display summary

### Code Statistics

- **Total lines**: ~440
- **Discovery functions**: 5 (commands, agents, skills, hooks, mcps)
- **CLI commands**: 3 (add-plugin, add-marketplace, select)
- **TUI components**: 2 (ComponentList, CuratorApp)

## Troubleshooting

### Git not found

**Error:** `✖ Git is not installed`

**Solution:** Install git:
```bash
# Ubuntu/Debian
sudo apt-get install git

# macOS
brew install git

# Windows - Download from https://git-scm.com/download/win
```

### Invalid registry.json

**Error:** `⚠️ Warning: Invalid registry.json`

**Solution:** Delete and re-index:
```bash
rm registry.json
python curator.py add-plugin /path/to/plugin
```

### Empty registry

**Error:** `⚠️ Registry is empty`

**Solution:** Add plugins first:
```bash
python curator.py add-plugin ../plugins/superclaude-framework
```

### No plugin.json found

**Warning:** `⚠️ No plugin.json found, using directory name`

**Explanation:** Not an error. The tool uses the directory name and scans default component locations.

## Tech Stack

- **Python**: 3.11+
- **CLI Framework**: [Typer](https://typer.tiangolo.com/)
- **TUI Framework**: [Textual](https://textual.textualize.io/)
- **System Tools**: git (for remote cloning)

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
