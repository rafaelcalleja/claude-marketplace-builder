# Tasks: Active Config Generation

**Input**: Design documents from `/specs/001-active-config-generation/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/registry-schema.json

**Tests**: REQUIRED - Following TDD approach, tests must be written BEFORE implementation and must FAIL initially.

**Organization**: All three user stories (US1, US2, US3) are implemented together as they are interdependent and required for the complete feature.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Single project structure:
- `src/` - TypeScript source files
- `tests/` - Integration test scripts
- Repository root for output files (registry.json, active-config.json)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create type definitions and project structure for filtering functionality

- [X] T001 Create src/types.ts with Registry, Plugin, Hook, TreeNode interfaces from data-model.md
- [X] T002 [P] Verify test-integration.sh exists and runs successfully

**Checkpoint**: Type definitions ready for import, test infrastructure validated

---

## Phase 2: Test Setup (TDD Foundation)

**Purpose**: Write tests FIRST before any implementation - tests must FAIL initially

**⚠️ TDD APPROACH**: All tests below should FAIL when first written (no implementation exists yet)

**Coverage Target**: 85 test cases across all combinations

### Unit Tests - Basic Filtering Logic (Foundation)

- [ ] T003 [P] [US1] [US3] Write unit test for filterRegistry() in tests/unit/test-filter-registry.ts: verify filtering with 2 selected components
- [ ] T004 [P] [US1] [US3] Write unit test for filterRegistry() in tests/unit/test-filter-registry.ts: verify empty selection returns no plugins
- [ ] T005 [P] [US3] Write unit test for filterRegistry() in tests/unit/test-filter-registry.ts: verify version field preserved
- [ ] T006 [P] [US3] Write unit test for filterRegistry() in tests/unit/test-filter-registry.ts: verify empty arrays for unselected types
- [ ] T007 [P] [US2] Write unit test for filterRegistry() in tests/unit/test-filter-registry.ts: verify input registry not mutated

### Unit Tests - Single Plugin Component Combinations (Parametrized)

**📋 Note**: Create parametrized test suite in tests/unit/test-single-plugin-combinations.ts

- [ ] T008 [P] [US1] [US3] Parametrized test (5 cases): Single type selection (COMMANDS | AGENTS | SKILLS | HOOKS | MCPS only)
- [ ] T009 [P] [US1] [US3] Parametrized test (10 cases): Two types combinations (COMMANDS+AGENTS, COMMANDS+SKILLS, etc.)
- [ ] T010 [P] [US1] [US3] Parametrized test (10 cases): Three types combinations (COMMANDS+AGENTS+SKILLS, etc.)
- [ ] T011 [P] [US1] [US3] Parametrized test (5 cases): Four types combinations (all except one type)
- [ ] T012 [P] [US1] [US3] Unit test: Plugin with ALL 5 types selected (complete plugin)
- [ ] T013 [P] [US1] Unit test: Plugin with NOTHING selected → plugin omitted from output

**Subtotal Single Plugin**: 6 test tasks covering 32 cases

### Unit Tests - Multiple Plugins Combinations

**📋 Note**: Create tests in tests/unit/test-multi-plugin-combinations.ts

- [ ] T014 [P] [US1] [US3] Unit test: Plugin A (complete) + Plugin B (only COMMANDS)
- [ ] T015 [P] [US1] [US3] Unit test: Plugin A (complete) + Plugin B (COMMANDS + AGENTS)
- [ ] T016 [P] [US1] [US3] Unit test: Plugin A (only COMMANDS) + Plugin B (complete)
- [ ] T017 [P] [US1] [US3] Unit test: Plugin A (only COMMANDS) + Plugin B (only COMMANDS) - same type both
- [ ] T018 [P] [US1] [US3] Unit test: Plugin A (only COMMANDS) + Plugin B (only AGENTS) - different types
- [ ] T019 [P] [US1] [US3] Unit test: Plugin A (COMMANDS+AGENTS) + Plugin B (SKILLS+HOOKS) - disjoint types
- [ ] T020 [P] [US1] Unit test: Plugin A (complete) + Plugin B (nothing) → only A in output
- [ ] T021 [P] [US1] Unit test: Plugin A (nothing) + Plugin B (COMMANDS) → only B in output

**Subtotal Multiple Plugins**: 8 test tasks

### Unit Tests - Three or More Plugins

- [ ] T022 [P] [US1] [US3] Unit test: 3 plugins with mixed selections (A: complete, B: COMMANDS, C: AGENTS+SKILLS)
- [ ] T023 [P] [US1] [US3] Unit test: 3 plugins, each with single different type (A: COMMANDS, B: AGENTS, C: SKILLS)
- [ ] T024 [P] [US1] Unit test: 3 plugins, one with nothing selected → only 2 in output
- [ ] T025 [P] [US1] [US3] Unit test: 10 plugins with mixed selections → validate performance < 50ms

**Subtotal 3+ Plugins**: 4 test tasks

### Unit Tests - Partial Selection Within Component Type

- [ ] T026 [P] [US1] [US3] Unit test: Plugin has 10 COMMANDS → select only 2 → output has exactly 2 commands
- [ ] T027 [P] [US1] [US3] Unit test: Plugin has 5 AGENTS → select only 1 → output has exactly 1 agent
- [ ] T028 [P] [US1] [US3] Unit test: Plugin has 3 HOOKS → select all 3 → output has all 3 hooks

**Subtotal Partial Selections**: 3 test tasks

### Unit Tests - Hooks Special Cases (Array Index Handling)

- [ ] T029 [P] [US1] [US3] Unit test: Plugin with multiple hooks same event (UserPromptSubmit:0, UserPromptSubmit:1) → ComponentID with correct index
- [ ] T030 [P] [US1] [US3] Unit test: Select only second hook of three → index preserved in output

**Subtotal Hooks**: 2 test tasks

### Unit Tests - Metadata and Schema Preservation

- [ ] T031 [P] [US3] Unit test: Plugin with relative `source` path → preserved exactly
- [ ] T032 [P] [US3] Unit test: Plugin with absolute `source` path → preserved exactly
- [ ] T033 [P] [US3] Unit test: Plugin WITHOUT `source` field → field omitted (optional)
- [ ] T034 [P] [US3] Unit test: Registry with version "1.0" → active-config with version "1.0"
- [ ] T035 [P] [US3] Unit test: Registry with version "2.5" → active-config with version "2.5"

**Subtotal Metadata**: 5 test tasks

### Unit Tests - Empty Arrays Edge Cases

- [ ] T036 [P] [US3] Unit test: Plugin without COMMANDS in registry → `commands: []` in output (not undefined)
- [ ] T037 [P] [US3] Unit test: Plugin has COMMANDS but none selected → `commands: []` in output

**Subtotal Empty Arrays**: 2 test tasks

### Unit Tests - File Write Operations

- [ ] T038 [P] [US1] Write unit test for writeActiveConfig() in tests/unit/test-write-config.ts: verify file created with correct content
- [ ] T039 [P] [US1] Write unit test for writeActiveConfig() in tests/unit/test-write-config.ts: verify atomic write pattern (temp file + rename)
- [ ] T040 [P] [US1] Write unit test for writeActiveConfig() in tests/unit/test-write-config.ts: verify temp file cleanup on success
- [ ] T041 [P] [US1] Write unit test for writeActiveConfig() in tests/unit/test-write-config.ts: verify temp file cleanup on error
- [ ] T042 [P] [US2] Write unit test for writeActiveConfig() in tests/unit/test-write-config.ts: verify registry.json never written to

**Subtotal File Write**: 5 test tasks

### Integration Tests - Section-Wide Selection

- [ ] T043 [US1] [US3] Integration test in test-integration.sh: Select ALL COMMANDS category → all commands included
- [ ] T044 [US1] [US3] Integration test in test-integration.sh: Select ALL AGENTS category → all agents included
- [ ] T045 [US1] [US3] Integration test in test-integration.sh: Select ALL SKILLS category → all skills included
- [ ] T046 [US1] [US3] Integration test in test-integration.sh: Select ALL HOOKS category → all hooks included
- [ ] T047 [US1] [US3] Integration test in test-integration.sh: Select ALL MCPS category → all mcps included

**Subtotal Section Selection**: 5 test tasks

### Integration Tests - Plugin-Wide Selection

- [ ] T048 [US1] [US3] Integration test in test-integration.sh: Select complete plugin from UI (single click) → all components included

**Subtotal Plugin Selection**: 1 test task

### Integration Tests - Core Workflows

- [ ] T049 [US1] Integration test in test-integration.sh: Select items from UI → verify active-config.json exists with correct content
- [ ] T050 [US2] Integration test in test-integration.sh: Checksum registry.json → run select → verify checksum unchanged
- [ ] T051 [US3] Integration test in test-integration.sh: Generate active-config.json → validate against contracts/registry-schema.json
- [ ] T052 [US1] Integration test in test-integration.sh: Edge case - quit with Q key → verify no file written
- [ ] T053 [US1] Integration test in test-integration.sh: Edge case - empty selection + ENTER → verify no file written
- [ ] T054 [US1] Integration test in test-integration.sh: Overwrite existing active-config.json → old file replaced
- [ ] T055 [US2] Integration test in test-integration.sh: Run npm run select twice → registry.json unchanged both times

**Subtotal Core Workflows**: 7 test tasks

### Integration Tests - Error Handling

- [ ] T056 [US1] Integration test in test-integration.sh: Missing registry.json → error message "Registry file not found..."
- [ ] T057 [US1] Integration test in test-integration.sh: Malformed registry.json → JSON parse error shown
- [ ] T058 [US1] Integration test in test-integration.sh: Filesystem permissions error → EACCES message
- [ ] T059 [US1] Integration test in test-integration.sh: Disk full simulation → ENOSPC message

**Subtotal Error Handling**: 4 test tasks

### Integration Tests - Schema Validation

- [ ] T060 [US3] Integration test in test-integration.sh: Validate both registry.json and active-config.json pass same schema
- [ ] T061 [US3] Integration test in test-integration.sh: Verify empty arrays present for unselected types in output

**Subtotal Schema**: 2 test tasks

**Phase 2 Total**: 59 test tasks covering 85+ test cases

**Checkpoint**: All tests written and FAILING (as expected) - ready for implementation

---

## Phase 3: Foundational Implementation (Core Logic)

**Purpose**: Implement core functions to make Phase 2 tests PASS

**⚠️ CRITICAL**: Run tests after each implementation task - tests should gradually turn GREEN

- [ ] T062 [US1] [US2] [US3] Implement filterRegistry() function skeleton in src/select-blessed-v3.ts (empty function returning empty registry)
- [ ] T063 [US1] Implement filterRegistry() core logic: Set-based lookup and component ID parsing
- [ ] T064 [US3] Implement filterRegistry() schema preservation: version, plugin.name, plugin.source fields
- [ ] T065 [US3] Implement filterRegistry() empty arrays for unselected component types
- [ ] T066 [US3] Implement filterRegistry() plugin exclusion when zero components selected
- [ ] T067 [US2] Verify filterRegistry() immutability: creates new objects, never mutates input
- [ ] T068 [US1] Implement writeActiveConfig() function skeleton in src/select-blessed-v3.ts (empty function)
- [ ] T069 [US1] Implement writeActiveConfig() atomic write: write to temp file
- [ ] T070 [US1] Implement writeActiveConfig() atomic rename: rename temp to final file
- [ ] T071 [US1] Implement writeActiveConfig() error handling: cleanup temp file on failure
- [ ] T072 [US1] Add error handling for malformed registry.json with JSON.parse try-catch
- [ ] T073 [US1] Add error handling for filesystem errors (EACCES, ENOSPC, etc.)

**Checkpoint**: All Phase 2 unit tests should now PASS - foundation complete

---

## Phase 4: TUI Integration (All User Stories)

**Purpose**: Integrate filtering and file write functions into the blessed TUI

**User Story 1 (P1)**: Filter Registry from Visual Selection
**User Story 2 (P2)**: Preserve Catalog Integrity
**User Story 3 (P3)**: Format Compatibility

**Combined Goal**: Users can generate active-config.json from TUI selections, registry.json remains unmodified, and output uses identical schema structure.

**Independent Test**: Run `npm run select`, select components, press ENTER, verify all Phase 2 integration tests PASS.

### Type Integration

- [ ] T074 [US1] [US2] [US3] Import Registry, Plugin, TreeNode types from src/types.ts into src/select-blessed-v3.ts

### TUI Selection Logic (US1 + US2 + US3)

- [ ] T075 [US1] [US2] Collect selected component IDs from TUI state into Set<string> when user presses ENTER
- [ ] T076 [US1] [US2] Call filterRegistry() with registry object and selected IDs Set
- [ ] T077 [US1] [US2] Call writeActiveConfig() with filtered registry to write active-config.json
- [ ] T078 [US1] Add success message "✓ Generated active-config.json" after successful write
- [ ] T079 [US1] Handle empty selection case (exit silently if selectedIds.size === 0, no file write)

### Code Review & Validation (US2 + US3)

- [ ] T080 [US2] Code review: Verify filterRegistry() creates new objects, never mutates input registry
- [ ] T081 [US2] Code review: Verify writeActiveConfig() only writes to active-config.json and .active-config.json.tmp
- [ ] T082 [US2] Document read-only guarantee in quickstart.md troubleshooting section

**Checkpoint**: All three user stories complete - full feature functional, all Phase 2 tests should PASS

---

## Phase 5: Polish & Production Readiness

**Purpose**: Final validation, documentation, and production hardening

### Documentation & Compliance

- [ ] T083 [US1] [US2] [US3] Update quickstart.md examples with real plugin names from test registry
- [ ] T084 [US1] [US2] [US3] Verify src/select-blessed-v3.ts stays under 500 lines (constitution compliance)
- [ ] T085 [US1] [US2] [US3] Run full test suite: unit tests + integration tests (all should PASS)
- [ ] T086 [US1] [US2] [US3] Manual smoke test: Run `npm run select` with real registry and verify end-to-end flow

**Checkpoint**: Feature complete, all tests passing, production-ready

---

## Dependencies & Execution Order

### Phase Dependencies (TDD Workflow)

- **Setup (Phase 1)**: No dependencies - can start immediately (T001-T002)
- **Test Setup (Phase 2)**: Depends on Setup (T001) - Write ALL tests BEFORE implementation (T003-T061)
  - **⚠️ CRITICAL**: All 59 test tasks should FAIL at this point (no implementation exists)
  - **Coverage**: 85+ test cases across all component combinations
- **Foundational Implementation (Phase 3)**: Depends on Test Setup complete - Implement core functions (T062-T073)
  - **Goal**: Make Phase 2 unit tests gradually turn GREEN
- **TUI Integration (Phase 4)**: Depends on Foundational passing tests - Wire functions into TUI (T074-T082)
  - **Goal**: Make Phase 2 integration tests PASS
- **Polish (Phase 5)**: Depends on all tests passing - Final validation and docs (T083-T086)

### Within Phase 2 (Test Setup) - TDD Foundation

**Parallel Opportunities**:
- T003-T007: Basic filtering unit tests (5 parallel)
- T008-T042: All specialized unit tests can be written in parallel (35 parallel)
- T043-T061: All integration tests can be written in parallel (19 parallel)

**Key Rule**: ALL 59 test tasks must FAIL initially - do not implement any functions yet

### Within Phase 3 (Foundational Implementation)

**Sequential Dependencies**:
1. T062: Create filterRegistry() skeleton (empty function)
2. T063-T066: Implement filterRegistry() logic incrementally (watch unit tests turn GREEN)
3. T067: Verify immutability (code review)
4. T068: Create writeActiveConfig() skeleton (empty function)
5. T069-T071: Implement writeActiveConfig() logic (watch unit tests turn GREEN)
6. T072-T073: Add error handling

**Testing Strategy**: Run `npm test` after each task to see tests gradually PASS

### Within Phase 4 (TUI Integration)

**Sequential Dependencies**:
1. T074: Import types (must be first)
2. T075-T079: Wire TUI to core functions (sequential integration)
3. T080-T082: Code review and documentation (final validation)

**Testing Strategy**: Run integration tests from Phase 2 to verify end-to-end flow

### Within Phase 5 (Polish)

**Sequential**: T083-T086 should be executed in order (docs → compliance → tests → manual validation)

---

## Parallel Example: Phase 2 - Writing Unit Tests

```bash
# Launch all filterRegistry() unit tests in parallel:
Task: "Write unit test: verify filtering with 2 selected components" (T003)
Task: "Write unit test: verify empty selection returns no plugins" (T004)
Task: "Write unit test: verify version field preserved" (T005)
Task: "Write unit test: verify empty arrays for unselected types" (T006)
Task: "Write unit test: verify input registry not mutated" (T007)

