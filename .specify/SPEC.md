# Plugin Curator - MVP Specification

**Version:** 1.0.0
**Status:** Final
**Estimated Effort:** 4-5 hours

---

## Overview

**Purpose:** Curate Claude Code plugins by selecting individual components.

**Core Principle:** Registry as single source of truth. Simple paths-based format.

---

## Registry Format (Final)

### Structure

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "plugin-name",
      "source": "url-or-path",
      "commands": ["commands/file1.md", "commands/file2.md"],
      "agents": ["agents/file1.md", "agents/file2.md"],
      "skills": ["skills/folder1", "skills/folder2"],
      "hooks": [
        {"event": "EventName", "command": "script command"}
      ],
      "mcps": ["server-name1", "server-name2"]
    }
  ]
}
```

### Component Formats

#### Commands
**Format:** Array of paths to `.md` files
```json
"commands": [
  "commands/exec-issue.md",
  "commands/fix-review-point.md"
]
```

#### Agents
**Format:** Array of paths to `.md` files
```json
"agents": [
  "agents/github-issue-implementer.md",
  "agents/pr-reviewer.md"
]
```

#### Skills
**Format:** Array of paths to folders (containing `SKILL.md`)
```json
"skills": [
  "skills/create-git-worktree",
  "skills/high-quality-commit"
]
```

#### Hooks
**Format:** Array of `{event, command}` objects
```json
"hooks": [
  {
    "event": "SessionStart",
    "command": "node ${CLAUDE_PLUGIN_ROOT}/scripts/init.js"
  },
  {
    "event": "Stop",
    "command": "afplay /System/Library/Sounds/Funk.aiff"
  }
]
```

**Available Events:**
- SessionStart
- SessionEnd
- PreToolUse
- PostToolUse
- Notification
- UserPromptSubmit
- Stop
- SubagentStop
- PreCompact

#### MCPs
**Format:** Array of MCP server names
```json
"mcps": [
  "chrome-devtools",
  "serena",
  "next-devtools"
]
```

---

## CLI Commands

### `add-marketplace <url-or-path>`

**Behavior:**
1. Clone to temp (if URL) or use local path
2. Read `.claude-plugin/marketplace.json`
3. For each plugin in marketplace:
   - Call `add-plugin` with plugin source
4. Cleanup temp

**Example:**
```bash
python curator.py add-marketplace https://github.com/user/marketplace
```

---

### `add-plugin <url-or-path>`

**Behavior:**
1. Clone to temp (if URL) or use local path
2. Scan plugin structure:
   - Glob `commands/*.md`
   - Glob `agents/*.md`
   - Glob `skills/*/SKILL.md` (folder paths)
   - Parse `hooks.json` or `settings.json` → extract events
   - Parse `.mcp.json` → extract server names
3. Build plugin entry with all paths
4. Add to registry
5. Cleanup temp

**Example:**
```bash
python curator.py add-plugin https://github.com/user/my-plugin
```

**Output:**
```
✓ Indexed plugin-name
  - 5 commands
  - 3 agents
  - 2 skills
  - 4 hooks
  - 2 MCPs
```

---

### `select`

**Behavior:**
1. Load `registry.json`
2. Launch TUI with flat list
3. Display format: `[plugin] type: name`
4. User navigates and selects
5. Print selected items to stdout

**TUI Display:**
```
→ [x] [getty104] command: exec-issue
  [ ] [getty104] command: fix-review-point
  [x] [getty104] agent: github-issue-implementer
  [ ] [getty104] skill: create-git-worktree
  [x] [getty104] hook: SessionStart
  [ ] [getty104] mcp: chrome-devtools

↑↓: Navigate | Space: Toggle | Enter: Confirm
```

**Output (stdout):**
```
getty104:command:commands/exec-issue.md
getty104:agent:agents/github-issue-implementer.md
getty104:hook:SessionStart
```

---

## Discovery Rules

**Principio:** Usar paths de plugin.json si existen, sino usar defaults.

**plugin.json contiene:**
- Metadata (name, version, author, etc.) - Se usa
- Campos de componentes (commands, agents, etc.) - OPCIONALES

**Lógica de paths:**
- Si `plugin.json` tiene `commands` → usar ese path
- Si NO tiene `commands` → usar `commands/` (default)
- Mismo patrón para agents, skills, hooks, mcpServers

**Fallback a defaults:**
Los componentes se descubren usando directorios por defecto SOLO cuando:
- plugin.json no tiene el campo del componente

**Nota:** plugin.json debe existir con al menos `{"name": "plugin-name"}`

### Commands
- **Path:**
  - Si `plugin.json["commands"]` existe → usar ese
  - Si NO existe → usar `commands/` (default)
- **Glob:** `<path>/*.md`
- **Store:** Relative path from plugin root

### Agents
- **Directorio:** `agents/` (siempre)
- **Glob:** `agents/*.md`
- **Store:** Relative path from plugin root
- **Nota:** plugin.json NO afecta el escaneo

### Skills
- **Directorio:** `skills/` (siempre)
- **Glob:** `skills/*/SKILL.md`
- **Store:** Folder path (parent of SKILL.md)
- **Nota:** plugin.json NO afecta el escaneo

### Hooks
- Read: `hooks.json` or `settings.json`
- Parse: `hooks` object
- Extract: For each event → for each matcher → for each hook action
- Store: `{event, command}` pairs

**Example hooks.json:**
```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "node init.js"
          }
        ]
      }
    ]
  }
}
```

**Extracted:**
```json
[
  {"event": "SessionStart", "command": "node init.js"}
]
```

### MCPs
- Read: `.mcp.json`
- Parse: `mcpServers` object
- Extract: Server names (keys)
- Store: Array of names

**Example .mcp.json:**
```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest"]
    },
    "serena": {
      "command": "uvx",
      "args": ["serena-mcp-server"]
    }
  }
}
```

**Extracted:**
```json
["chrome-devtools", "serena"]
```

---

## Example Registry

See: `examples/registry-real.json`

---

## Success Criteria

1. ✅ Index local plugin correctly
2. ✅ Index remote plugin (clone temp, extract, cleanup)
3. ✅ Index local marketplace
4. ✅ Index remote marketplace
5. ✅ Registry contains all paths (no external dependencies after indexing)
6. ✅ Select works offline (reads registry only)
7. ✅ TUI flat list renders correctly
8. ✅ Navigation works (↑↓ Space Enter)
9. ✅ Selected items print to stdout
10. ✅ Code < 200 lines

---

## Tech Stack

- **Language:** Python 3.11+
- **CLI:** Typer
- **TUI:** Textual
- **Deps:** typer, textual
- **System:** git CLI (for remote cloning)

---

## Out of Scope

- ❌ Tree widget
- ❌ Filters/search
- ❌ Preview pane
- ❌ Component copying
- ❌ Export marketplace
- ❌ Update detection
