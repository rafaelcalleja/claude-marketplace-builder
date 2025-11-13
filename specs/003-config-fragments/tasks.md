# Tasks: Config Fragments for Hooks and MCPs

**Input**: Design documents from `/specs/003-config-fragments/`
**Prerequisites**: plan.md ✅, spec.md ✅, data-model.md ✅, quickstart.md ✅

**Tests**: New tests will be created for new functionality. Existing tests will be fixed reactively when they break.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root (TypeScript compiled to JavaScript)
- Paths follow existing structure: `src/commands/`, `src/lib/`, `tests/unit/`, `tests/integration/`

---

## Phase 1: Setup (Type System Foundation)

**Purpose**: Update type definitions to support config fragments - BLOCKS all other work

**⚠️ CRITICAL**: No other tasks can begin until types are updated

- [X] T001 Update Hook interface in src/lib/types.ts to include id field and config wrapper object
- [X] T002 Create new Mcp interface in src/lib/types.ts with id, name, and config wrapper object
- [X] T003 Update Plugin interface in src/lib/types.ts to use Hook[] and Mcp[] (was string[] for mcps)
- [X] T004 Update type exports in src/lib/types.ts and verify compilation with npm run build

**Checkpoint**: Types compiled successfully - all phases can now proceed

---

## Phase 2: User Story 1 - Fast Apply Without File Re-reads (Priority: P1) 🎯 MVP

**Goal**: Apply command completes in under 10ms with zero file I/O operations

**Independent Test**: Run `time curator apply` and verify <10ms execution, verify zero file reads with `strace -e openat curator apply 2>&1 | grep "hooks\|mcp"` shows no plugin source file reads

### Implementation for User Story 1

- [X] T005 [P] [US1] Refactor discoverHooks function in src/commands/discover.ts to wrap config instead of flattening
- [X] T006 [P] [US1] Refactor discoverMcps function in src/commands/discover.ts to wrap config with complete server data
- [X] T007 [P] [US1] Add stable ID generation to discoverHooks in src/commands/discover.ts using format {pluginName}:{event}:{index}
- [X] T008 [P] [US1] Add stable ID generation to discoverMcps in src/commands/discover.ts using format {pluginName}:{mcpName}
- [X] T009 [US1] Create new src/commands/apply.ts file with loadActiveConfig function
- [X] T010 [US1] Implement mergeHooks function in src/commands/apply.ts with (event, matcher) grouping algorithm
- [X] T011 [US1] Implement mergeMcps function in src/commands/apply.ts with direct config copy
- [X] T012 [US1] Implement writeOutput functions in src/commands/apply.ts for hooks.json and .mcp.json
- [X] T013 [US1] Add CLI command registration in src/cli.ts for apply command with --dry-run, --config, --output flags
- [X] T014 [US1] Verify apply runs with `npm run build && ./dist/cli.js apply --help`

### Tests for User Story 1

**Note**: Write these tests FIRST, ensure they FAIL before T005-T014 implementation

- [X] T015 [P] [US1] Create tests/unit/config-fragments.test.ts to verify Hook wrapping with id and config fields
- [X] T016 [P] [US1] Create tests/unit/config-fragments.test.ts to verify Mcp wrapping with id, name, and config fields
- [X] T017 [P] [US1] Create tests/unit/matcher-grouping.test.ts to test hooks with same (event, matcher) group correctly (CRITICAL)
- [X] T018 [P] [US1] Create tests/unit/matcher-grouping.test.ts to test hooks with different matchers create separate entries
- [X] T019 [P] [US1] Create tests/unit/matcher-grouping.test.ts to test undefined matcher normalizes to empty string
- [X] T020 [US1] Create tests/integration/apply.test.ts for end-to-end discover → select → apply workflow
- [X] T021 [US1] Run `npm test` and fix broken tests/unit/discover.test.ts assertions for new Hook/Mcp format
- [X] T022 [US1] Run `npm test` and fix broken tests/integration/discovery.test.ts assertions for new registry format

**Checkpoint**: User Story 1 complete - apply command works with zero file I/O, all tests passing

---

## Phase 3: User Story 2 - Individual Hook/MCP Selection in TUI (Priority: P2)

**Goal**: TUI displays individual hooks/MCPs with event name, matcher, and command snippets; users can toggle individual items

**Independent Test**: Run `curator select`, verify hooks appear as separate items showing "EventName: matcher (command...)", verify selecting individual hooks saves only those to active-config.json

