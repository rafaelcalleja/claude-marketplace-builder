# Feature Specification: Fix Python Migration Gaps

**Feature Branch**: `002-fix-python-migration`
**Created**: 2025-11-13
**Status**: Draft
**Input**: Fix 5 critical Python migration bugs: hooks flattening, plugin.json support, MCP filename, skills validation, custom paths

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Hooks Discovery Works Correctly (Priority: P1)

A developer adds a plugin marketplace (like anthropics/claude-code) that contains hooks in the standard format (nested `{hooks: {EventName: [...]}}` structure). The system correctly discovers and flattens all hooks, extracting event names and commands, so they can be properly registered and executed.

**Why this priority**: Hooks are COMPLETELY BROKEN in current implementation. Without this fix, hooks won't work at all, making plugins that depend on hooks unusable.

**Independent Test**: Can be fully tested by running `add-marketplace` on anthropics/claude-code and verifying hooks are discovered in format `[{event, command}]` not raw matcher objects.

**Acceptance Scenarios**:

1. **Given** a plugin with hooks/hooks.json containing nested structure, **When** plugin is indexed, **Then** hooks are flattened to `[{event: "EventName", command: "cmd"}]` format
2. **Given** a plugin with hooks in settings.json, **When** plugin.json doesn't specify custom path, **Then** hooks are discovered from settings.json fallback
3. **Given** a plugin with plugin.json specifying custom hooks path, **When** plugin is indexed, **Then** hooks are read from custom path location
4. **Given** hooks.json with multiple events each having multiple matchers, **When** plugin is indexed, **Then** all hooks are flattened into single array with event names preserved
5. **Given** hooks with mixed types (command, shell, etc.), **When** plugin is indexed, **Then** only hooks with type="command" are included

---

### User Story 2 - plugin.json Configuration Respected (Priority: P1)

A developer creates a plugin with custom directory structure defined in `.claude-plugin/plugin.json`. The system reads this configuration file and uses the custom paths for discovering commands, agents, skills, hooks, and MCPs, rather than assuming default directory names.

**Why this priority**: Without plugin.json support, ANY plugin with custom layout will fail to be indexed correctly. This is critical functionality that was in Python but completely missing in TypeScript.

**Independent Test**: Create a plugin with plugin.json specifying custom paths, run add-plugin, verify all components discovered from custom locations.

**Acceptance Scenarios**:

1. **Given** plugin.json exists with custom commands path, **When** plugin is indexed, **Then** commands are discovered from specified directory not default
2. **Given** plugin.json with array of specific command files, **When** plugin is indexed, **Then** only listed files are included not whole directory
3. **Given** plugin.json with custom plugin name, **When** plugin is indexed, **Then** registry uses specified name not directory name
4. **Given** plugin.json missing, **When** plugin is indexed, **Then** system falls back to default paths and directory name
5. **Given** malformed plugin.json, **When** plugin is indexed, **Then** system logs warning and uses defaults without crashing

---

### User Story 3 - MCP Servers Discovered from Correct File (Priority: P2)

A developer adds a plugin that defines MCP servers in `.mcp.json` file (the standard plugin-specific config). The system finds and extracts MCP server names from this file, not from the global `claude_desktop_config.json`.

**Why this priority**: Current code looks in wrong location (global config instead of plugin config), causing MCP discovery to always fail.

**Independent Test**: Create plugin with `.mcp.json`, run add-plugin, verify MCP servers are discovered.

**Acceptance Scenarios**:

1. **Given** plugin with `.mcp.json` in root, **When** plugin is indexed, **Then** MCP server names are extracted from mcpServers object keys
2. **Given** plugin.json specifying custom MCP path, **When** plugin is indexed, **Then** MCP file is read from custom location
3. **Given** no .mcp.json file exists, **When** plugin is indexed, **Then** system returns empty MCP list without error

---

### User Story 4 - Only Valid Skills Counted (Priority: P2)

A developer adds a plugin with a skills/ directory containing some valid skill folders (with SKILL.md) and some empty or incomplete directories. The system only counts and indexes the directories that contain SKILL.md, ignoring invalid ones.

**Why this priority**: Current implementation counts ALL directories, leading to incorrect skill counts and potentially broken skill references.

**Independent Test**: Create plugin with mixed valid/invalid skill directories, run add-plugin, verify only directories with SKILL.md are counted.

**Acceptance Scenarios**:

1. **Given** skills/ directory with subdirectories containing SKILL.md, **When** plugin is indexed, **Then** only those directories are included in skills list
2. **Given** skills/ directory with empty subdirectories, **When** plugin is indexed, **Then** empty directories are excluded from skills list
3. **Given** plugin.json with explicit skills array, **When** plugin is indexed, **Then** specified skills are used regardless of SKILL.md presence
4. **Given** no skills/ directory exists, **When** plugin is indexed, **Then** system returns empty skills list

---