# Launch all writeActiveConfig() unit tests in parallel:
Task: "Write unit test: verify file created with correct content" (T008)
Task: "Write unit test: verify atomic write pattern" (T009)
Task: "Write unit test: verify temp file cleanup on success" (T010)
Task: "Write unit test: verify temp file cleanup on error" (T011)
Task: "Write unit test: verify registry.json never written to" (T012)
```

---

## Parallel Example: Phase 5 - Edge Case Tests

```bash
# Launch all edge case tests in parallel:
Task: "Add test: Select entire section (all COMMANDS)" (T038)
Task: "Add test: Select from multiple plugins" (T039)
Task: "Add test: Validate both files against same schema" (T040)
Task: "Add test: Handle missing registry.json" (T041)
Task: "Add test: Handle malformed JSON" (T042)
```

---

## Implementation Strategy (TDD Approach)

### All User Stories Required for MVP

Since US1, US2, and US3 are interdependent, they are implemented together using TDD:

1. **Phase 1: Setup** → Type definitions and test infrastructure (T001-T002) - 15 min
2. **Phase 2: Test Setup** → Write ALL tests FIRST, all should FAIL (T003-T061) - 3 hours
3. **Phase 3: Foundational Implementation** → Implement core functions, watch tests turn GREEN (T062-T073) - 2 hours
4. **Phase 4: TUI Integration** → Wire functions to TUI, integration tests should PASS (T074-T082) - 1 hour
5. **Phase 5: Polish** → Documentation and final validation (T083-T086) - 30 min

**MVP Deliverable**: Complete feature with all three user stories functional, fully tested, and validated.

**Total Estimated Time**: ~6.75 hours for complete feature (includes comprehensive 85+ test case coverage)

### TDD Quality Gates

- ✅ After Phase 1: Types defined, test infrastructure validated
- ✅ After Phase 2: All tests written and FAILING (this is expected and correct!)
- ✅ After Phase 3: All Phase 2 unit tests PASSING, core functions working
- ✅ After Phase 4: All Phase 2 integration tests PASSING, end-to-end flow working
- ✅ After Phase 5: All edge cases covered, comprehensive test coverage
- ✅ After Phase 6: Production-ready with complete documentation

### Single Developer TDD Workflow

**Red → Green → Refactor Cycle**:

1. **RED** (Phase 2): Write tests that FAIL
   ```bash
   npm test  # All tests should FAIL - this is correct!
   ```

2. **GREEN** (Phase 3): Write minimal code to make tests PASS
   ```bash
   # After T063: Implement filterRegistry() core logic
   npm test  # Some filterRegistry() tests turn GREEN

   # After T069: Implement writeActiveConfig() atomic write
   npm test  # Some writeActiveConfig() tests turn GREEN
   ```

3. **REFACTOR** (Phase 4-5): Improve code while keeping tests GREEN
   ```bash
   # After Phase 4: All integration tests should PASS
   npm test && ./test-integration.sh  # Everything GREEN!
   ```

---

## Notes

- **TDD Approach**: Tests are written FIRST (Phase 2) before any implementation (Phase 3+)
- **All user stories are required**: US1, US2, US3 implemented together across all phases
- **Test-First Mindset**: Phase 2 tests should all FAIL initially - this validates the tests work
- **Comprehensive Coverage**: 85+ test cases covering all plugin component combinations
- [P] tasks = different files/independent operations, no dependencies
- [Story] labels show which user story requirements each task satisfies
- **Test Framework**: TypeScript unit tests + bash integration tests in test-integration.sh
- **Parametrized Tests**: Used to efficiently cover 32 single-plugin combinations
- Constitution compliance: src/types.ts extraction keeps select-blessed-v3.ts under 500 lines
- No new dependencies required per research.md findings
- Performance target: < 50ms filtering for 10 plugins with 100 components
- File write target: < 10ms for active-config.json generation
- Schema compatibility: Both registry.json and active-config.json validate against contracts/registry-schema.json
- **Total Tasks**: 86 tasks (59 test tasks covering 85+ cases, 27 implementation/validation tasks)
- **Test Coverage**: 69% of tasks are tests (59/86) ensuring robust quality
