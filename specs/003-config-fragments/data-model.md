# Data Model: Config Fragments

**Feature**: Config Fragments for Hooks and MCPs
**Branch**: `003-config-fragments`
**Date**: 2025-11-13

## Overview

This document defines the data structures for the Config Fragments pattern. The model stores complete hook and MCP configurations inline in registry.json, following npm's "resolved dependencies" pattern.

## Core Entities

### Hook Fragment

Represents a single hook with complete configuration embedded.

```typescript
interface Hook {
  id: string;              // Stable identifier: "{pluginName}:{event}:{index}"
  event: string;           // Event name: SessionStart, PreToolUse, etc.
  config: {                // Complete configuration wrapper
    type: string;          // Hook type: "command", "function", etc.
    matcher?: string;      // Tool matcher regex: "Edit|Write", undefined, etc.
    command: string;       // Shell command to execute
    timeout?: number;      // Optional timeout in milliseconds
    [key: string]: any;    // Forward compatibility for future fields
  };
}
```

**Constraints**:
- `id` MUST be unique within plugin scope
- `id` format MUST be `{pluginName}:{event}:{index}` where index is 0-based
- `event` MUST be non-empty string
- `config.command` MUST be non-empty string
- `config.matcher` MAY be undefined, empty string, or regex pattern
- Additional fields in `config` MUST be preserved (forward compatibility)

**Examples**:

```json
{
  "id": "security-guidance:PreToolUse:0",
  "event": "PreToolUse",
  "config": {
    "type": "command",
    "matcher": "Edit|Write|MultiEdit",
    "command": "python3 ${CLAUDE_PLUGIN_ROOT}/hooks/security_reminder_hook.py"
  }
}
```

```json
{
  "id": "explanatory:SessionStart:0",
  "event": "SessionStart",
  "config": {
    "type": "command",
    "command": "${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-start.sh"
  }
}
```

### MCP Fragment

Represents a single MCP server with complete configuration embedded.

```typescript
interface Mcp {
  id: string;              // Stable identifier: "{pluginName}:{mcpName}"
  name: string;            // MCP server name: "filesystem", "postgres", etc.
  config: {                // Complete server configuration
    command: string;       // Executable command
    args?: string[];       // Command arguments
    env?: Record<string, string>; // Environment variables
    [key: string]: any;    // Forward compatibility
  };
}
```

**Constraints**:
- `id` MUST be unique within plugin scope
- `id` format MUST be `{pluginName}:{mcpName}`
- `name` MUST be non-empty string (server identifier)
- `config.command` MUST be non-empty string
- `config.args` MAY be undefined or array of strings
- `config.env` MAY be undefined or key-value map
- Additional fields in `config` MUST be preserved (forward compatibility)

**Examples**:

```json
{
  "id": "security-guidance:filesystem",
  "name": "filesystem",
  "config": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"]
  }
}
```

```json
{
  "id": "database-tools:postgres",
  "name": "postgres",
  "config": {
    "command": "docker",
    "args": ["run", "postgres-mcp-server"],
    "env": {
      "POSTGRES_URL": "postgresql://localhost:5432/db"
    }
  }
}
```

### Plugin

Container for all discovered components from a plugin.

```typescript
interface Plugin {
  name: string;            // Plugin identifier (directory name)
  source: string;          // Absolute path to plugin directory
  commands?: string[];     // Relative paths to command files
  agents?: string[];       // Relative paths to agent files
  skills?: string[];       // Relative paths to skill directories
  hooks?: Hook[];          // Hook fragments (NEW)
  mcps?: Mcp[];            // MCP fragments (NEW)
}
```

**Constraints**:
- `name` MUST be unique within registry
- `source` MUST be absolute path to plugin directory
- Component arrays (commands, agents, skills) MUST contain relative paths
- `hooks` array MUST use new Hook interface with config fragments
- `mcps` array MUST use new Mcp interface with config fragments
- Empty arrays MAY be omitted or stored as `[]`

**Example**:

```json
{
  "name": "security-guidance",
  "source": "/path/to/plugins/security-guidance",
  "commands": ["commands/review-pr.md"],
  "agents": ["agents/security-auditor.md"],
  "skills": [],
  "hooks": [
    {
      "id": "security-guidance:PreToolUse:0",
      "event": "PreToolUse",
      "config": {
        "type": "command",
        "matcher": "Edit|Write|MultiEdit",
        "command": "python3 ${CLAUDE_PLUGIN_ROOT}/hooks/security_reminder_hook.py"
      }
    }
  ],
  "mcps": [
    {
      "id": "security-guidance:filesystem",
      "name": "filesystem",
      "config": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-filesystem"]
      }
    }
  ]
}
```

### Registry

Top-level container for all discovered plugins.

```typescript
interface Registry {
  version: string;         // Schema version: "1.0"
  plugins: Plugin[];       // Array of discovered plugins
}
```

**Constraints**:
- `version` MUST be "1.0" (semantic versioning for schema changes)
- `plugins` array MAY be empty
- Plugin names MUST be unique within array
- Schema is backward compatible (config fragments are additive)

