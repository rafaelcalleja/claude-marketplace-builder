# Feature Specification: Config Fragments for Hooks and MCPs

**Feature Branch**: `003-config-fragments`
**Created**: 2025-11-13
**Status**: Draft
**Input**: User description: "Implement Config Fragments pattern for hooks and MCPs to store complete configuration inline, eliminating file re-reads during apply command and enabling individual component selection in TUI"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fast Apply Without File Re-reads (Priority: P1)

As a curator user, I want the apply command to install selected plugins instantly without re-reading source files, so that my workflow is fast and responsive even with many plugins.

**Why this priority**: This is the core value proposition - eliminating the performance bottleneck and code complexity caused by file re-reading during apply.

**Independent Test**: Can be fully tested by running `curator discover`, `curator select`, and `curator apply` and measuring execution time. Success means apply completes in under 10ms for 5 plugins with zero file I/O operations.

**Acceptance Scenarios**:

1. **Given** a registry with 5 plugins containing hooks and MCPs, **When** user runs `curator apply`, **Then** the command completes in under 10ms without reading any source plugin files
2. **Given** user has selected 10 hooks across 3 plugins, **When** apply command executes, **Then** all hooks are merged correctly without accessing hooks.json source files
3. **Given** user has selected 5 MCPs across 2 plugins, **When** apply command executes, **Then** all MCP configurations are written without accessing .mcp.json source files

---

### User Story 2 - Individual Hook/MCP Selection in TUI (Priority: P2)

As a curator user, I want to select individual hooks and MCPs in the interactive TUI rather than entire files, so that I have fine-grained control over which components are installed.

**Why this priority**: Enables precise control and better user experience, but the feature can still work with file-level selection if needed.

**Independent Test**: Can be tested by running `curator select` and verifying that hooks appear as individual items showing event name, matcher, and command. User can toggle individual hooks on/off.

**Acceptance Scenarios**:

1. **Given** a plugin with 3 hooks for different events, **When** user opens TUI with `curator select`, **Then** each hook appears as a separate selectable item showing event name and matcher
2. **Given** a plugin with 2 MCPs, **When** user opens TUI, **Then** each MCP appears as a separate item showing server name and command
3. **Given** user selects 2 out of 3 hooks from the same plugin, **When** user saves selection, **Then** only the 2 selected hooks are written to active-config.json
4. **Given** user has previously selected specific hooks, **When** plugin author reorders hooks in source file, **Then** user's previous selections remain stable (not broken by index changes)

---

### User Story 3 - Correct Multi-Hook Merging by Matcher (Priority: P1)

As a curator user, I want multiple hooks for the same event but different matchers to be preserved as separate entries, and multiple hooks for the same event AND matcher to be correctly grouped together, so that hook behavior matches the original plugin intent.

**Why this priority**: This is critical correctness requirement - incorrect merging breaks plugin functionality and user expectations.

**Independent Test**: Can be tested by selecting multiple hooks with same event name and applying them. Success means merged hooks.json preserves the original matcher grouping structure.

**Acceptance Scenarios**:

1. **Given** user selects 2 hooks with event "SessionStart" and matcher "Edit", **When** apply runs, **Then** merged hooks.json contains one SessionStart matcher entry with both commands in the hooks array
2. **Given** user selects 2 hooks with event "SessionStart", one with matcher "Edit" and one with matcher "Write", **When** apply runs, **Then** merged hooks.json contains two separate SessionStart matcher entries
3. **Given** user selects hook with empty/undefined matcher, **When** apply runs, **Then** merged hooks.json normalizes it to empty string and groups accordingly
4. **Given** user selects 3 hooks from different plugins but same (event, matcher) pair, **When** apply runs, **Then** all 3 commands are grouped under single matcher entry

---

### User Story 4 - Preserved Complete Configuration (Priority: P2)

As a curator user, I want all hook and MCP configuration fields (type, matcher, args, env, timeout) to be preserved during discovery and apply, so that no metadata is lost and plugins work as intended.

**Why this priority**: Important for correctness and future-proofing, but less critical than performance and basic functionality.

**Independent Test**: Can be tested by running discovery on a plugin with complex hook config (including matcher, type, timeout) and verifying all fields appear in registry.json.

**Acceptance Scenarios**:

1. **Given** a hook with type, matcher, command, and timeout fields, **When** discovery runs, **Then** all fields are stored in the hook's config object in registry.json
2. **Given** an MCP with command, args, and env fields, **When** discovery runs, **Then** all fields are stored in the MCP's config object in registry.json
3. **Given** plugin author adds new hook field in future (e.g., "shell"), **When** discovery runs with updated schema, **Then** new field is automatically captured without code changes

