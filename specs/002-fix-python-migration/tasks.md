# Tasks: Fix Python Migration Gaps

**Input**: Design documents from `/specs/002-fix-python-migration/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: ✅ **TDD APPROACH** - All tasks follow test-first methodology per spec requirements

**Organization**: Tasks are grouped by user story (5 problems) to enable independent implementation and testing

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US5 for problems 1-5)
- Include exact file paths in descriptions

## Path Conventions

- Single project: `src/`, `tests/` at repository root
- Reference: `.archive/python-backup/curator.py` for correct behavior

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare test environment and reference materials

- [X] T001 Create test fixtures directory: `tests/fixtures/python-migration/`
- [X] T002 [P] Extract Python test data from `.archive/python-backup/curator.py` to reference file
- [X] T003 [P] Update Hook interface in `src/lib/types.ts` per contracts/discovery-types.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core changes that ALL user stories depend on - MUST complete before any problem fixes

**⚠️ CRITICAL**: Problem 2 (plugin.json) blocks all other fixes since they all need pluginJson parameter

### Problem 2: plugin.json Support (Priority: P1) - FOUNDATIONAL

**Goal**: Read `.claude-plugin/plugin.json` and pass config to all discovery functions

**Independent Test**: Create plugin with plugin.json specifying custom paths, verify all components discovered from custom locations

#### Tests for Problem 2 (TDD - Write FIRST)

- [X] T004 [P] [US2] Test: readPluginJson() returns correct config in `tests/unit/discover.test.ts`
- [X] T005 [P] [US2] Test: readPluginJson() handles missing file in `tests/unit/discover.test.ts`
- [X] T006 [P] [US2] Test: readPluginJson() handles malformed JSON in `tests/unit/discover.test.ts`
- [X] T007 [P] [US2] Test: plugin name from plugin.json in `tests/integration/discover.test.ts`
- [X] T008 [P] [US2] Test: fallback to directory name in `tests/integration/discover.test.ts`

#### Implementation for Problem 2

- [X] T009 [US2] Create readPluginJson() helper function in `src/commands/discover.ts`
- [X] T010 [US2] Modify discoverPlugin() to call readPluginJson() in `src/commands/discover.ts`
- [X] T011 [US2] Update discoverPlugin() to use plugin name from JSON in `src/commands/discover.ts`
- [X] T012 [US2] Add pluginJson parameter to discoverHooks() signature in `src/commands/discover.ts`
- [X] T013 [US2] Add pluginJson parameter to discoverMcps() signature in `src/commands/discover.ts`
- [X] T014 [US2] Add pluginJson parameter to discoverSkills() signature in `src/commands/discover.ts`
- [X] T015 [US2] Add pluginJson parameter to discoverCommands() signature in `src/commands/discover.ts`
- [X] T016 [US2] Add pluginJson parameter to discoverAgents() signature in `src/commands/discover.ts`
- [X] T017 [US2] Run all existing tests to verify no regressions

**Checkpoint**: Foundation ready - plugin.json reading works, all discovery functions accept pluginJson parameter

---

## Phase 3: User Story 1 - Hooks Discovery (Priority: P1) 🎯

**Goal**: Correctly flatten nested hooks structure and extract {event, command} pairs

**Independent Test**: Run add-marketplace on anthropics/claude-code, verify hooks discovered in format `[{event, command}]` not raw matcher objects

### Tests for User Story 1 (TDD - Write FIRST, ensure they FAIL)

- [X] T018 [P] [US1] Test fixture: Create hooks/hooks.json with nested structure in `tests/fixtures/python-migration/hooks-plugin/`
- [X] T019 [P] [US1] Test: Hooks flattened correctly in `tests/integration/discover.test.ts`
- [X] T020 [P] [US1] Test: Event names extracted from object keys in `tests/integration/discover.test.ts`
- [X] T021 [P] [US1] Test: Only type="command" hooks included in `tests/integration/discover.test.ts`
- [X] T022 [P] [US1] Test: Multiple events with multiple matchers flattened in `tests/integration/discover.test.ts`
- [X] T023 [P] [US1] Test: Hooks from settings.json fallback in `tests/integration/discover.test.ts`
- [X] T024 [P] [US1] Test: Hooks from custom path (plugin.json) in `tests/integration/discover.test.ts`

### Implementation for User Story 1

- [X] T025 [US1] Rewrite discoverHooks() flattening algorithm per research.md in `src/commands/discover.ts`
- [X] T026 [US1] Implement 3-level iteration: events → matchers → hooks in `src/commands/discover.ts`
- [X] T027 [US1] Extract event name from Object.keys() in `src/commands/discover.ts`
- [X] T028 [US1] Filter hooks by type === "command" in `src/commands/discover.ts`
- [X] T029 [US1] Update file search order: custom path → hooks/hooks.json → settings.json in `src/commands/discover.ts`
- [X] T030 [US1] REMOVE deprecated .claude/hooks.json fallback (NO backward compat) in `src/commands/discover.ts`
- [X] T031 [US1] Run all 159 existing tests to verify no regressions
- [X] T032 [US1] Verify anthropics/claude-code marketplace: 3 plugins show hooks count > 0

**Checkpoint**: Hooks discovery works correctly, matches Python output exactly

---

## Phase 4: User Story 3 - MCP Discovery (Priority: P2)

**Goal**: Find `.mcp.json` (not `claude_desktop_config.json`) and extract server names

**Independent Test**: Create plugin with `.mcp.json`, run add-plugin, verify MCP servers discovered

### Tests for User Story 3 (TDD - Write FIRST)

- [X] T033 [P] [US3] Test fixture: Create .mcp.json with mcpServers in `tests/fixtures/python-migration/mcp-plugin/`
- [X] T034 [P] [US3] Test: MCP servers extracted from .mcp.json in `tests/integration/discover.test.ts`
- [X] T035 [P] [US3] Test: MCP from custom path (plugin.json) in `tests/integration/discover.test.ts`
- [X] T036 [P] [US3] Test: Empty array when .mcp.json missing in `tests/integration/discover.test.ts`

### Implementation for User Story 3

- [X] T037 [US3] Change filename from claude_desktop_config.json to .mcp.json in `src/commands/discover.ts`
- [X] T038 [US3] Add custom path support from pluginJson.mcpServers in `src/commands/discover.ts`
- [X] T039 [US3] Verify server name extraction from mcpServers object keys in `src/commands/discover.ts`
- [X] T040 [US3] Run all existing tests to verify no regressions

**Checkpoint**: MCP discovery works from correct file (.mcp.json)

---

## Phase 5: User Story 4 - Skills Validation (Priority: P2)

**Goal**: Only count directories containing SKILL.md file

**Independent Test**: Create plugin with mixed valid/invalid skill directories, verify only those with SKILL.md counted

### Tests for User Story 4 (TDD - Write FIRST)

- [X] T041 [P] [US4] Test fixture: Create skills/ with valid (SKILL.md) and invalid dirs in `tests/fixtures/python-migration/skills-plugin/`
- [X] T042 [P] [US4] Test: Only dirs with SKILL.md counted in `tests/integration/discover.test.ts`
- [X] T043 [P] [US4] Test: Empty dirs excluded in `tests/integration/discover.test.ts`
- [X] T044 [P] [US4] Test: Explicit skills from plugin.json (no validation) in `tests/integration/discover.test.ts`

### Implementation for User Story 4

- [X] T045 [US4] Change glob from `skills/*` to `skills/*/SKILL.md` in `src/commands/discover.ts`
- [X] T046 [US4] Extract parent directory from SKILL.md path in `src/commands/discover.ts`
- [X] T047 [US4] Add explicit skills support from pluginJson.skills in `src/commands/discover.ts`
- [X] T048 [US4] Run all existing tests to verify no regressions

**Checkpoint**: Skills validation works, only valid skills counted

---

## Phase 6: User Story 5 - Custom Paths (Priority: P3)

**Goal**: Support array-based file lists and custom directories for commands/agents

**Independent Test**: Create plugin.json with commands as array of files, verify exact files discovered

### Tests for User Story 5 (TDD - Write FIRST)

- [X] T049 [P] [US5] Test fixture: Create plugin.json with commands as array in `tests/fixtures/python-migration/custom-paths-plugin/`
- [X] T050 [P] [US5] Test: Commands from array in plugin.json in `tests/integration/discover.test.ts`
- [X] T051 [P] [US5] Test: Commands from custom directory in `tests/integration/discover.test.ts`
- [X] T052 [P] [US5] Test: Agents from array in plugin.json in `tests/integration/discover.test.ts`
- [X] T053 [P] [US5] Test: Agents from custom directory in `tests/integration/discover.ts`
- [X] T054 [P] [US5] Test: Relative/absolute path resolution in `tests/integration/discover.test.ts`

### Implementation for User Story 5

- [X] T055 [P] [US5] Add type check for array vs string in discoverCommands() in `src/commands/discover.ts`
- [X] T056 [P] [US5] Implement array handling (explicit file list) in discoverCommands() in `src/commands/discover.ts`
- [X] T057 [P] [US5] Implement string handling (custom directory) in discoverCommands() in `src/commands/discover.ts`
- [X] T058 [P] [US5] Add type check for array vs string in discoverAgents() in `src/commands/discover.ts`
- [X] T059 [P] [US5] Implement array handling in discoverAgents() in `src/commands/discover.ts`
- [X] T060 [P] [US5] Implement string handling in discoverAgents() in `src/commands/discover.ts`
- [X] T061 [US5] Add relative path resolution logic in `src/commands/discover.ts`
- [X] T062 [US5] Run all existing tests to verify no regressions

**Checkpoint**: Custom paths work for both arrays and custom directories

---

## Phase 7: Integration & Validation

**Purpose**: Verify all 5 problems fixed, no regressions, Python parity achieved

- [X] T063 Run complete test suite: all 159 existing + new tests pass
- [X] T064 Test with anthropics/claude-code marketplace: hooks, skills, all components correct
- [X] T065 [P] Compare output with Python implementation on same plugin (verify identical)
- [X] T066 [P] Performance benchmark: verify no regression vs Python
- [X] T067 Create comparison doc: Python vs TypeScript output on test fixtures

---

## Phase 8: Documentation

**Purpose**: Document changes and update README

- [X] T068 [P] Update README.md with migration fix details
- [X] T069 [P] Document plugin.json format in docs or README
- [X] T070 [P] Add examples of custom paths usage
- [X] T071 Commit all changes with descriptive message per problem

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - start immediately
- **Foundational (Phase 2 - Problem 2)**: Depends on Setup - **BLOCKS all other user stories**
- **User Stories (Phase 3-6)**: All depend on Foundational completion
  - Problem 1 (Hooks) - Can start after Foundational
  - Problem 3 (MCP) - Can start after Foundational (parallel with P1)
  - Problem 4 (Skills) - Can start after Foundational (parallel with P1, P3)
  - Problem 5 (Custom Paths) - Can start after Foundational (parallel with P1, P3, P4)
- **Integration (Phase 7)**: Depends on all user stories complete
- **Documentation (Phase 8)**: Depends on Integration validation

### User Story Dependencies

**CRITICAL ORDER**:
1. **Problem 2 (plugin.json)** - MUST be first, blocks everything else
2. **Problems 1, 3, 4, 5** - Can proceed in parallel after Problem 2 complete

### Within Each User Story (TDD Workflow)

1. Create test fixtures FIRST
2. Write failing tests (verify they FAIL)
3. Implement fix following Python algorithm
4. Run tests (verify they PASS)
5. Run full suite (verify no regressions)
6. Commit with atomic message

### Parallel Opportunities

**After Foundational Phase completes**:
- Problem 1 (Hooks): Tests T018-T024, Implementation T025-T030 can be done by Developer A
- Problem 3 (MCP): Tests T033-T036, Implementation T037-T039 can be done by Developer B
- Problem 4 (Skills): Tests T041-T044, Implementation T045-T047 can be done by Developer C
- Problem 5 (Custom Paths): Tests T049-T054, Implementation T055-T061 can be done by Developer D

**Within each problem**:
- All test tasks marked [P] can run in parallel
- All implementation tasks marked [P] can run in parallel

---

## Parallel Example: Problem 1 (Hooks)

```bash
# Write all tests for Problem 1 together (they will FAIL):
Task: "Test: Hooks flattened correctly in tests/integration/discover.test.ts"
Task: "Test: Event names extracted in tests/integration/discover.test.ts"
Task: "Test: Only type=command included in tests/integration/discover.test.ts"

