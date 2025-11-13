# plugin.json Reference

Complete reference for `.claude-plugin/plugin.json` configuration file.

## Schema

```typescript
{
  // Plugin Metadata (all optional)
  "name"?: string,
  "description"?: string,
  "version"?: string,
  "author"?: {
    "name": string,
    "email"?: string
  },

  // Custom Component Paths (all optional)
  "commands"?: string | string[],
  "agents"?: string | string[],
  "skills"?: string[],
  "hooks"?: string,
  "mcpServers"?: string
}
```

---

## Field Reference

### Metadata Fields

#### `name`
- **Type**: `string`
- **Optional**: Yes
- **Default**: Directory name
- **Description**: Plugin display name

**Example**:
```json
{
  "name": "my-awesome-plugin"
}
```

#### `description`
- **Type**: `string`
- **Optional**: Yes
- **Description**: Plugin description for documentation

#### `version`
- **Type**: `string` (semver recommended)
- **Optional**: Yes
- **Description**: Plugin version

#### `author`
- **Type**: `object`
- **Optional**: Yes
- **Fields**:
  - `name` (string, required)
  - `email` (string, optional)

---

### Custom Path Fields

#### `commands`
- **Type**: `string | string[]`
- **Optional**: Yes
- **Default**: `./commands/` (scan for `*.md`)
- **Description**: Custom location for slash commands

**String (directory path)**:
```json
{
  "commands": "./my-commands/"
}
```
Scans `my-commands/*.md` recursively.

**Array (explicit file list)**:
```json
{
  "commands": [
    "./commands/deploy.md",
    "./special/commit.md",
    "./utils/helper.md"
  ]
}
```
Uses only specified files.

**Behavior**:
- If field is **missing**: Scans `./commands/*.md`
- If field is **string**: Scans specified directory for `*.md`
- If field is **array**: Uses exact file list

---

#### `agents`
- **Type**: `string | string[]`
- **Optional**: Yes
- **Default**: `./agents/` (scan for `*.md`)
- **Description**: Custom location for agent definitions

**Same behavior as `commands`**.

**Examples**:
```json
// Custom directory
{
  "agents": "./src/agents/"
}

// Explicit files
{
  "agents": [
    "./agents/reviewer.md",
    "./agents/tester.md"
  ]
}
```

---

#### `skills`
- **Type**: `string[]`
- **Optional**: Yes
- **Default**: Scans `./skills/*/SKILL.md`
- **Description**: Explicit list of skill directory paths

**Array (explicit directories)**:
```json
{
  "skills": [
    "./skills/python-expert",
    "./skills/web-dev",
    "./custom/my-skill"
  ]
}
```

**Behavior**:
- If field is **missing**: Scans `skills/` for directories containing `SKILL.md`
- If field is **present**: Uses exact directory list (no validation)

**Important**: When specified, the system does NOT validate for `SKILL.md` presence.

---

#### `hooks`
- **Type**: `string`
- **Optional**: Yes
- **Default**: Searches `hooks/hooks.json` → `settings.json`
- **Description**: Custom path to hooks configuration file

**Example**:
```json
{
  "hooks": "./config/my-hooks.json"
}
```

**Behavior**:
- If field is **missing**:
  1. Tries `./hooks/hooks.json`
  2. Falls back to `./settings.json`
- If field is **present**: Uses specified file path

**Hooks file format**:
```json
{
  "hooks": {
    "EventName": [
      {
        "matcher": "pattern",
        "hooks": [
          {
            "type": "command",
            "command": "/my-command"
          }
        ]
      }
    ]
  }
}
```

---

#### `mcpServers`
- **Type**: `string`
- **Optional**: Yes
- **Default**: `./.mcp.json`
- **Description**: Custom path to MCP servers configuration file

**Example**:
```json
{
  "mcpServers": "./config/mcp.json"
}
```

**Behavior**:
- If field is **missing**: Uses `./.mcp.json` in plugin root
- If field is **present**: Uses specified file path

**MCP file format**:
```json
{
  "mcpServers": {
    "server-name-1": { /* config */ },
    "server-name-2": { /* config */ }
  }
}
```

Server names are extracted from object keys.

---

## Complete Examples

### Example 1: Minimal (Defaults Only)

