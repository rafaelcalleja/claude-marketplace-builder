# Tasks: Plugin Curator MVP

**Input**: Design documents from `.specify/`
**Prerequisites**: PLAN.md, SPEC.md, CLARIFICATIONS.md
**Estimated Effort**: 4-5 hours

**Tests**: Tests are NOT explicitly requested in this MVP - focus on implementation and manual validation.

**Organization**: Tasks organized by implementation phases to enable incremental development.

## Format: `[ID] [P?] [Phase] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Phase]**: Which phase this task belongs to (Setup, Discovery, CLI, TUI, Testing)
- Include exact file paths in descriptions

## Path Conventions

- Single Python project at repository root
- Main script: `curator.py`
- Config: `registry.json`
- Dependencies: `requirements.txt`

---

## Phase 1: Setup & Data Structures (30 min)

**Purpose**: Project initialization and basic registry infrastructure

**Goal**: Create Python environment and registry save/load functionality

**Independent Test**: Registry can be saved and loaded from disk

- [X] T001 [P] Create Python virtual environment in plugin-curator/
- [X] T002 [P] Create requirements.txt with typer>=0.9.0 and textual>=0.47.0
- [X] T003 Install Python dependencies: pip install typer textual
- [X] T004 [P] Create empty curator.py file as main entry point
- [X] T005 Implement load_registry() function in curator.py to read registry.json
- [X] T006 Implement save_registry() function in curator.py to write registry.json
- [X] T007 Test registry save/load: create, save, reload and verify

**Checkpoint**: Registry persistence working - can save and load plugin data

---

## Phase 2: Component Discovery (2 hours)

**Purpose**: Core infrastructure to discover all plugin components

**Goal**: Implement discovery functions for commands, agents, skills, hooks, and MCPs

**⚠️ CRITICAL**: All discovery functions must be complete before CLI commands can work

### Path Resolution

- [X] T008 Implement resolve_component_paths() to parse plugin.json paths with fallback to defaults

### Commands Discovery

- [X] T009 [P] Implement discover_commands() to glob *.md files from commands/ directory
- [X] T010 [P] Handle plugin.json commands field (array of specific files or directory path)
- [X] T011 [P] Return relative paths from plugin root

### Agents Discovery

- [X] T012 [P] Implement discover_agents() to glob *.md files from agents/ directory
- [X] T013 [P] Handle plugin.json agents field (same logic as commands)
- [X] T014 [P] Return relative paths from plugin root

### Skills Discovery

- [X] T015 [P] Implement discover_skills() to find folders containing SKILL.md
- [X] T016 [P] Scan skills/ directory recursively for */SKILL.md pattern
- [X] T017 [P] Return folder paths (parent of SKILL.md), not file paths
- [X] T018 [P] Handle plugin.json skills field override

### Hooks Discovery

- [X] T019 [P] Implement discover_hooks() to parse hooks.json or settings.json
- [X] T020 [P] Extract event → command pairs from nested hooks structure
- [X] T021 [P] Flatten to array of {event, command} objects
- [X] T022 [P] Handle plugin.json hooks field to locate hooks file

### MCPs Discovery

- [X] T023 [P] Implement discover_mcps() to parse .mcp.json
- [X] T024 [P] Extract server names (keys) from mcpServers object
- [X] T025 [P] Return array of server names
- [X] T026 [P] Handle plugin.json mcpServers field to locate MCP file

**Checkpoint**: All discovery functions working - can extract components from plugin directories

---

## Phase 3: CLI Commands (1 hour)

**Purpose**: Implement command-line interface for indexing plugins and marketplaces

**Goal**: Users can add plugins/marketplaces and generate registry.json

**Independent Test**: Can add plugin from local path and see components in registry.json

### Utility Functions

- [X] T027 [P] Implement is_url() helper to detect git URLs vs local paths
- [X] T028 Create Typer app instance with app = typer.Typer()

### add-plugin Command

