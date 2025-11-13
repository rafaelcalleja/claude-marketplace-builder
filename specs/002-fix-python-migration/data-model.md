# Data Model: Discovery System

**Date**: 2025-11-13
**Purpose**: Define data structures for plugin component discovery

## Core Entities

### 1. Hook

Represents a registered callback triggered by an event.

**Fields**:
- `event` (string): Event name extracted from hooks.json object key (e.g., "SessionStart", "FileOpen")
- `command` (string): Shell command to execute when event fires

**Validation Rules**:
- Both fields MUST be non-empty strings
- Only hooks with `type === "command"` are included
- Event names are case-sensitive

**State Transitions**: N/A (immutable once extracted)

**Example**:
```json
{
  "event": "SessionStart",
  "command": "${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-start.sh"
}
```

**Source**: Flattened from nested hooks.json structure

### 2. PluginJson

Configuration metadata from `.claude-plugin/plugin.json`.

**Fields**:
- `name` (string, optional): Plugin display name (fallback: directory name)
- `commands` (string | string[], optional): Custom commands path or file list
- `agents` (string | string[], optional): Custom agents path or file list
- `skills` (string[], optional): Explicit list of skill directories
- `hooks` (string, optional): Custom path to hooks configuration file
- `mcpServers` (string, optional): Custom path to MCP configuration file

**Validation Rules**:
- File must be valid JSON if exists
- Missing file is acceptable (use defaults)
- Malformed JSON triggers warning but doesn't crash

**Defaults** (when fields missing):
- `name`: `basename(pluginPath)`
- `commands`: `"./commands/"`
- `agents`: `"./agents/"`
- `skills`: scan `skills/` directory
- `hooks`: try `hooks/hooks.json` then `settings.json`
- `mcpServers`: `".mcp.json"`

**Example**:
```json
{
  "name": "my-awesome-plugin",
  "commands": "./custom-commands/",
  "agents": ["agents/special.md", "agents/another.md"],
  "skills": ["skills/translator", "skills/summarizer"],
  "hooks": "./config/hooks.json",
  "mcpServers": "./mcp-config.json"
}
```

### 3. ComponentPath

Union type representing how to locate component files.

**Variants**:
- **String**: Directory path to glob for `*.md` files
- **Array**: Explicit list of file paths

**String Example**: `"./commands/"` → glob all `*.md` in that directory
**Array Example**: `["cmd1.md", "cmd2.md"]` → use exactly those files

**Path Resolution**:
- Relative paths: resolved against plugin root
- Absolute paths: made relative to plugin root
- All output paths are relative to plugin root

### 4. DiscoveryResult

Collection of discovered components for a single plugin.

**Fields**:
- `plugin` (Plugin): Full plugin metadata
- `warnings` (string[]): Non-fatal issues encountered

**Plugin Structure**:
```typescript
{
  name: string;
  source: string;
  commands: string[];
  agents: string[];
  skills: string[];
  hooks: Hook[];
  mcps: string[];
}
```

## Relationships

```
PluginJson (1) --reads--> (1) DiscoveryResult
  |
  +--configures--> Commands discovery
  +--configures--> Agents discovery
  +--configures--> Skills discovery
  +--configures--> Hooks discovery
  +--configures--> MCPs discovery

DiscoveryResult (1) --contains--> (0..n) Hook
DiscoveryResult (1) --contains--> (0..n) Command paths
DiscoveryResult (1) --contains--> (0..n) Agent paths
DiscoveryResult (1) --contains--> (0..n) Skill paths
DiscoveryResult (1) --contains--> (0..n) MCP server names
```

## State Transitions

### Plugin Discovery Lifecycle

1. **Unread** → Read plugin.json → **Configured**
2. **Configured** → Discover components → **Discovered**
3. **Discovered** → Add to registry → **Registered**

### Hook Flattening Process

1. **Raw** (nested structure in hooks.json)
2. **Parsed** (JSON object)
3. **Flattened** (array of {event, command} pairs)
4. **Filtered** (only type="command" hooks)
5. **Registered** (stored in Plugin.hooks array)

## Validation Rules

### Hook Validation
- ✓ Has event name (from object key)
- ✓ Has command string
- ✓ Type is "command" (others filtered out)

### PluginJson Validation
- ✓ Valid JSON syntax
- ⚠ Missing file → use defaults
- ⚠ Malformed JSON → log warning, use defaults

### ComponentPath Validation
- ✓ String: must be valid directory path
- ✓ Array: each element must be string
- ✓ Relative paths resolved against plugin root
- ✓ Absolute paths made relative to plugin root

### Skills Validation
- ✓ Directory must contain `SKILL.md` file
- ✗ Empty directories excluded
- ✗ Files without SKILL.md excluded

## Error Handling Strategy

| Scenario | Behavior | User Feedback |
|----------|----------|---------------|
| plugin.json missing | Use defaults | `⚠️ No plugin.json found, using directory name` |
| plugin.json malformed | Use defaults | `⚠️ Invalid plugin.json format` |
| hooks.json missing | Return `[]` | (silent) |
| hooks.json malformed | Return `[]` | (silent, already handled) |
| .mcp.json missing | Return `[]` | (silent) |
| skills/ missing | Return `[]` | (silent) |
| Custom path not found | Return `[]` | (silent) |

**Rationale**: Non-critical errors (missing optional files) fail silently. Critical errors (plugin.json parse failure) warn but don't crash.
