# Data Model: Active Config Generation

**Feature**: 001-active-config-generation
**Date**: 2025-11-12

## Overview

This document defines the data structures for the active config generation feature. Both `registry.json` (input) and `active-config.json` (output) share the same schema to ensure compatibility with downstream tooling.

## Core Entities

### Registry

The top-level container for plugin catalog data.

**Fields**:
- `version` (string, required): Schema version using semver format (e.g., "1.0")
- `plugins` (Plugin[], required): Array of plugin entries

**Validation Rules**:
- `version` must match pattern: `^\d+\.\d+$`
- `plugins` array may be empty but must exist
- Duplicate plugin names are permitted (last entry wins in conflict resolution)

**Relationships**:
- Contains 0..n Plugin entities

**State Transitions**: N/A (immutable after read)

---

### Plugin

Represents a single plugin with its discovered components.

**Fields**:
- `name` (string, required): Unique plugin identifier (e.g., "superclaude", "claudekit-skills")
- `source` (string, optional): Absolute filesystem path or git URL to plugin source
- `commands` (string[], optional): Array of relative paths to command markdown files
- `agents` (string[], optional): Array of relative paths to agent markdown files
- `skills` (string[], optional): Array of relative paths to skill directories
- `hooks` (Hook[], optional): Array of hook configurations
- `mcps` (string[], optional): Array of MCP server names

**Validation Rules**:
- `name` must be non-empty string
- All path arrays must contain strings if present
- Empty arrays `[]` are valid (represent plugin with no components of that type)
- `source` path must be absolute if it starts with `/` or drive letter (Windows)

**Relationships**:
- Parent: Registry (1 registry contains many plugins)
- Children: Commands, Agents, Skills, Hooks, MCPs (composition)

**State Transitions**: N/A (immutable after read)

---

### Hook

Represents a hook event trigger configuration.

**Fields**:
- `event` (string, required): Hook event name (e.g., "UserPromptSubmit", "ToolCall")
- `command` (string, optional): Slash command to execute (if hook type is "command")

**Validation Rules**:
- `event` must be non-empty string
- Additional fields may exist for other hook types (structure is extensible)

**Relationships**:
- Parent: Plugin (1 plugin contains many hooks)

**Index Identifier**: Hooks are uniquely identified by their array position within a plugin, as multiple hooks may share the same event name.

---

### ComponentID (Virtual Entity)

Not stored in JSON but used internally during filtering operations.

**Format**: `"{pluginName}:{componentType}:{componentPath}"`

**Examples**:
- `"superclaude:command:analyze.md"`
- `"claudekit-skills:agent:deep-research.md"`
- `"example-plugin:skill:canvas-design"`
- `"my-plugin:hook:UserPromptSubmit:0"` (note: hooks include array index)
- `"toolkit:mcp:tavily-remote"`

**Parsing Rules**:
- Split on `:` delimiter (maximum 3 parts)
- Part 1: Plugin name
- Part 2: Component type (one of: command, agent, skill, hook, mcp)
- Part 3: Component path or identifier
- For hooks: Part 3 format is `"{eventName}:{arrayIndex}"`

---

## JSON Schema

### Registry Schema

```typescript
interface Registry {
  version: string;           // Semver major.minor (e.g., "1.0")
  plugins: Plugin[];         // Array of plugin entries
}

interface Plugin {
  name: string;              // Plugin identifier
  source?: string;           // Absolute path or URL
  commands?: string[];       // Relative paths to *.md files
  agents?: string[];         // Relative paths to *.md files
  skills?: string[];         // Relative paths to skill directories
  hooks?: Hook[];            // Hook configurations
  mcps?: string[];           // MCP server names
}

interface Hook {
  event: string;             // Hook event name
  command?: string;          // Command to execute (if applicable)
  // ... other fields may exist
}
```