### User Story 5 - Custom Paths and File Arrays Supported (Priority: P3)

A developer creates a plugin that specifies commands as an array of specific files rather than a directory glob. The system correctly handles both array-based file lists and custom directory paths for commands and agents.

**Why this priority**: Enables advanced plugin configurations and precise control over which files are included, matching Python functionality.

**Independent Test**: Create plugin.json with commands as array of files, verify exact files are discovered.

**Acceptance Scenarios**:

1. **Given** plugin.json with commands as array `["file1.md", "file2.md"]`, **When** plugin is indexed, **Then** only specified files are included
2. **Given** plugin.json with agents as custom directory path, **When** plugin is indexed, **Then** agents are discovered from custom directory
3. **Given** plugin.json with absolute paths in file array, **When** plugin is indexed, **Then** paths are correctly resolved relative to plugin root

---

### Edge Cases

- What happens when plugin.json exists but contains invalid JSON?
- What happens when custom path in plugin.json points to non-existent directory?
- What happens when hooks.json has event with empty matchers array?
- What happens when skills/ has SKILL.md at root level instead of subdirectory?
- What happens when file array contains mix of relative and absolute paths?
- What happens when .mcp.json has no mcpServers key?

## Requirements *(mandatory)*

### Functional Requirements

**Problem 1: Hooks Discovery**
- **FR-001**: System MUST read hooks from `hooks/hooks.json` OR `settings.json` OR plugin.json custom path (try in that order)
- **FR-002**: System MUST flatten nested structure `{ hooks: { "EventName": [...] } }` into flat array of `{event, command}` objects
- **FR-003**: System MUST extract event name from object key and assign to each hook entry
- **FR-004**: System MUST filter to include only hooks where `type === "command"`
- **FR-005**: System MUST iterate through matchers array and hooks sub-array to extract all command hooks

**Problem 2: plugin.json Support**
- **FR-006**: System MUST attempt to read `.claude-plugin/plugin.json` before using defaults
- **FR-007**: System MUST pass plugin.json configuration object to all discovery functions (commands, agents, skills, hooks, mcps)
- **FR-008**: System MUST support custom path strings for all component types (e.g., `"commands": "./my-commands/"`)
- **FR-009**: System MUST support array-based file lists (e.g., `"commands": ["file1.md", "file2.md"]`)
- **FR-010**: System MUST extract plugin name from plugin.json if present, fallback to directory name if missing
- **FR-011**: System MUST handle malformed plugin.json gracefully (log warning, use defaults)

**Problem 3: MCP Discovery**
- **FR-012**: System MUST look for `.mcp.json` in plugin root directory, NOT `claude_desktop_config.json`
- **FR-013**: System MUST respect custom MCP path from plugin.json if specified
- **FR-014**: System MUST extract server names from `mcpServers` object by reading its keys
- **FR-015**: System MUST return empty array if .mcp.json doesn't exist (no error)

**Problem 4: Skills Validation**
- **FR-016**: System MUST only count directories containing `SKILL.md` file
- **FR-017**: System MUST use glob pattern `skills/*/SKILL.md` to find valid skills
- **FR-018**: System MUST extract parent directory path from each SKILL.md location
- **FR-019**: System MUST return parent directory paths relative to plugin root
- **FR-020**: System MUST skip empty directories in skills/ that lack SKILL.md

**Problem 5: Custom Paths**
- **FR-021**: Commands discovery MUST handle string (directory path) OR array (file list) from plugin.json
- **FR-022**: Agents discovery MUST handle string (directory path) OR array (file list) from plugin.json
- **FR-023**: When path is string, system MUST glob for *.md files in specified directory
- **FR-024**: When path is array, system MUST include only specified files
- **FR-025**: System MUST resolve relative paths against plugin root directory

### Key Entities

- **Hook**: Event-command pair `{event: string, command: string}` representing a registered callback
- **PluginJson**: Configuration object from `.claude-plugin/plugin.json` containing custom paths and metadata
- **ComponentPath**: Either a string (directory) or array of strings (file list) specifying where to find components
- **SkillDirectory**: Directory containing SKILL.md file, making it a valid skill

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 159 existing tests continue to pass after fixes
- **SC-002**: Anthropic claude-code marketplace hooks are discovered (3 plugins report hooks count > 0)
- **SC-003**: Hooks returned in correct format verified by comparing with Python output on same input
- **SC-004**: Skills count matches Python implementation on same plugin (only directories with SKILL.md)
- **SC-005**: plugin.json custom paths work for all component types (commands, agents, skills, hooks, mcps)
- **SC-006**: Array-based file lists produce exact same file lists as Python implementation
- **SC-007**: MCP discovery finds `.mcp.json` files and extracts server names correctly
- **SC-008**: Test coverage increases to include all 5 bug scenarios
- **SC-009**: Zero breaking changes - all existing plugins continue to work
- **SC-010**: Code behavior matches Python curator.py exactly on identical inputs