- [X] T029 Implement add-plugin command to index single plugin
- [X] T030 Clone git repository to temp directory if URL provided
- [X] T031 Use local path directly if not URL
- [X] T032 Read .claude-plugin/plugin.json for metadata (name, version, etc)
- [X] T033 Call all discovery functions (commands, agents, skills, hooks, mcps)
- [X] T034 Build plugin entry dict with name, source, and all discovered components
- [X] T035 Update registry: remove old entry if exists, add new entry
- [X] T036 Save updated registry to disk
- [X] T037 Output summary: plugin name and component counts
- [X] T038 Cleanup temp directory if cloned

### add-marketplace Command

- [X] T039 Implement add-marketplace command to index all plugins from marketplace
- [X] T040 Clone marketplace repo to temp directory if URL provided
- [X] T041 Read .claude-plugin/marketplace.json for plugin list
- [X] T042 Iterate through plugins array and resolve relative paths
- [X] T043 Call add-plugin() for each plugin entry
- [X] T044 Output summary: marketplace name and total plugins indexed
- [X] T045 Cleanup temp directory if cloned

### select Command (Stub)

- [X] T046 Implement select command stub that checks registry not empty
- [X] T047 Show placeholder message: "TUI not implemented yet"
- [X] T048 Add if __name__ == "__main__": app() to enable CLI execution

**Checkpoint**: CLI commands working - can add plugins and marketplace from local/remote sources

---

## Phase 4: TUI Implementation (1-2 hours)

**Purpose**: Interactive terminal UI to select individual components

**Goal**: Users can navigate and select components, output selection to stdout

**Independent Test**: Launch TUI, navigate with arrow keys, select with space, confirm with enter

### Component Flattening

- [X] T049 Implement flatten_components() to convert registry into flat selectable list
- [X] T050 Generate unique ID for each component: {plugin}:{type}:{path}
- [X] T051 Create items with: plugin name, type, display name, path, unique ID
- [X] T052 Sort items by: plugin name, type, component name
- [X] T053 Return list of component dicts ready for display

### Textual TUI Widget

- [X] T054 [P] Create ComponentList widget extending textual.widgets.Static
- [X] T055 [P] Add cursor reactive property for navigation state
- [X] T056 [P] Add selected set for tracking checkbox state
- [X] T057 Implement refresh_display() to render list with checkboxes and cursor
- [X] T058 Handle up/down arrow keys (j/k) for navigation
- [X] T059 Handle space key to toggle checkbox selection
- [X] T060 Handle enter key to output selected IDs and exit
- [X] T061 Handle q/escape keys to exit without selection
- [X] T062 Display format: "[pointer] [checkbox] [plugin] type: name"

### TUI Application

- [X] T063 [P] Create CuratorApp class extending textual.app.App
- [X] T064 [P] Add Header and Footer widgets for UI structure
- [X] T065 [P] Add ComponentList widget with flattened items
- [X] T066 Wire TUI into select command: load registry, flatten, launch app
- [X] T067 Handle empty registry case with helpful error message

**Checkpoint**: TUI fully functional - can navigate, select, and output component IDs

---

## Phase 5: Testing & Polish (30 min)

**Purpose**: Validation, error handling, and documentation

**Goal**: Robust error handling and complete documentation

**Independent Test**: All error cases handled gracefully with helpful messages

### Error Handling

- [X] T068 [P] Add try/except for git clone failures with clear error message
- [X] T069 [P] Check git command exists before attempting clone
- [X] T070 [P] Handle invalid JSON gracefully in plugin.json/marketplace.json
- [X] T071 [P] Handle missing .claude-plugin directory with fallback to directory name
- [X] T072 [P] Handle missing component directories without crashing
- [X] T073 [P] Add error handling for registry save/load failures

### Integration Testing

- [X] T074 Create test script: test-integration.sh
- [X] T075 Test add-plugin with local plugin path
- [X] T076 Test add-marketplace with local marketplace path
- [X] T077 Verify registry.json contains correct data after each operation
- [X] T078 Manual test: Run select command and verify TUI navigation
- [X] T079 Manual test: Verify selected IDs print correctly to stdout

### Documentation