---

### Edge Cases

- What happens when two hooks have identical (event, matcher) pairs but different commands? They should be grouped together with both commands in the hooks array.
- What happens when matcher is undefined vs empty string? System should normalize both to empty string for consistent grouping.
- What happens when MCP server names collide across plugins? System uses last-write-wins behavior (same as current implementation).
- What happens when hook config contains future fields not yet in type definitions? System preserves them as-is in the config object.
- What happens when user re-runs discovery after plugin updates? New registry overwrites old one, preserving user selections in active-config.json remains unchanged unless user re-selects.
- What happens when registry.json contains hooks but plugin source files are deleted? Apply still works because config is self-contained (no source file reads needed).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST store complete hook configuration (id, event, config object with type, matcher, command) in registry.json during discovery
- **FR-002**: System MUST store complete MCP configuration (id, name, config object with command, args, env) in registry.json during discovery
- **FR-003**: System MUST generate stable IDs for hooks in format `{pluginName}:{event}:{index}` to enable consistent TUI selection
- **FR-004**: System MUST generate stable IDs for MCPs in format `{pluginName}:{mcpName}` to enable consistent TUI selection
- **FR-005**: System MUST preserve all hook fields (type, matcher, command, timeout, and any future fields) in the config object
- **FR-006**: System MUST preserve all MCP fields (command, args, env, and any future fields) in the config object
- **FR-007**: Apply command MUST merge hooks by grouping them by (event, matcher) pairs without reading source files
- **FR-008**: Apply command MUST normalize undefined/null matcher to empty string for consistent grouping
- **FR-009**: Apply command MUST output hooks.json in format: `{hooks: {EventName: [{matcher, hooks: [commands]}]}}`
- **FR-010**: Apply command MUST merge MCPs by copying config directly to .mcp.json without reading source files
- **FR-011**: Apply command MUST complete in under 10ms for 5 plugins with zero file I/O operations
- **FR-012**: TUI MUST display individual hooks showing event name, matcher, and command snippet
- **FR-013**: TUI MUST display individual MCPs showing server name and command
- **FR-014**: TUI MUST use hook.id and mcp.id (not array indices) for selection tracking to ensure stability
- **FR-015**: Discovery command MUST produce registry.json with same schema for backward compatibility (version 1.0)
- **FR-016**: Active-config.json MUST use same schema as registry.json (filtered subset of plugins)

### Key Entities

- **Hook Fragment**: Represents a single hook with complete configuration
  - id: Stable identifier in format `{pluginName}:{event}:{index}`
  - event: Event name (SessionStart, PreToolUse, etc.)
  - config: Object containing type, matcher, command, and all other fields from original hooks.json

- **MCP Fragment**: Represents a single MCP server with complete configuration
  - id: Stable identifier in format `{pluginName}:{mcpName}`
  - name: MCP server name (filesystem, postgres, etc.)
  - config: Object containing command, args, env, and all other fields from original .mcp.json

- **Registry**: Collection of discovered plugins with all components stored as config fragments
  - version: Schema version (1.0)
  - plugins: Array of Plugin objects with hook/MCP fragments

- **Active Config**: Filtered subset of registry containing only user-selected components
  - Same schema as Registry
  - Written by TUI when user saves selection
  - Read by apply command for installation

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Apply command executes in under 10ms for 5 plugins (20x faster than current 100ms baseline)
- **SC-002**: Apply command performs zero file I/O operations (100% reduction from current 6 reads)
- **SC-003**: Discovery and apply code combined is 58% smaller (reduced from 60 to 25 lines)
- **SC-004**: Registry.json size increases by no more than 3x compared to current flattened format (acceptable tradeoff: 300 bytes → 800 bytes per plugin)
- **SC-005**: TUI displays individual hooks and MCPs (not just file-level) with meaningful labels
- **SC-006**: User selections remain stable when plugin author reorders hooks in source files (no broken selections due to index changes)
- **SC-007**: 100% of hook fields are preserved during discovery-select-apply pipeline (no metadata loss)
- **SC-008**: 100% of MCP fields are preserved during discovery-select-apply pipeline (no metadata loss)
- **SC-009**: Merged hooks.json correctly groups multiple hooks by (event, matcher) pairs with all commands in hooks array
- **SC-010**: Migration from old registry to new registry completes in under 1 minute by running `curator discover`

## Assumptions *(mandatory)*

1. **Schema Versioning**: Registry schema version remains 1.0 for backward compatibility. Config fragments are additive changes (adding fields, not removing).

2. **ID Stability**: Hook IDs use index within plugin (not global index) to maintain stability when plugins are added/removed. Index changes only when hooks are reordered within same plugin.

