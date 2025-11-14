# Tasks: TUI Library Migration from Blessed to Ink

**Input**: Design documents from `/specs/004-ink-migration/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Integration and unit tests are REQUIRED per spec (FR-014, FR-015) - all blessed tests must be migrated to Ink.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- Project structure per plan.md: src/components/, src/lib/, tests/integration/, tests/unit/

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Configure TypeScript, Jest, and install required dependencies for Ink development

- [ ] T001 Install testing dependencies: `npm install --save-dev ink-testing-library @testing-library/react`
- [ ] T002 [P] Update tsconfig.json to support JSX/TSX files (set jsx: "react", add *.tsx to include)
- [ ] T003 [P] Update jest.config.js to handle TSX files and add ink-testing-library setup
- [ ] T004 [P] Create src/components/ directory for React components
- [ ] T005 [P] Create tests/__mocks__/ directory for Ink mocks

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core utilities and types that ALL user stories depend on - MUST complete before any UI work

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Create src/lib/tree-utils.ts with flattenTree() and buildTreeData() functions (extracted from blessed impl)
- [ ] T007 Create src/lib/selection-manager.ts with toggleSelection(), isFullySelected(), isPartiallySelected(), getAllDescendantIds(), filterSelectableIds() functions
- [ ] T008 [P] Create src/components/types.ts with FlatTreeItem, TreeViewProps, PluginTabsProps, SelectionManager interfaces
- [ ] T009 [P] Create tests/unit/tree-utils.test.ts with tests for flattenTree and buildTreeData
- [ ] T010 [P] Create tests/unit/selection-manager.test.ts with tests for all selection functions
- [ ] T011 Run unit tests to verify foundational utilities: `npm test tests/unit/tree-utils.test.ts tests/unit/selection-manager.test.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Interactive Plugin Selection (Priority: P1) 🎯 MVP

**Goal**: Build core TUI with tree navigation, selection, and keyboard controls for single-plugin workflows

**Independent Test**: Launch TUI with single-plugin registry, navigate with arrows, select with space, confirm with enter - verify active-config.json generated correctly

### Implementation for User Story 1

- [ ] T012 [P] [US1] Create src/components/StatusBar.tsx with title and help text display
- [ ] T013 [P] [US1] Create src/components/TreeView.tsx with useInput hook for arrow keys and space selection
- [ ] T014 [US1] Implement tree rendering logic in TreeView with indentation, checkboxes, and cursor highlighting
- [ ] T015 [US1] Implement keyboard navigation (up/down arrows) in TreeView component
- [ ] T016 [US1] Implement space key selection toggle in TreeView (calls onSelect callback)
- [ ] T017 [US1] Create src/components/App.tsx with App component managing registry loading and state
- [ ] T018 [US1] Implement selection state management in App using useState and Set<string>
- [ ] T019 [US1] Implement Enter key handler in App to call filterRegistry() and writeActiveConfig()
- [ ] T020 [US1] Implement 'q' and Ctrl+C exit handlers in App (exit without saving)
- [ ] T021 [US1] Implement parent node bulk selection (select/deselect all children) in TreeView
- [ ] T022 [US1] Create src/select-ink.tsx as main entry point importing and rendering App
- [ ] T023 [US1] Update src/commands/select.ts to import and launch Ink app from select-ink.tsx

### Tests for User Story 1