### Implementation for User Story 2

- [X] T023 [P] [US2] Update hook tree node generation in src/select-blessed-v3.ts around line 292-307 to use hook.id instead of index
- [X] T024 [P] [US2] Update hook labels in src/select-blessed-v3.ts to show format: "{event}: {matcher || 'always'} ({command snippet})"
- [X] T025 [P] [US2] Update MCP tree node generation in src/select-blessed-v3.ts around line 310-324 to use mcp.id instead of name
- [X] T026 [P] [US2] Update MCP labels in src/select-blessed-v3.ts to show format: "{name}: {command}"
- [X] T027 [US2] Update selection filtering logic in src/select-blessed-v3.ts to use new stable IDs (if index-based logic exists)
- [X] T028 [US2] Test TUI by running `npm run build && ./dist/cli.js select` and verify individual hook/MCP display

### Tests for User Story 2

- [X] T029 [US2] Manual TUI test: Open curator select, verify hooks show event+matcher+command in labels
- [X] T030 [US2] Manual TUI test: Toggle individual hooks on/off, save selection, verify active-config.json contains only selected hooks
- [X] T031 [US2] Manual TUI test: Verify MCP labels show name+command, verify individual MCP selection works

**Checkpoint**: User Story 2 complete - TUI shows granular hook/MCP selection with meaningful labels

---

## Phase 4: User Story 3 - Correct Multi-Hook Merging by Matcher (Priority: P1)

**Goal**: Multiple hooks with same (event, matcher) are grouped together; different matchers create separate entries

**Independent Test**: Select 2+ hooks with same event+matcher, run apply, verify merged hooks.json contains one matcher entry with both commands in hooks array; select hooks with different matchers, verify separate entries

**Note**: This story's core functionality (matcher grouping algorithm) was already implemented in User Story 1 (T010). This phase focuses on validation and edge cases.

### Validation for User Story 3

- [X] T032 [US3] Create test fixture in tests/fixtures/config-fragments/ with multiple hooks having same (event, matcher)
- [X] T033 [US3] Create test fixture in tests/fixtures/config-fragments/ with hooks having same event, different matchers
- [X] T034 [US3] Add matcher grouping test case in tests/unit/matcher-grouping.test.ts for empty string vs undefined matcher normalization
- [X] T035 [US3] Add matcher grouping test case in tests/unit/matcher-grouping.test.ts for hooks from different plugins with same (event, matcher)
- [X] T036 [US3] Run integration test with real security-guidance plugin: discover, select 2+ PreToolUse hooks, apply, verify grouping
- [X] T037 [US3] Verify merged hooks.json output format matches spec: {hooks: {Event: [{matcher, hooks: [commands]}]}}

**Checkpoint**: User Story 3 complete - matcher grouping correctness validated with multiple test cases

---

## Phase 5: User Story 4 - Preserved Complete Configuration (Priority: P2)

**Goal**: All hook and MCP fields (type, matcher, args, env, timeout, future fields) are preserved during discovery→apply pipeline

**Independent Test**: Create test plugin with hook containing type, matcher, command, timeout fields; run discover → select → apply; verify all fields present in output hooks.json

### Implementation for User Story 4

- [X] T038 [P] [US4] Verify discoverHooks in src/commands/discover.ts uses spread operator {...hookObj} to preserve all fields
- [X] T039 [P] [US4] Verify discoverMcps in src/commands/discover.ts uses spread operator {...config} to preserve all fields
- [X] T040 [P] [US4] Verify mergeHooks in src/commands/apply.ts uses {...hook.config} to preserve all fields in output
- [X] T041 [P] [US4] Verify mergeMcps in src/commands/apply.ts preserves complete config object
- [X] T042 [US4] Create test fixture with hook containing timeout field, verify preservation through pipeline
- [X] T043 [US4] Create test fixture with MCP containing env vars, verify preservation through pipeline

### Tests for User Story 4

- [X] T044 [P] [US4] Add test in tests/unit/config-fragments.test.ts for hook with extra fields (timeout, etc.) preserved
- [X] T045 [P] [US4] Add test in tests/unit/config-fragments.test.ts for MCP with env vars preserved
- [X] T046 [US4] Add integration test in tests/integration/apply.test.ts verifying field preservation end-to-end