# Then implement fix:
Task: "Rewrite discoverHooks() flattening algorithm in src/commands/discover.ts"
Task: "Implement 3-level iteration in src/commands/discover.ts"
```

---

## Implementation Strategy

### MVP First (Problem 2 + Problem 1 Only)

1. Complete Phase 1: Setup (T001-T003)
2. Complete Phase 2: Foundational - Problem 2 plugin.json (T004-T017) **CRITICAL**
3. Complete Phase 3: Problem 1 Hooks (T018-T032)
4. **STOP and VALIDATE**: Test with anthropics/claude-code marketplace
5. Verify hooks discovered correctly

### Incremental Delivery

1. Complete Setup + Problem 2 → Foundation ready
2. Add Problem 1 (Hooks) → Test independently → **MVP DONE** (most visible bug fixed)
3. Add Problem 3 (MCP) → Test independently
4. Add Problem 4 (Skills) → Test independently
5. Add Problem 5 (Custom Paths) → Test independently
6. Each fix adds value without breaking previous fixes

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Problem 2 (Foundational) together **REQUIRED**
2. Once Foundational is done, split work:
   - Developer A: Problem 1 (Hooks) - T018 through T032
   - Developer B: Problem 3 (MCP) - T033 through T040
   - Developer C: Problem 4 (Skills) - T041 through T048
   - Developer D: Problem 5 (Custom Paths) - T049 through T062
3. Each developer follows TDD: tests first → implementation → verify
4. All merge independently, no conflicts (different sections of same file)

---

## Notes

- **TDD MANDATORY**: Tests must FAIL before implementation starts
- **Python is source of truth**: Check `.archive/python-backup/curator.py` when in doubt
- **NO backward compatibility**: Remove deprecated `.claude/hooks.json` fallback
- **Atomic commits**: One problem per commit for easy review/revert
- [P] tasks = different code sections, can run in parallel
- [Story] label = US1 (Hooks), US2 (plugin.json), US3 (MCP), US4 (Skills), US5 (Custom Paths)
- Each problem independently testable after completion
- Verify tests fail → implement → verify tests pass → verify no regressions

---

**Total Tasks**: 71
**Tasks per Story**:
- Setup: 3 tasks
- Problem 2 (Foundational): 14 tasks (blocks all others)
- Problem 1 (Hooks): 15 tasks
- Problem 3 (MCP): 8 tasks
- Problem 4 (Skills): 8 tasks
- Problem 5 (Custom Paths): 14 tasks
- Integration: 5 tasks
- Documentation: 4 tasks

**Parallel Opportunities**: 45 tasks marked [P] can run in parallel within their phase
**MVP Scope**: Phase 1 + Phase 2 + Phase 3 (Setup + plugin.json + Hooks) = 32 tasks