- [ ] T024 [P] [US1] Create tests/integration/ink-tui.test.tsx with basic TUI rendering test
- [ ] T025 [P] [US1] Add integration test for arrow key navigation in tests/integration/ink-tui.test.tsx
- [ ] T026 [P] [US1] Add integration test for space key selection in tests/integration/ink-tui.test.tsx
- [ ] T027 [P] [US1] Add integration test for enter key confirmation and config generation in tests/integration/ink-tui.test.tsx
- [ ] T028 [P] [US1] Add integration test for 'q' key exit without saving in tests/integration/ink-tui.test.tsx
- [ ] T029 [P] [US1] Add integration test for parent node bulk selection in tests/integration/ink-tui.test.tsx
- [ ] T030 [US1] Run integration tests for User Story 1: `npm test tests/integration/ink-tui.test.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional - users can navigate, select, and generate config with single plugin

---

## Phase 4: User Story 2 - Multi-Plugin Navigation (Priority: P2)

**Goal**: Add tab navigation to switch between multiple plugins while preserving selections

**Independent Test**: Load registry with 3+ plugins, press Tab to cycle through them, verify selections persist across tab switches

### Implementation for User Story 2

- [ ] T031 [P] [US2] Create src/components/PluginTabs.tsx with tab bar rendering for multiple plugins
- [ ] T032 [US2] Implement Tab key handler in PluginTabs to switch to next plugin (with wrap-around)
- [ ] T033 [US2] Implement Shift+Tab key handler in PluginTabs to switch to previous plugin
- [ ] T034 [US2] Add currentTabIndex state to App component and pass to PluginTabs
- [ ] T035 [US2] Implement tab change handler in App that rebuilds tree for new plugin
- [ ] T036 [US2] Add isChangingTab guard flag in App to prevent concurrent tab switches
- [ ] T037 [US2] Integrate PluginTabs component into App layout (above TreeView)
- [ ] T038 [US2] Reset cursor position to 0 when tab changes in App component

### Tests for User Story 2

- [ ] T039 [P] [US2] Add integration test for Tab key navigation in tests/integration/ink-tui.test.tsx
- [ ] T040 [P] [US2] Add integration test for Shift+Tab navigation in tests/integration/ink-tui.test.tsx
- [ ] T041 [P] [US2] Add integration test for selection persistence across tab switches in tests/integration/ink-tui.test.tsx
- [ ] T042 [P] [US2] Add integration test for tab wrap-around (last → first, first → last) in tests/integration/ink-tui.test.tsx
- [ ] T043 [US2] Run integration tests for User Story 2: `npm test tests/integration/ink-tui.test.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work - single plugin AND multi-plugin workflows functional

---

## Phase 5: User Story 3 - Visual Selection Feedback (Priority: P3)

**Goal**: Enhance visual indicators for selection states (partial selection, colors, highlighting)

**Independent Test**: Select various combinations - verify checkboxes show empty [ ], full [✓], and partial [▣] states with appropriate colors

### Implementation for User Story 3

- [ ] T044 [P] [US3] Implement three-state checkbox rendering in TreeView (empty, full, partial)
- [ ] T045 [P] [US3] Add color styling to TreeView items based on selection state (green=selected, yellow=partial, gray=unselected)
- [ ] T046 [P] [US3] Add bold styling to selected items in TreeView
- [ ] T047 [P] [US3] Enhance cursor highlighting with blue background and white text in TreeView
- [ ] T048 [P] [US3] Add active tab highlighting in PluginTabs (blue background, bold text)
- [ ] T049 [US3] Test visual rendering with React.memo optimization for TreeView component

### Tests for User Story 3

- [ ] T050 [P] [US3] Add integration test for partial selection indicator display in tests/integration/ink-tui.test.tsx
- [ ] T051 [P] [US3] Add integration test for full selection indicator display in tests/integration/ink-tui.test.tsx
- [ ] T052 [P] [US3] Add integration test for cursor highlighting visual output in tests/integration/ink-tui.test.tsx
- [ ] T053 [US3] Run integration tests for User Story 3: `npm test tests/integration/ink-tui.test.tsx`

**Checkpoint**: All user stories 1-3 functional - basic navigation, multi-plugin, and enhanced visuals working

---

## Phase 6: User Story 4 - Terminal Compatibility and Cleanup (Priority: P2)

**Goal**: Ensure robust terminal handling across platforms, resize support, and cleanup on all exit paths

**Independent Test**: Run in xterm/iTerm2/Windows Terminal, resize window during operation, kill with Ctrl+C - verify no broken terminal state

### Implementation for User Story 4

- [ ] T054 [P] [US4] Add terminal resize handler using Ink's built-in layout system in App component
- [ ] T055 [P] [US4] Add error boundary in App component to catch crashes and ensure terminal cleanup
- [ ] T056 [P] [US4] Add process signal handlers (SIGTERM, SIGINT) in select-ink.tsx for graceful shutdown
- [ ] T057 [P] [US4] Add terminal color degradation support (detect COLORTERM and adapt) in StatusBar and TreeView
- [ ] T058 [P] [US4] Test terminal state restoration on normal exit (verify cursor visible, raw mode off)
- [ ] T059 [US4] Test terminal state restoration on crash/kill (add cleanup tests)

### Tests for User Story 4

- [ ] T060 [P] [US4] Add integration test for terminal resize handling in tests/integration/ink-tui.test.tsx
- [ ] T061 [P] [US4] Add integration test for Ctrl+C cleanup in tests/integration/ink-tui.test.tsx
- [ ] T062 [P] [US4] Add integration test for error boundary cleanup in tests/integration/ink-tui.test.tsx
- [ ] T063 [US4] Run integration tests for User Story 4: `npm test tests/integration/ink-tui.test.tsx`