```json
{
  "name": "simple-plugin",
  "version": "1.0.0"
}
```

**Resulting structure expected**:
```
simple-plugin/
├── .claude-plugin/
│   └── plugin.json
├── commands/         ← Auto-scanned
├── agents/           ← Auto-scanned
└── skills/           ← Auto-scanned for */SKILL.md
```

---

### Example 2: Custom Commands Directory

```json
{
  "name": "custom-commands",
  "commands": "./src/commands/"
}
```

**Structure**:
```
custom-commands/
├── .claude-plugin/
│   └── plugin.json
├── src/
│   └── commands/     ← Scanned (custom path)
│       ├── cmd1.md
│       └── cmd2.md
└── commands/         ← IGNORED (not default anymore)
```

---

### Example 3: Explicit File Lists

```json
{
  "name": "explicit-files",
  "commands": [
    "./commands/deploy.md",
    "./utils/helper.md"
  ],
  "agents": [
    "./agents/reviewer.md"
  ]
}
```

**Only specified files are included, no directory scanning.**

---

### Example 4: Mixed Default and Custom

```json
{
  "name": "mixed-plugin",
  "commands": "./custom-commands/",
  "skills": ["./my-skills/skill1", "./my-skills/skill2"]
}
```

**Behavior**:
- `commands`: Scans `./custom-commands/*.md` (custom)
- `agents`: Scans `./agents/*.md` (default)
- `skills`: Uses explicit list (custom)
- `hooks`: Searches `hooks/hooks.json` → `settings.json` (default)
- `mcpServers`: Uses `./.mcp.json` (default)

---

### Example 5: Fully Custom Paths

```json
{
  "name": "fully-custom",
  "commands": "./src/commands/",
  "agents": "./src/agents/",
  "skills": ["./src/skills/skill1"],
  "hooks": "./config/hooks.json",
  "mcpServers": "./config/mcp.json"
}
```

**All paths are custom, no defaults used.**

---

## Path Resolution Rules

### Relative Paths
All paths are resolved **relative to plugin root** (parent of `.claude-plugin/`).

**Example**:
```
plugin-root/
├── .claude-plugin/
│   └── plugin.json    ← "./my-dir/" resolves from plugin-root/
└── my-dir/
```

### Absolute Paths
When array contains absolute paths, they're converted to relative:

```json
{
  "commands": [
    "/home/user/plugin/commands/cmd.md"
  ]
}
```

Becomes: `commands/cmd.md` (relative to plugin root)

---

## Default Scanning Behavior

| Field | Default Behavior |
|-------|-----------------|
| `commands` | Glob `commands/**/*.md` |
| `agents` | Glob `agents/**/*.md` |
| `skills` | Glob `skills/*/SKILL.md` (parent dirs) |
| `hooks` | Try `hooks/hooks.json` → `settings.json` |
| `mcpServers` | Try `.mcp.json` |

---

## Validation

### What Gets Validated
- ✅ `skills`: Only directories with `SKILL.md` when using default scan
- ✅ `hooks`: Must have `type === "command"` to be included
- ✅ JSON syntax in plugin.json, hooks files, MCP files

### What Does NOT Get Validated
- ❌ File existence when using explicit arrays
- ❌ `SKILL.md` presence when using explicit `skills` array
- ❌ Command/agent file content

**Rationale**: Explicit configuration is trusted. Validation only applies to auto-discovery.

---

## Migration from Python

This schema matches the Python `curator.py` implementation exactly:

| Python | TypeScript | Status |
|--------|-----------|--------|
| `plugin_json.get("commands")` | `pluginJson.commands` | ✅ Identical |
| `isinstance(path, list)` | `Array.isArray(path)` | ✅ Identical |
| `glob("*.md")` | `fast-glob("**/*.md")` | ✅ Identical |
| Hooks flattening (3-level) | Hooks flattening (3-level) | ✅ Identical |
| `.mcp.json` filename | `.mcp.json` filename | ✅ Identical |

---

## See Also

- [CUSTOM_PATHS_EXAMPLES.md](../examples/CUSTOM_PATHS_EXAMPLES.md) - More examples
- [SCANNING_RULES.md](../examples/SCANNING_RULES.md) - Discovery algorithm details
- [spec.md](../specs/002-fix-python-migration/spec.md) - Feature specification
