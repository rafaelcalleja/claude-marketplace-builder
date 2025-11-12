# Feature Specification: Active Config Generation

**Feature Branch**: `001-active-config-generation`
**Created**: 2025-11-12
**Status**: Draft
**Input**: Generate filtered registry (active-config.json) from user selections in npm run select

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Filter Registry from Visual Selection (Priority: P1)

A developer has indexed multiple plugins using curator.py and wants to create a project-specific configuration containing only the selected components. They run `npm run select`, visually choose the desired commands/agents/skills/hooks/mcps, and press ENTER to generate an `active-config.json` file that contains only the selected items from the full `registry.json`.

**Why this priority**: This is the core MVP functionality that enables per-project plugin profiles. Without this, users cannot create project-specific configurations.

**Independent Test**: Can be fully tested by running `npm run select`, selecting items, confirming with ENTER, and verifying that `active-config.json` exists and contains only selected components.

**Acceptance Scenarios**:

1. **Given** a valid registry.json with 3 plugins, **When** user selects 2 commands from plugin A and 1 skill from plugin B, **Then** active-config.json contains only those 3 components with full plugin metadata
2. **Given** a registry with multiple component types, **When** user selects an entire section (e.g., all COMMANDS), **Then** active-config.json includes all items from that section
3. **Given** registry.json exists, **When** user quits without selecting anything (Q key), **Then** no active-config.json is written

---

### User Story 2 - Preserve Catalog Integrity (Priority: P2)

A developer wants to maintain the full plugin catalog (registry.json) while having multiple project-specific configs. The system must never modify registry.json during the selection process - it should only read from it and write to active-config.json.

**Why this priority**: Ensures users can reselect different configurations without losing the master catalog. Critical for multi-project workflows.

**Independent Test**: Verify that registry.json checksum remains unchanged after running `npm run select` and generating active-config.json.

**Acceptance Scenarios**:

1. **Given** a registry.json with known checksum, **When** user runs npm run select and generates active-config.json, **Then** registry.json checksum remains identical
2. **Given** existing active-config.json, **When** user runs npm run select again with different selections, **Then** active-config.json is overwritten but registry.json is untouched

---

### User Story 3 - Format Compatibility (Priority: P3)

The generated active-config.json must maintain the same structure as registry.json so that downstream tools can consume it without modification. Both files should have identical schemas (version, plugins array with name/source/components).

**Why this priority**: Ensures consistency in the ecosystem and enables future tooling to work with both file types interchangeably.

**Independent Test**: Parse both files with the same JSON schema validator.

**Acceptance Scenarios**:

1. **Given** a selection of 2 plugins with various components, **When** active-config.json is generated, **Then** it validates against the same JSON schema as registry.json
2. **Given** a plugin with no selected components, **When** active-config.json is generated, **Then** that plugin is excluded from the output (empty plugins array entry is omitted)

---

### Edge Cases

- What happens when registry.json is empty or missing?
- How does the system handle malformed registry.json?
- What if user selects items but the source files no longer exist on disk?
- What happens when active-config.json already exists (overwrite, merge, prompt)?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST read registry.json to populate the TUI selector
- **FR-002**: System MUST filter registry.json based on selected component IDs
- **FR-003**: System MUST write filtered output to active-config.json in the current working directory
- **FR-004**: System MUST preserve the same JSON structure (version, plugins array) in active-config.json
- **FR-005**: System MUST exclude plugins that have zero selected components from active-config.json
- **FR-006**: System MUST NOT modify registry.json during the selection/export process
- **FR-007**: System MUST overwrite existing active-config.json without prompting
- **FR-008**: System MUST handle missing or malformed registry.json with clear error message

### Key Entities *(include if feature involves data)*

- **Registry**: Full catalog of all indexed plugins with all their components (registry.json)
- **ActiveConfig**: Filtered subset of Registry containing only user-selected components (active-config.json)
- **ComponentID**: Unique identifier in format "plugin:type:path" (e.g., "superclaude:command:analyze.md")
- **Plugin**: Entity containing name, source path, and arrays of components (commands, agents, skills, hooks, mcps)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can generate active-config.json in under 30 seconds including visual selection time
- **SC-002**: active-config.json file size is proportional to number of selected items (significantly smaller than registry.json when subset selected)
- **SC-003**: Generated active-config.json passes JSON validation using the same schema as registry.json
- **SC-004**: registry.json remains unmodified (verified by checksum comparison before/after)
- **SC-005**: System handles registry.json with 10+ plugins and 100+ total components without performance degradation