**Checkpoint**: All 4 user stories functional and robust - core MVP + multi-plugin + visuals + terminal compatibility

---

## Phase 7: Test Migration and Coverage

**Purpose**: Migrate existing blessed tests and ensure 100% test compatibility per FR-014 and FR-015

- [ ] T064 [P] Update tests/integration/hook-selection.test.ts to use Ink testing utilities
- [ ] T065 [P] Create tests/unit/components/TreeView.test.tsx with component unit tests
- [ ] T066 [P] Create tests/unit/components/PluginTabs.test.tsx with component unit tests
- [ ] T067 [P] Create tests/unit/components/App.test.tsx with component unit tests
- [ ] T068 Run full test suite to verify all tests pass: `npm test`
- [ ] T069 Verify test coverage meets SC-003 and SC-004 success criteria
- [ ] T070 Delete obsolete blessed test files: tests/integration/test-blessed-tui.ts, tests/integration/test-blessed-simulation.ts, tests/manual/verify-tui-lifecycle.ts

---

## Phase 8: Cleanup and Finalization

**Purpose**: Remove blessed dependencies and verify parity with blessed implementation

- [ ] T071 [P] Update package.json to remove blessed, @types/blessed, and blessed-contrib dependencies
- [ ] T072 [P] Update package.json scripts to use Ink entry point (update "select" script)
- [ ] T073 [P] Update tsconfig.json to exclude all blessed files (already done, verify)
- [ ] T074 [P] Delete src/select-blessed-v3.ts, src/select-blessed-v3.js (if exists)
- [ ] T075 [P] Delete other deprecated blessed versions (v1, v2, v4, v5) if not already excluded
- [ ] T076 Run build to verify TypeScript compilation: `npm run build`
- [ ] T077 Run full test suite after cleanup: `npm test`
- [ ] T078 Verify zero blessed dependencies remain: `npm list blessed`
- [ ] T079 Manual verification: Launch TUI and test all keyboard shortcuts match blessed behavior
- [ ] T080 Manual verification: Generate active-config.json and compare structure with blessed output (SC-007)
- [ ] T081 Manual verification: Test in 4 terminal emulators (xterm, iTerm2, Windows Terminal, GNOME Terminal) per SC-005
- [ ] T082 Performance benchmark: Verify TUI initialization <500ms and input response <100ms per SC-002
- [ ] T083 Update CLAUDE.md with Ink patterns and component structure (already done by agent context script, verify)
- [ ] T084 Update README.md with Ink-specific testing instructions and troubleshooting
- [ ] T085 Document any behavioral differences from blessed (if any exist)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phases 3-6)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed) or sequentially in priority order
  - Priority order: US1 (P1) → US4 (P2) → US2 (P2) → US3 (P3)
  - Note: US4 and US2 both P2, but US4 (terminal handling) is more critical for production
- **Test Migration (Phase 7)**: Can start after US1-US4 implementation complete
- **Cleanup (Phase 8)**: Depends on all user stories and tests being complete

### User Story Dependencies

- **User Story 1 (P1)**: Depends on Foundational (Phase 2) - No dependencies on other stories - **MVP COMPLETE AFTER THIS**
- **User Story 2 (P2)**: Depends on Foundational (Phase 2) and US1 components (extends App with tabs)
- **User Story 3 (P3)**: Depends on US1 and US2 (enhances existing TreeView and PluginTabs)
- **User Story 4 (P2)**: Depends on US1 App component (adds error handling and cleanup)

### Within Each User Story

- TreeView and StatusBar components can be built in parallel (T012, T013)
- Tests marked [P] within a story can run in parallel
- Integration tests should run after implementation tasks complete
- Each checkpoint validates the story independently

### Parallel Opportunities

- **Phase 1**: T002, T003, T004, T005 can all run in parallel
- **Phase 2**: T008, T009, T010 can run in parallel (different files)
- **Phase 3 (US1)**: T012, T013 parallel; T024-T029 all parallel
- **Phase 4 (US2)**: T031 alone; T039-T042 all parallel
- **Phase 5 (US3)**: T044-T048 all parallel; T050-T052 all parallel
- **Phase 6 (US4)**: T054-T059 all parallel; T060-T062 all parallel
- **Phase 7**: T064-T067 all parallel
- **Phase 8**: T071-T075 all parallel