**Checkpoint**: User Story 4 complete - all configuration fields preserved, forward compatibility ensured

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Documentation, performance validation, and final verification

- [X] T047 [P] Update README.md with curator apply command documentation
- [X] T048 [P] Add migration guide to README.md explaining users must re-run discovery
- [X] T049 [P] Update troubleshooting section in README.md with common issues (test failures, type errors, matcher grouping bugs)
- [X] T050 Verify apply performance: run `time curator apply` and confirm <10ms for 5 plugins
- [X] T051 Verify zero file I/O: run `strace -e openat curator apply 2>&1 | grep "hooks\|mcp"` and confirm no source file reads
- [X] T052 Run full test suite: `npm test` and verify all tests passing (existing + new)
- [X] T053 Run manual end-to-end test with real security-guidance plugin
- [X] T054 Verify backward compatibility: ensure registry.json version stays 1.0
- [X] T055 [P] Run quickstart.md validation: follow all steps and verify workflow works

**Final Checkpoint**: All user stories complete, documentation updated, performance verified

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - MUST complete first (blocks all other phases)
- **User Story 1 (Phase 2)**: Depends on Setup - Core apply functionality
- **User Story 2 (Phase 3)**: Depends on Setup - TUI updates (independent of US1 but typically done after)
- **User Story 3 (Phase 4)**: Depends on User Story 1 (T010) - Validation of matcher grouping algorithm
- **User Story 4 (Phase 5)**: Depends on Setup - Field preservation validation (independent of other stories)
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Setup (Phase 1) - No dependencies on other stories ✅ CRITICAL PATH
- **User Story 2 (P2)**: Can start after Setup (Phase 1) - Independent of US1 (can run in parallel if needed)
- **User Story 3 (P1)**: Depends on User Story 1 T010 (matcher grouping algorithm) - Validation phase
- **User Story 4 (P2)**: Can start after Setup (Phase 1) - Independent of other stories (can run in parallel)

### Within Each User Story

**User Story 1**:
- T005-T008 (discovery refactor) can run in parallel [P]
- T009-T014 (apply command) sequential (T010 used by T011, all used by T012-T014)
- T015-T020 (new tests) can run in parallel [P] - WRITE FIRST
- T021-T022 (fix broken tests) sequential (after running npm test)

**User Story 2**:
- T023-T026 (TUI updates) can run in parallel [P]
- T027-T028 (integration) sequential
- T029-T031 (manual tests) sequential

**User Story 3**:
- T032-T035 (test fixtures and cases) can run in parallel if using different files
- T036-T037 (validation) sequential

**User Story 4**:
- T038-T041 (verification) can run in parallel [P] (read-only checks)
- T042-T043 (test fixtures) can run in parallel [P]
- T044-T046 (tests) can run in parallel [P]

**Polish**:
- T047-T049 (documentation) can run in parallel [P]
- T050-T055 (validation) sequential (some depend on others)

### Parallel Opportunities

**Phase 1 (Setup)**: All tasks sequential (types must compile before proceeding)

**Phase 2 (User Story 1)**:
```bash
# Parallel: Discovery refactor (different functions)
T005: "Refactor discoverHooks in src/commands/discover.ts"
T006: "Refactor discoverMcps in src/commands/discover.ts"
T007: "Add ID generation to discoverHooks"
T008: "Add ID generation to discoverMcps"

# Parallel: New test files (different files)
T015: "Create tests/unit/config-fragments.test.ts (Hook wrapping)"
T016: "Create tests/unit/config-fragments.test.ts (Mcp wrapping)"
T017: "Create tests/unit/matcher-grouping.test.ts (same matcher)"
T018: "Create tests/unit/matcher-grouping.test.ts (different matchers)"
T019: "Create tests/unit/matcher-grouping.test.ts (undefined normalization)"
T020: "Create tests/integration/apply.test.ts"
```

**Phase 3 (User Story 2)**:
```bash
# Parallel: TUI updates (different sections of select-blessed-v3.ts)
T023: "Update hook tree node generation"
T024: "Update hook labels"
T025: "Update MCP tree node generation"
T026: "Update MCP labels"
```

**Phase 4 (User Story 3)**:
```bash
# Parallel: Test fixtures (different files)
T032: "Create fixture for same (event, matcher)"
T033: "Create fixture for different matchers"
T034: "Add test case for normalization"
T035: "Add test case for multi-plugin grouping"
```