**Example**:

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugins/security-guidance",
      "hooks": [...],
      "mcps": [...]
    },
    {
      "name": "pr-review-toolkit",
      "source": "/path/to/plugins/pr-review-toolkit",
      "commands": ["commands/review-pr.md"],
      "hooks": [],
      "mcps": []
    }
  ]
}
```

### Active Config

Filtered subset of registry containing only user-selected components.

```typescript
type ActiveConfig = Registry;  // Same schema as Registry
```

**Constraints**:
- MUST use identical schema as Registry
- Contains only selected plugins and components
- Plugins with no selected components MAY be omitted entirely
- Written by TUI when user saves selection
- Read by apply command for installation

**Example**:

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugins/security-guidance",
      "commands": [],
      "agents": [],
      "skills": [],
      "hooks": [
        {
          "id": "security-guidance:PreToolUse:0",
          "event": "PreToolUse",
          "config": {...}
        }
      ],
      "mcps": []
    }
  ]
}
```

## Relationships

```
Registry (1) ──────> (*) Plugin
                          │
                          ├──> (*) Hook Fragment
                          │       │
                          │       └──> (1) Config Object
                          │
                          └──> (*) MCP Fragment
                                  │
                                  └──> (1) Config Object
```

**Cardinality**:
- One Registry contains zero or more Plugins
- One Plugin contains zero or more Hook Fragments
- One Plugin contains zero or more MCP Fragments
- One Hook Fragment contains exactly one Config Object
- One MCP Fragment contains exactly one Config Object

## State Transitions

### Discovery Phase

```
Plugin Source Files
  │
  ├─> hooks/hooks.json ──┐
  │                      │
  └─> .mcp.json ─────────┼──> Discovery Process
                         │       │
                         │       ├─> Wrap config
                         │       ├─> Generate IDs
                         │       └─> Preserve fields
                         │
                         v
                   Hook/MCP Fragments ──> Registry JSON
```

### Selection Phase

```
Registry JSON
  │
  └──> TUI Display
         │
         ├─> User toggles hooks/mcps
         └─> User saves selection
               │
               v
         Active Config JSON (filtered registry)
```

### Apply Phase

```
Active Config JSON
  │
  ├──> Load plugins
  │
  ├──> Group hooks by (event, matcher)
  │     │
  │     └──> Merged hooks.json
  │
  └──> Merge MCPs by name
        │
        └──> Merged .mcp.json
```

## Validation Rules

### Hook Validation

1. **ID Format**: MUST match pattern `^[^:]+:[^:]+:\d+$`
2. **Event Name**: MUST be non-empty alphanumeric + underscores
3. **Config Command**: MUST be non-empty string
4. **Matcher**: If present, SHOULD be valid regex (not validated at runtime)
5. **Type**: SHOULD be "command" (other types future-proofing)

### MCP Validation

1. **ID Format**: MUST match pattern `^[^:]+:[^:]+$`
2. **Name**: MUST be valid identifier (alphanumeric + dashes/underscores)
3. **Config Command**: MUST be non-empty string
4. **Args**: If present, MUST be array of strings
5. **Env**: If present, MUST be object with string keys and string values

### Registry Validation

1. **Version**: MUST be "1.0"
2. **Plugins**: MUST be array (may be empty)
3. **Plugin Names**: MUST be unique within registry
4. **Source Paths**: SHOULD be absolute (relative paths discouraged)

## Data Size Analysis

**Per Plugin** (average):
- Without config fragments: ~300 bytes
- With config fragments: ~800 bytes
- Increase: 2.6x

**For 10 Plugins**:
- Total size: ~8KB
- Acceptable for in-memory operations

**For 100 Plugins**:
- Total size: ~80KB
- Still acceptable for modern systems

**Conclusion**: 2-3x size increase is negligible compared to performance benefits (20x faster apply, zero file I/O).

## Migration Strategy

### From Old Format (Flattened)

Old format example:
```json
{
  "hooks": [
    {"event": "PreToolUse", "command": "python3 ..."}
  ],
  "mcps": ["filesystem"]
}
```

**Migration Path**:
1. User runs `curator discover`
2. Discovery generates new format with config fragments
3. Old registry.json is overwritten
4. User re-runs `curator select` to create new active-config.json

**No automatic migration** - regeneration is the simplest and safest approach.

### Backward Compatibility

**Schema Version**: Remains 1.0
- Structure is identical (plugins array)
- Config fragments are additive (new fields, not removing old ones)
- Semantic versioning applies to schema, not data format

**Breaking Changes** (would require version 2.0):
- Removing `event` or `command` fields
- Changing `plugins` from array to object
- Renaming `hooks` or `mcps` keys

## Forward Compatibility

### Adding New Fields

Example: Future hook field `shell`

```json
{
  "id": "plugin:Event:0",
  "event": "Event",
  "config": {
    "type": "command",
    "command": "cmd",
    "shell": "/bin/bash"  // NEW field
  }
}
```

**Handling**:
- Discovery: `...hookObj` spreads all fields into config
- Apply: `...hook.config` preserves all fields in output
- No code changes required

### Type Safety

TypeScript uses `[key: string]: any` for forward compatibility:

```typescript
config: {
  type: string;
  command: string;
  [key: string]: any;  // Allows future fields
}
```

**Tradeoff**: Less type safety for better extensibility. Acceptable for CLI tool with JSON serialization.

## References

- Feature Spec: [spec.md](./spec.md)
- Implementation Plan: [plan.md](./plan.md)
- Type Definitions: `src/lib/types.ts`
- Discovery Logic: `src/commands/discover.ts`
- Apply Logic: `src/commands/apply.ts`
