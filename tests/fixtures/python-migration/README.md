# Python Migration Test Fixtures

This directory contains test fixtures for validating the TypeScript migration from the Python implementation.

## Purpose

These fixtures ensure that the TypeScript implementation matches the Python behavior exactly for all discovery functions.

## Reference Implementation

The Python implementation is archived at `.archive/python-backup/curator.py`.

## Key Test Scenarios

### 1. Hooks Discovery (Problem 1)
- **Nested flattening**: Verify event names extracted from object keys
- **Type filtering**: Only hooks with `type === "command"` included
- **File search order**: custom path → hooks/hooks.json → settings.json

### 2. Plugin.json Support (Problem 2)
- **File reading**: Parse `.claude-plugin/plugin.json`
- **Name resolution**: Use plugin name from JSON or fallback to directory name
- **Error handling**: Missing file uses defaults, malformed JSON logs warning

### 3. MCP Discovery (Problem 3)
- **Correct filename**: `.mcp.json` NOT `claude_desktop_config.json`
- **Custom paths**: Support plugin.json mcpServers field
- **Server extraction**: Extract keys from mcpServers object

### 4. Skills Validation (Problem 4)
- **SKILL.md requirement**: Only count directories containing SKILL.md
- **Glob pattern**: `skills/*/SKILL.md` not `skills/*`
- **Explicit lists**: Support plugin.json skills array without validation

### 5. Custom Paths (Problem 5)
- **Array support**: Handle explicit file lists
- **String support**: Handle custom directory paths
- **Path resolution**: Relative paths resolved against plugin root

## Test Data Structure

Each problem has its own test plugin directory:
- `hooks-plugin/` - Test hooks flattening
- `mcp-plugin/` - Test MCP discovery
- `skills-plugin/` - Test skills validation
- `custom-paths-plugin/` - Test custom path configurations
