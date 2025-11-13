# Research: Python Implementation Analysis

**Date**: 2025-11-13
**Purpose**: Extract correct algorithms from Python implementation to fix TypeScript migration bugs

**Source**: `.archive/python-backup/curator.py`

## Problem 1: Hooks Discovery (Lines 96-132)

### Python Implementation

```python
def discover_hooks(plugin_root: Path, plugin_json: dict) -> list[dict]:
    """Discover hooks from hooks.json or settings.json."""
    hooks_path = plugin_json.get("hooks")

    # Try plugin.json path first
    if hooks_path:
        hooks_file = (plugin_root / hooks_path).resolve()
    else:
        # Fallback: search for hooks.json or settings.json
        hooks_file = None
        for candidate in ["hooks/hooks.json", "settings.json"]:
            candidate_path = plugin_root / candidate
            if candidate_path.exists():
                hooks_file = candidate_path
                break

    if not hooks_file or not hooks_file.exists():
        return []

    try:
        # Parse hooks.json
        hooks_json = json.loads(hooks_file.read_text())
    except json.JSONDecodeError:
        return []

    # Flatten: event -> command pairs
    result = []
    for event, matchers in hooks_json.get("hooks", {}).items():
        for matcher_obj in matchers:
            for hook_obj in matcher_obj.get("hooks", []):
                if hook_obj.get("type") == "command":
                    result.append({
                        "event": event,
                        "command": hook_obj["command"]
                    })

    return result
```

### Key Algorithm

**Input Structure**:
```json
{
  "hooks": {
    "SessionStart": [{
      "matcher": "",
      "hooks": [{
        "type": "command",
        "command": "${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-start.sh"
      }]
    }]
  }
}
```

**Output Structure**:
```json
[
  {
    "event": "SessionStart",
    "command": "${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-start.sh"
  }
]
```

**Flattening Steps**:
1. Access `hooks_json.get("hooks", {})` → Dict[str, List]
2. Iterate `for event, matchers in ...items()`
3. For each matcher in matchers array
4. Access `matcher_obj.get("hooks", [])`
5. For each hook_obj in hooks array
6. Filter: `if hook_obj.get("type") == "command"`
7. Append `{event, command}` to result

### File Search Order
1. Custom path from `plugin_json.get("hooks")` if specified
2. Else try `hooks/hooks.json`
3. Else try `settings.json`
4. Return `[]` if none found

### Decision

**Adopt**: Exact Python flattening algorithm
**Rationale**: Current TypeScript implementation doesn't extract event names or filter by type
**Alternative Rejected**: Keep current implementation - BROKEN, hooks unusable

## Problem 2: plugin.json Reading (Lines 484-492)

### Python Implementation

```python
# Load plugin.json
plugin_json_path = plugin_root / ".claude-plugin" / "plugin.json"
if plugin_json_path.exists():
    plugin_json = json.loads(plugin_json_path.read_text())
    plugin_name = plugin_json.get("name", plugin_root.name)
else:
    typer.echo(f"⚠️  No plugin.json found, using directory name")
    plugin_json = {}
    plugin_name = plugin_root.name

# Discover all components
commands = discover_commands(plugin_root, plugin_json)
agents = discover_agents(plugin_root, plugin_json)
skills = discover_skills(plugin_root, plugin_json)
hooks = discover_hooks(plugin_root, plugin_json)
mcps = discover_mcps(plugin_root, plugin_json)
```

### Key Patterns

**Reading Strategy**:
1. Try `.claude-plugin/plugin.json`
2. If exists: parse JSON, use it
3. If not: use empty dict `{}`
4. Pass plugin_json to ALL discovery functions

**Name Resolution**:
- `plugin_name = plugin_json.get("name", plugin_root.name)`
- Fallback to directory name if not in JSON