3. **Matcher Normalization**: Empty string, null, and undefined matchers are all normalized to empty string for consistent grouping behavior.

4. **MCP Name Collisions**: When multiple plugins provide MCPs with same name, last-write-wins behavior is acceptable (same as current implementation). No namespacing needed yet.

5. **File System Performance**: Even with 100 plugins, registry.json size (≈80KB) is negligible for modern file systems. No compression needed.

6. **Discovery Re-runs**: Users understand that running `curator discover` regenerates registry.json from source plugins. Active-config.json (user selections) is never auto-regenerated.

7. **JSON Parsing Performance**: JSON.parse() performance for 80KB files is negligible (<1ms). No streaming parser needed.

8. **Hook Array Ordering**: Order of hooks within same (event, matcher) group is preserved but not guaranteed stable across discovery runs. Plugins should not depend on execution order.

9. **Type System**: TypeScript type definitions use `any` for config objects to allow forward compatibility with future fields. Runtime validation is not performed.

10. **Backward Compatibility**: Old registry.json format (flattened hooks) will not be automatically migrated. Users must re-run discovery to upgrade.

## Dependencies *(include if applicable)*

- **Codebase Dependencies**:
  - `src/lib/types.ts`: Hook and Mcp interfaces must be updated with id and config fields
  - `src/commands/discover.ts`: Hook and MCP discovery functions must wrap data in config objects
  - `src/commands/apply.ts`: Must be implemented (currently missing) with config-fragment-aware merging
  - `src/select-blessed-v3.ts`: TUI must use hook.id/mcp.id instead of array indices for selection

- **External Dependencies**:
  - No new npm packages required
  - Existing fast-glob, fs/promises, blessed packages are sufficient

## Out of Scope *(include if applicable)*

- **Automatic Migration**: Converting existing old-format registry.json to new format is out of scope. Users must re-run discovery.
- **MCP Namespacing**: Resolving MCP name collisions across plugins is out of scope. Last-write-wins is acceptable for now.
- **Runtime Validation**: Validating hook/MCP config schemas at runtime is out of scope. Type system provides compile-time hints only.
- **Compression**: Compressing registry.json to reduce file size is out of scope. File sizes are acceptable.
- **Hook Execution Order**: Guaranteeing stable execution order for hooks with same (event, matcher) is out of scope.
- **Versioning Strategy**: Handling breaking changes in hook/MCP config schemas is out of scope for this feature.
- **TUI Performance**: Optimizing TUI rendering for >100 plugins is out of scope (current target is 5-10 plugins).
- **Windows Testing**: While symlinks work cross-platform, exhaustive Windows testing is deprioritized (focus on Linux/macOS).

## Notes *(optional)*

### Related Research

This specification is based on comprehensive research documented in:
- `/docs/recommendation-summary.md` - Executive summary and decision matrix
- `/docs/quick-reference.md` - Quick implementation guide
- `/docs/registry-data-structure-alternatives.md` - Full analysis of 5 alternatives
- `/docs/apply-implementation-comparison.md` - Before/after code comparison

### Industry Patterns

Config Fragments pattern follows npm's "resolved dependencies" approach (package-lock.json), where complete dependency metadata is stored inline to eliminate re-fetching during install. This is proven at scale with millions of npm projects.

### Implementation Time Estimate

Based on research:
- Type updates: 5 minutes
- Discovery updates: 15 minutes
- Apply implementation: 10 minutes (25 lines of code)
- TUI updates: 15 minutes
- Testing: 30 minutes
- **Total: ~75 minutes** (conservative estimate including testing)

### Critical Correctness Issue

**Hook Merging by Matcher**: The most critical correctness requirement is FR-007/FR-008/FR-009 which specify grouping hooks by (event, matcher) pairs. This was identified during conversation as a bug in preliminary documentation where apply code was not grouping by matcher, causing duplicate matcher entries in merged hooks.json. The correct algorithm must:

1. Group hooks by `(event, matcher)` pairs
2. Normalize undefined/null matcher to `""`
3. Collect all commands for each unique `(event, matcher)`
4. Output format: `{hooks: {Event: [{matcher, hooks: [commands]}]}}`

Example of correct merging:
```
Input:
  - Hook A: event=SessionStart, matcher="Edit", command="cmd1"
  - Hook B: event=SessionStart, matcher="Edit", command="cmd2"
  - Hook C: event=SessionStart, matcher="Write", command="cmd3"

Output:
{
  "hooks": {
    "SessionStart": [
      {"matcher": "Edit", "hooks": [{"command": "cmd1"}, {"command": "cmd2"}]},
      {"matcher": "Write", "hooks": [{"command": "cmd3"}]}
    ]
  }
}
```
