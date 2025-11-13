# Feature Specification: Fix Python Migration Gaps

**Feature Branch**: `001-active-config-generation`
**Created**: 2025-11-13
**Status**: In Progress
**Input**: Fix 5 critical bugs from incomplete Python→TypeScript migration

## Problem Statement

The TypeScript migration from Python has **5 critical bugs** that break core functionality:

1. **Hooks format completely wrong** - Nested structure not flattened correctly
2. **plugin.json support missing** - Custom paths and metadata ignored
3. **MCP discovery uses wrong filename** - Looking for `claude_desktop_config.json` instead of `.mcp.json`
4. **Skills validation incomplete** - Counting all directories instead of only those with SKILL.md
5. **Custom paths unsupported** - Arrays and custom directory paths not handled

## Requirements

### Functional Requirements

**Problem 1: Hooks Discovery**
- FR-001: System MUST read hooks from `hooks/hooks.json` OR `settings.json` OR plugin.json custom path
- FR-002: System MUST flatten nested structure `{ hooks: { "EventName": [...] } }` into flat array
- FR-003: System MUST extract event name and command for each hook entry
- FR-004: System MUST filter only hooks with `type: "command"`
- FR-005: System MUST return format: `[{ event: "EventName", command: "cmd" }]`

**Problem 2: plugin.json Support**
- FR-006: System MUST read `.claude-plugin/plugin.json` if exists
- FR-007: System MUST use custom paths from plugin.json for all components
- FR-008: System MUST support array-based file lists (e.g., `["file1.md", "file2.md"]`)
- FR-009: System MUST extract plugin name from plugin.json (fallback to directory name)
- FR-010: System MUST pass plugin.json config to all discovery functions

**Problem 3: MCP Discovery**
- FR-011: System MUST look for `.mcp.json` NOT `claude_desktop_config.json`
- FR-012: System MUST respect custom MCP path from plugin.json
- FR-013: System MUST extract server names from `mcpServers` object keys

**Problem 4: Skills Validation**
- FR-014: System MUST only count directories containing `SKILL.md`
- FR-015: System MUST use glob pattern `skills/*/SKILL.md` to find valid skills
- FR-016: System MUST return parent directory paths relative to plugin root

**Problem 5: Custom Paths**
- FR-017: Commands discovery MUST support custom directory from plugin.json
- FR-018: Commands discovery MUST support array of specific files from plugin.json
- FR-019: Agents discovery MUST support custom directory from plugin.json
- FR-020: Agents discovery MUST support array of specific files from plugin.json

## Success Criteria

### Measurable Outcomes

- SC-001: All existing tests pass with new implementation
- SC-002: Anthropic claude-code marketplace hooks are discovered (3 plugins with hooks)
- SC-003: Hooks are in correct format: `[{ event, command }]` not raw matcher objects
- SC-004: Skills count only valid directories (with SKILL.md)
- SC-005: plugin.json custom paths are respected for all component types
- SC-006: Array-based file lists work for commands and agents
- SC-007: MCP discovery finds `.mcp.json` files
- SC-008: Code matches Python implementation behavior exactly

## Test Strategy

### Test-First Approach (TDD)

For each problem, MUST follow this order:
1. Write failing test that demonstrates the bug
2. Verify test fails with current implementation
3. Fix the code to make test pass
4. Verify all existing tests still pass
5. Document the fix

### Test Coverage Required

**Problem 1: Hooks Tests**
- Test hooks from `hooks/hooks.json` with nested structure
- Test hooks from `settings.json` fallback
- Test hooks from plugin.json custom path
- Test flattening of multiple events
- Test filtering by type="command"
- Test output format validation

**Problem 2: plugin.json Tests**
- Test reading plugin.json for metadata
- Test custom commands path
- Test custom agents path
- Test custom skills array
- Test custom hooks path
- Test custom MCP path
- Test fallback when plugin.json missing

**Problem 3: MCP Tests**
- Test discovery from `.mcp.json`
- Test custom path from plugin.json
- Test extraction of server names

**Problem 4: Skills Tests**
- Test only directories with SKILL.md counted
- Test empty skills directory
- Test skills without SKILL.md ignored

**Problem 5: Custom Paths Tests**
- Test commands from custom directory
- Test commands from file array
- Test agents from custom directory
- Test agents from file array

## Implementation Phases

### Phase 0: Setup
- Review Python implementation in `.archive/python-backup/curator.py`
- Document expected formats for each component type
- Create test fixtures matching Python test data

### Phase 1: Problem 1 - Hooks (CRITICAL)
1. Write tests for hook flattening
2. Fix `discoverHooks()` function
3. Remove `.claude/hooks.json` fallback (deprecated)
4. Verify with real-world marketplace

### Phase 2: Problem 2 - plugin.json (CRITICAL)
1. Write tests for plugin.json reading
2. Add `readPluginJson()` helper function
3. Modify `discoverPlugin()` to read and pass config
4. Update all discovery function signatures
5. Verify custom paths work

### Phase 3: Problem 3 - MCP Filename
1. Write test for `.mcp.json` discovery
2. Change filename in `discoverMcps()`
3. Add custom path support
4. Verify discovery works

### Phase 4: Problem 4 - Skills Validation
1. Write test for SKILL.md requirement
2. Add glob pattern for `skills/*/SKILL.md`
3. Extract parent directories
4. Verify only valid skills counted

### Phase 5: Problem 5 - Custom Paths
1. Write tests for arrays and custom dirs
2. Modify commands/agents discovery
3. Handle both string and array configs
4. Verify all path types work

## Edge Cases

- What if plugin.json exists but is malformed JSON?
- What if custom path in plugin.json points to non-existent directory?
- What if hooks.json has event with no matchers?
- What if skills directory has SKILL.md at root level?
- What if file array contains absolute paths?

## Compliance with Constitution

**Principle II: Test-Driven Development** ✅
- All fixes use TDD approach
- Integration tests cover complete workflows
- Manual testing documented

**Principle IV: Graceful Error Handling** ✅
- Malformed JSON handled with warnings
- Missing files return empty arrays (no crashes)
- Clear error messages guide resolution

**Principle V: Performance Efficiency** ✅
- Use glob patterns for efficiency
- Cache plugin.json reads per plugin
- No performance regression vs Python

**Version**: 1.0.0 | **Created**: 2025-11-13