- [X] T080 [P] Update README.md with installation instructions
- [X] T081 [P] Add usage examples for all CLI commands
- [X] T082 [P] Document registry.json format and structure
- [X] T083 [P] Add troubleshooting section for common issues

**Checkpoint**: Production-ready MVP with error handling and documentation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Discovery (Phase 2)**: Depends on Setup (T001-T007) for registry infrastructure
- **CLI (Phase 3)**: Depends on Discovery (T008-T026) for component extraction
- **TUI (Phase 4)**: Depends on CLI (T027-T046) for registry data and flatten logic
- **Testing (Phase 5)**: Depends on all previous phases being functionally complete

### Within Each Phase

- **Setup**: T001-T003 can run in parallel, T004-T007 sequential
- **Discovery**: All discovery functions (T009-T026) can be implemented in parallel after T008
- **CLI**: Utility functions (T027-T028) parallel, then add-plugin sequential, then add-marketplace sequential
- **TUI**: Flattening (T049-T053) first, then widget (T054-T062) and app (T063-T067) can partially overlap
- **Testing**: Error handling tasks (T068-T073) parallel, then testing tasks sequential

### Parallel Opportunities

```bash
# Phase 1: Create files in parallel
Task: "Create requirements.txt with typer>=0.9.0 and textual>=0.47.0"
Task: "Create empty curator.py file as main entry point"

# Phase 2: Implement all discovery functions in parallel
Task: "Implement discover_commands() to glob *.md files from commands/ directory"
Task: "Implement discover_agents() to glob *.md files from agents/ directory"
Task: "Implement discover_skills() to find folders containing SKILL.md"
Task: "Implement discover_hooks() to parse hooks.json or settings.json"
Task: "Implement discover_mcps() to parse .mcp.json"

# Phase 5: Add error handling in parallel
Task: "Add try/except for git clone failures with clear error message"
Task: "Check git command exists before attempting clone"
Task: "Handle invalid JSON gracefully in plugin.json/marketplace.json"
```

---

## Implementation Strategy

### MVP Incremental Delivery

1. **Phase 1 Complete** → Can save/load registry
2. **Phase 2 Complete** → Can discover all plugin components
3. **Phase 3 Complete** → Can add plugins via CLI and generate registry
4. **Phase 4 Complete** → Full MVP with TUI selection
5. **Phase 5 Complete** → Production-ready with error handling

### Validation Checkpoints

After each phase, validate:
- Phase 1: `python -c "from curator import load_registry; print(load_registry())"`
- Phase 2: Test each discovery function with example plugin
- Phase 3: `python curator.py add-plugin ../plugins/example && cat registry.json`
- Phase 4: `python curator.py select` and test navigation
- Phase 5: Run integration test script

---

## Success Criteria

1. ✅ Registry save/load works correctly
2. ✅ All 5 discovery functions working (commands, agents, skills, hooks, mcps)
3. ✅ add-plugin works for local and remote (git) plugins
4. ✅ add-marketplace works for local and remote marketplaces
5. ✅ Registry contains all discovered paths (self-contained, offline capable)
6. ✅ TUI displays flat list with plugin name, type, and component name
7. ✅ TUI navigation works (↑↓, j/k, space, enter, q/escape)
8. ✅ Selected IDs print to stdout in correct format
9. ✅ Error handling for all failure cases
10. ✅ Complete documentation in README.md
11. ✅ Code is under 250 lines total

---

## Tech Stack

- **Language**: Python 3.11+
- **CLI Framework**: Typer (command-line interface)
- **TUI Framework**: Textual (terminal user interface)
- **Dependencies**: typer, textual
- **System Tools**: git CLI (for remote plugin cloning)
- **Data Format**: JSON (registry.json)

---

## Notes

- [P] tasks = different files/functions, no dependencies, can implement in parallel
- Focus on simple, functional code - avoid over-engineering
- Test after each phase completion - don't wait until end
- Registry is self-contained - works offline after indexing
- Component paths are relative to plugin root for portability
- Each phase builds on previous - maintain strict dependency order
- MVP goal: Under 250 lines of Python code total