**Error Handling**:
- Missing file: log warning, use defaults (don't crash)
- Malformed JSON: (not shown, but should catch JSONDecodeError)

### Decision

**Adopt**: Read plugin.json before discovery, pass to all functions
**Rationale**: TypeScript NEVER reads plugin.json - critical missing feature
**Alternative Rejected**: Keep hardcoded paths - breaks any plugin with custom layout

## Problem 3: MCP Discovery (Lines 135-152)

### Python Implementation

```python
def discover_mcps(plugin_root: Path, plugin_json: dict) -> list[str]:
    """Discover MCP server names from .mcp.json."""
    mcp_path = plugin_json.get("mcpServers")

    # Try plugin.json path first
    if mcp_path:
        mcp_file = (plugin_root / mcp_path).resolve()
    else:
        # Default: .mcp.json in root
        mcp_file = plugin_root / ".mcp.json"

    if not mcp_file.exists():
        return []

    try:
        # Parse and extract server names (keys)
        mcp_json = json.loads(mcp_file.read_text())
        return list(mcp_json.get("mcpServers", {}).keys())
    except json.JSONDecodeError:
        return []
```

### Key Points

**Filename**: `.mcp.json` NOT `claude_desktop_config.json`
- `.mcp.json` is plugin-specific
- `claude_desktop_config.json` is global user config

**Path Resolution**:
1. Try custom path from `plugin_json.get("mcpServers")`
2. Else default to `.mcp.json` in plugin root

**Extraction**:
```python
mcp_json.get("mcpServers", {}).keys()
```
Returns list of server names (the keys of mcpServers object)

### Decision

**Adopt**: Change filename to `.mcp.json`, use plugin.json custom path
**Rationale**: Current code looks in wrong location (global config)
**Alternative Rejected**: Keep `claude_desktop_config.json` - wrong file, will never find MCPs

## Problem 4: Skills Validation (Lines 74-93)

### Python Implementation

```python
def discover_skills(plugin_root: Path, plugin_json: dict) -> list[str]:
    """Discover skill folders (containing SKILL.md)."""
    skills_paths = plugin_json.get("skills")

    # If explicitly defined in plugin.json
    if skills_paths:
        return [str(Path(p)) for p in skills_paths]

    # Default: scan skills/ directory
    skills_dir = plugin_root / "skills"
    if not skills_dir.exists():
        return []

    # Find folders with SKILL.md
    skill_folders = []
    for skill_md in skills_dir.glob("*/SKILL.md"):
        folder = skill_md.parent
        skill_folders.append(str(folder.relative_to(plugin_root)))

    return skill_folders
```

### Key Algorithm

**Validation**: Only count directories with `SKILL.md`
- Glob pattern: `skills_dir.glob("*/SKILL.md")`
- Extract parent: `skill_md.parent`
- Make relative: `folder.relative_to(plugin_root)`

**Explicit Paths**:
- If `plugin_json.get("skills")` exists, use that list directly
- No SKILL.md validation for explicit paths

### Decision

**Adopt**: Use glob `skills/*/SKILL.md`, extract parent directories
**Rationale**: Current code counts ALL directories, includes invalid ones
**Alternative Rejected**: Count all directories - produces incorrect results

## Problem 5: Custom Paths (Lines 37-71)

### Python Commands Implementation

```python
def discover_commands(plugin_root: Path, plugin_json: dict) -> list[str]:
    """Discover command files."""
    commands_path = plugin_json.get("commands", "./commands/")

    # Handle array of specific files
    if isinstance(commands_path, list):
        return [str(Path(p).relative_to(plugin_root) if Path(p).is_absolute() else Path(p)) for p in commands_path]

    # Handle directory path
    commands_dir = (plugin_root / commands_path).resolve()
    if not commands_dir.exists():
        return []

    # Glob *.md files
    return [
        str(f.relative_to(plugin_root))
        for f in commands_dir.glob("*.md")
    ]
```

### Python Agents Implementation (Lines 57-71)

```python
def discover_agents(plugin_root: Path, plugin_json: dict) -> list[str]:
    """Discover agent files (same logic as commands)."""
    agents_path = plugin_json.get("agents", "./agents/")

    if isinstance(agents_path, list):
        return [str(Path(p).relative_to(plugin_root) if Path(p).is_absolute() else Path(p)) for p in agents_path]

    agents_dir = (plugin_root / agents_path).resolve()
    if not agents_dir.exists():
        return []

    return [
        str(f.relative_to(plugin_root))
        for f in agents_dir.glob("*.md")
    ]
```

### Key Algorithm

**Type Check**: `isinstance(commands_path, list)`

**If Array**:
```python
[str(Path(p).relative_to(plugin_root) if Path(p).is_absolute() else Path(p)) for p in commands_path]
```
- Handle absolute paths: make relative to plugin_root
- Handle relative paths: use as-is

**If String**:
- Resolve as directory path
- Glob for `*.md` files
- Make paths relative to plugin_root

**Default Values**:
- Commands: `"./commands/"`
- Agents: `"./agents/"`

### Decision

**Adopt**: Type check (array vs string), handle both cases
**Rationale**: TypeScript only supports string paths, array feature missing
**Alternative Rejected**: Only support strings - breaks plugins with explicit file lists

---

## Summary of Research Findings

| Problem | Python Approach | TypeScript Gap | Fix Required |
|---------|----------------|----------------|--------------|
| Hooks | Nested flattening with event extraction | Returns raw matchers, no event names | Implement 3-level iteration |
| plugin.json | Read before discovery, pass to all | Never reads file | Add readPluginJson() call |
| MCP | `.mcp.json` filename | `claude_desktop_config.json` | Change filename |
| Skills | Glob `*/SKILL.md`, extract parents | Glob `*` (all dirs) | Add SKILL.md requirement |
| Custom Paths | Type check array vs string | Only string supported | Add array handling |

## Test Data Sources

All Python test fixtures available in:
- `.archive/python-backup/tests/test_*.py`
- Real-world example: `marketplaces/anthropics/claude-code`

## Next Steps

Proceed to Phase 1 (Design) to create:
1. `data-model.md` - Entity definitions
2. `contracts/discovery-types.ts` - TypeScript interfaces
3. `quickstart.md` - TDD workflow guide