### Example: registry.json (Full Catalog)

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "superclaude",
      "source": "/home/user/.claude/plugins/superclaude",
      "commands": ["commands/analyze.md", "commands/build.md"],
      "agents": ["agents/refactoring-expert.md"],
      "skills": ["skills/sequential-thinking"],
      "hooks": [
        {"event": "UserPromptSubmit", "command": "/superclaude:help"}
      ],
      "mcps": ["tavily-remote", "grep-mcp"]
    },
    {
      "name": "claudekit-skills",
      "source": "/home/user/.claude/plugins/claudekit-skills",
      "commands": [],
      "agents": ["agents/deep-research-agent.md"],
      "skills": ["skills/ai-multimodal", "skills/databases"],
      "hooks": [],
      "mcps": []
    }
  ]
}
```

### Example: active-config.json (Filtered Subset)

User selected:
- superclaude: command "analyze.md", skill "sequential-thinking"
- claudekit-skills: agent "deep-research-agent.md"

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "superclaude",
      "source": "/home/user/.claude/plugins/superclaude",
      "commands": ["commands/analyze.md"],
      "agents": [],
      "skills": ["skills/sequential-thinking"],
      "hooks": [],
      "mcps": []
    },
    {
      "name": "claudekit-skills",
      "source": "/home/user/.claude/plugins/claudekit-skills",
      "commands": [],
      "agents": ["agents/deep-research-agent.md"],
      "skills": [],
      "hooks": [],
      "mcps": []
    }
  ]
}
```

**Key Observations**:
1. Schema structure identical to registry.json
2. Only 2 plugins included (both had selections)
3. Empty arrays explicitly present (not omitted)
4. Plugin metadata (name, source) preserved
5. Unselected component arrays are empty `[]`

---

## Data Flow

```text
┌─────────────────┐
│  registry.json  │  (Input: Full catalog with all plugins/components)
└────────┬────────┘
         │
         │ Read & Parse
         ▼
┌─────────────────┐
│  Registry obj   │  (In-memory representation)
└────────┬────────┘
         │
         │ Display in TUI
         ▼
┌─────────────────┐
│  User Selection │  (Set of ComponentIDs)
└────────┬────────┘
         │
         │ filterRegistry(registry, selectedIds)
         ▼
┌─────────────────┐
│ Filtered obj    │  (New Registry with only selected components)
└────────┬────────┘
         │
         │ Serialize & Write
         ▼
┌──────────────────┐
│active-config.json│  (Output: Project-specific configuration)
└──────────────────┘
```

---

## Filtering Algorithm

### Input
- `registry`: Full Registry object from registry.json
- `selectedIds`: Set<string> of ComponentIDs (e.g., `{"superclaude:command:analyze.md", ...}`)

### Output
- New Registry object containing only selected components

### Logic

```
FOR each plugin in registry.plugins:
  CREATE filteredPlugin with empty component arrays

  FOR each componentType (commands, agents, skills, hooks, mcps):
    FOR each component in plugin[componentType]:
      BUILD componentId from plugin.name + componentType + component
      IF componentId EXISTS IN selectedIds:
        ADD component to filteredPlugin[componentType]

  IF filteredPlugin has ANY non-empty component array:
    ADD filteredPlugin to output.plugins

RETURN output Registry
```

### Complexity
- **Time**: O(P × C) where P = plugins, C = avg components per plugin
- **Space**: O(P × S) where S = selected components (output size)

---

## Validation Requirements

### Pre-Write Validation

Before writing active-config.json, validate:

1. **Schema compliance**: All required fields present
2. **Type correctness**: version is string, plugins is array, etc.
3. **Non-empty plugins**: At least one plugin with selected components
4. **Path consistency**: All component paths are strings

### Post-Write Validation (Testing)

After writing active-config.json:

1. **File exists**: `fs.existsSync('active-config.json') === true`
2. **Valid JSON**: `JSON.parse(fileContent)` does not throw
3. **Schema match**: Parsed object matches Registry interface
4. **Content correctness**: Only selected components present

---

## Edge Cases

### Empty Selection
- **Scenario**: User presses ENTER with no selections
- **Behavior**: Do not write active-config.json, exit silently

### Partial Plugin Selection
- **Scenario**: User selects 1 command from a plugin with 10 commands
- **Behavior**: Plugin entry exists in output with 1-item commands array, other arrays empty

### All Components from One Type
- **Scenario**: User selects all commands across all plugins, nothing else
- **Behavior**: All plugins with commands appear in output, other arrays empty

### Plugin with No Selections
- **Scenario**: Plugin exists in registry but user selected nothing from it
- **Behavior**: Plugin is completely omitted from active-config.json

---

## Schema Evolution

### Backward Compatibility

When adding new component types:
- Add optional field to Plugin interface (e.g., `templates?: string[]`)
- Filtering logic automatically handles unknown fields (they become empty arrays)
- Old active-config.json files remain valid (missing fields treated as empty)

### Version Bumps

- **Major**: Breaking changes to required fields or structure
- **Minor**: New optional fields added
- **Patch**: Documentation or validation rule clarifications

Current version: `1.0` (initial release)