---

## Parallel Example: User Story 1 Implementation

```bash
# Build TreeView and StatusBar components together:
Task: "Create src/components/StatusBar.tsx with title and help text display"
Task: "Create src/components/TreeView.tsx with useInput hook for arrow keys and space selection"

# Run all integration tests together after implementation:
Task: "Create tests/integration/ink-tui.test.tsx with basic TUI rendering test"
Task: "Add integration test for arrow key navigation in tests/integration/ink-tui.test.tsx"
Task: "Add integration test for space key selection in tests/integration/ink-tui.test.tsx"
Task: "Add integration test for enter key confirmation and config generation in tests/integration/ink-tui.test.tsx"
Task: "Add integration test for 'q' key exit without saving in tests/integration/ink-tui.test.tsx"
Task: "Add integration test for parent node bulk selection in tests/integration/ink-tui.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T005)
2. Complete Phase 2: Foundational (T006-T011) - **CRITICAL BLOCKER**
3. Complete Phase 3: User Story 1 (T012-T030)
4. **STOP and VALIDATE**: Test User Story 1 independently with single-plugin registry
5. Deploy/demo if ready - **THIS IS THE MVP!**

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → **Deploy/Demo (MVP!)**
3. Add User Story 4 → Test independently → **Deploy/Demo (Production-Ready)**
4. Add User Story 2 → Test independently → **Deploy/Demo (Multi-Plugin Support)**
5. Add User Story 3 → Test independently → **Deploy/Demo (Enhanced UX)**
6. Migrate Tests (Phase 7) → **Deploy/Demo (100% Test Coverage)**
7. Cleanup (Phase 8) → **Deploy/Demo (Blessed Removal Complete)**

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (critical path)
2. Once Foundational is done:
   - **Developer A**: User Story 1 (blocking others)
3. After US1 complete:
   - **Developer B**: User Story 2 (depends on US1)
   - **Developer C**: User Story 4 (depends on US1)
   - **Developer D**: Start Test Migration (Phase 7)
4. After US2/US4 complete:
   - **Developer A**: User Story 3 (enhances US1/US2)
5. Final cleanup together (Phase 8)

---

## Success Criteria Verification

Map each task phase to success criteria from spec.md:

- **SC-001** (same keyboard shortcuts): Verified by T079 manual testing
- **SC-002** (<100ms response): Verified by T082 performance benchmark
- **SC-003** (100% test compatibility): Verified by T068, T069, T077
- **SC-004** (unit tests migrated): Verified by T065-T067
- **SC-005** (terminal compatibility): Verified by T081 manual testing
- **SC-006** (same keystrokes): Verified by T079 and integration tests T024-T030
- **SC-007** (identical config output): Verified by T080 manual comparison
- **SC-008** (terminal state restored): Verified by T058, T059, T061-T063
- **SC-009** (resize handling): Verified by T054, T060
- **SC-010** (zero blessed deps): Verified by T071, T078

---

## Notes

- **[P] tasks** = different files, no dependencies, can run in parallel
- **[Story] label** = maps task to specific user story for traceability
- **MVP = User Story 1 only** (T001-T030) - delivers core functionality
- **Production-Ready = US1 + US4** - adds terminal robustness
- **Full Feature Set = All 4 Stories** - complete parity with blessed
- Each user story should be independently completable and testable
- Commit after each task or logical group of tasks
- Stop at any checkpoint to validate story independently
- Foundational phase (Phase 2) is CRITICAL - nothing works without it
- Test migration (Phase 7) can overlap with late-stage user stories
- Cleanup (Phase 8) only after all tests pass

---

## Total Task Count

- **Phase 1 (Setup)**: 5 tasks
- **Phase 2 (Foundational)**: 6 tasks
- **Phase 3 (US1 - MVP)**: 19 tasks
- **Phase 4 (US2)**: 13 tasks
- **Phase 5 (US3)**: 10 tasks
- **Phase 6 (US4)**: 10 tasks
- **Phase 7 (Test Migration)**: 7 tasks
- **Phase 8 (Cleanup)**: 15 tasks

**Total: 85 tasks**

**Parallel Opportunities**: 42 tasks marked [P] can run in parallel within their phases

**MVP Scope** (Phases 1-3): 30 tasks to deliver core functionality
**Full Implementation**: 85 tasks to complete entire migration