**Phase 5 (User Story 4)**:
```bash
# Parallel: Verification tasks (read-only)
T038: "Verify discoverHooks spread operator"
T039: "Verify discoverMcps spread operator"
T040: "Verify mergeHooks preservation"
T041: "Verify mergeMcps preservation"

# Parallel: Test fixtures
T042: "Create fixture with timeout field"
T043: "Create fixture with env vars"

# Parallel: Tests
T044: "Add test for hook extra fields"
T045: "Add test for MCP env vars"
T046: "Add integration test for preservation"
```

**Phase 6 (Polish)**:
```bash
# Parallel: Documentation
T047: "Update README.md with apply command"
T048: "Add migration guide"
T049: "Update troubleshooting section"
```

---

## Parallel Example: User Story 1

```bash
# Launch all discovery refactor tasks together:
Task: "Refactor discoverHooks function in src/commands/discover.ts"
Task: "Refactor discoverMcps function in src/commands/discover.ts"
Task: "Add stable ID generation to discoverHooks"
Task: "Add stable ID generation to discoverMcps"

# Launch all new test files together (write FIRST before implementation):
Task: "Create tests/unit/config-fragments.test.ts (Hook wrapping test)"
Task: "Create tests/unit/config-fragments.test.ts (Mcp wrapping test)"
Task: "Create tests/unit/matcher-grouping.test.ts (same matcher grouping)"
Task: "Create tests/unit/matcher-grouping.test.ts (different matcher separation)"
Task: "Create tests/unit/matcher-grouping.test.ts (undefined normalization)"
Task: "Create tests/integration/apply.test.ts (end-to-end workflow)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T004) - Types foundation
2. Complete Phase 2: User Story 1 (T005-T022) - Core apply functionality
   - Write tests FIRST (T015-T020)
   - Implement discovery refactor (T005-T008)
   - Implement apply command (T009-T014)
   - Fix broken existing tests (T021-T022)
3. **STOP and VALIDATE**: Test User Story 1 independently
   - Run `npm test` - all tests passing
   - Run `time curator apply` - verify <10ms
   - Run `strace -e openat curator apply` - verify zero file reads
4. Deploy/demo if ready - MVP is functional!

### Incremental Delivery

1. Complete Setup (Phase 1) → Types ready
2. Add User Story 1 (Phase 2) → Test independently → **Deploy/Demo (MVP!)**
3. Add User Story 2 (Phase 3) → Test independently → Deploy/Demo (enhanced TUI)
4. Add User Story 3 (Phase 4) → Test independently → Deploy/Demo (correctness validation)
5. Add User Story 4 (Phase 5) → Test independently → Deploy/Demo (forward compatibility)
6. Add Polish (Phase 6) → Final deployment

Each increment adds value without breaking previous functionality.

### Parallel Team Strategy

With multiple developers:

1. **Team completes Setup (Phase 1) together** - MUST finish before splitting
2. Once Setup is done:
   - **Developer A**: User Story 1 (P1) - Critical path
   - **Developer B**: User Story 2 (P2) - Can start immediately after Setup
   - **Developer C**: User Story 4 (P2) - Can start immediately after Setup
   - **Developer D**: User Story 3 (P1) - Starts after US1 T010 complete
3. Stories complete and integrate independently

### Sequential Strategy (Single Developer)

**Priority Order**: US1 → US3 → US2 → US4 → Polish

Rationale:
- US1 is critical path (P1) and foundational
- US3 validates US1's matcher grouping (P1 correctness)
- US2 enhances UX but not critical (P2)
- US4 ensures forward compatibility (P2)

**Time Estimate**: ~2.5 hours total
- Phase 1: 15 minutes
- Phase 2 (US1): 70 minutes (implementation 45 min + tests 25 min)
- Phase 3 (US2): 20 minutes
- Phase 4 (US3): 20 minutes
- Phase 5 (US4): 15 minutes
- Phase 6 (Polish): 15 minutes

---

## Notes

- [P] tasks = different files or independent sections, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Tests should be written FIRST and should FAIL before implementation
- Fix broken existing tests reactively (don't pre-emptively refactor all 9005 lines)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- User Story 3 is primarily validation (algorithm implemented in US1)
- Critical correctness: Matcher grouping algorithm (T010, T017-T019)
- Performance targets: <10ms apply, zero file I/O
- Test strategy: New tests for new features, fix old tests when broken
