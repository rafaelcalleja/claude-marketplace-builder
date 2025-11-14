# Implementation Plan: TUI Library Migration from Blessed to Ink

**Branch**: `004-ink-migration` | **Date**: 2025-11-13 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-ink-migration/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Migrate the interactive terminal user interface from the blessed library to Ink (React-based TUI framework). The migration must maintain complete functional parity with the existing select-blessed-v3.ts implementation, including all keyboard shortcuts, navigation patterns, and selection behaviors. All integration and unit tests must be updated to work with the new Ink-based implementation while preserving identical output (active-config.json structure and content).

**Primary Goal**: Replace blessed with Ink while maintaining 100% behavioral compatibility and test coverage.

**Technical Approach**: Decompose the monolithic blessed implementation into React components using Ink's component model, migrate tests to use Ink's testing utilities, and remove all blessed dependencies.

## Technical Context

**Language/Version**: TypeScript 5.9 (compiled to CommonJS via tsc)
**Primary Dependencies**: Ink 5.2.1, React 18.3.1, @types/react 18.3.26
**Testing**: Jest 30.2.0 with ts-jest 29.4.5
**Target Platform**: Node.js 18+ on Linux, macOS, Windows
**Project Type**: Single CLI project (TypeScript compiled to dist/)
**Performance Goals**: <100ms input response, <500ms TUI initialization for 10 plugins
**Constraints**: Must maintain identical keyboard shortcuts, must restore terminal state on all exit paths
**Scale/Scope**: 3 main source files (select implementation, command interface, type definitions), ~15 test files to update

**Additional Context**:
- Current implementation: select-blessed-v3.ts (~550 lines) uses blessed screen, list, listbar, and box widgets
- Package structure: Source in src/, compiled output in dist/, tests in tests/{unit,integration}/
- Build: `npm run build` → tsc compilation → dist/cli.js with shebang
- Current blessed dependencies: blessed@0.1.81, @types/blessed@0.1.25, blessed-contrib@4.11.0 (not actively used)
- Ink already installed: ink@5.2.1, React already present

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: Simplicity First
✅ **COMPLIANT** - Migration replaces one library with another without adding architectural complexity. React component model may increase file count slightly but improves maintainability through separation of concerns. Each component will have single responsibility (tree rendering, tab navigation, keyboard handling).

**Justification**: While Ink introduces React patterns, this is inherent to the library choice (mandated by feature spec) and actually simplifies state management compared to blessed's imperative event model.

### Principle II: Test-Driven Development
✅ **COMPLIANT** - All existing integration tests will be migrated to test Ink components. test-integration.sh validation will continue. Manual TUI testing will be documented for visual verification.

### Principle III: User Experience Consistency
✅ **COMPLIANT** - Feature spec (FR-013) explicitly requires maintaining existing keyboard shortcuts and selection behavior. UX feedback patterns (✓, ✖, ⚠️) will be preserved.

### Principle IV: Graceful Error Handling
✅ **COMPLIANT** - Existing error handling (registry loading, file permissions, JSON parsing) will be preserved. Terminal cleanup will be enhanced using Ink's built-in cleanup mechanisms.

### Principle V: Performance Efficiency
✅ **COMPLIANT** - Performance goals align with constitution (<100ms for TUI rendering, <1s for local operations). Ink's virtual rendering may improve performance over blessed's direct terminal manipulation for complex trees.

**Constitution Compliance: PASSED** - No violations. All principles satisfied by migration plan.

## Project Structure

### Documentation (this feature)

```text
specs/004-ink-migration/
├── plan.md              # This file (/speckit.plan command output)
├── spec.md              # Feature specification
├── research.md          # Phase 0 output - Ink patterns and migration strategies
├── data-model.md        # Phase 1 output - Component state and tree structure
├── quickstart.md        # Phase 1 output - Development and testing guide
├── contracts/           # Phase 1 output - Component interface contracts
│   ├── tree-component.md
│   ├── tab-navigation.md
│   └── selection-state.md
├── checklists/
│   └── requirements.md  # Spec quality checklist (already created)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created yet)
```

### Source Code (repository root)

```text
src/
├── components/          # NEW: Ink React components
│   ├── App.tsx         # Main TUI application component
│   ├── PluginTabs.tsx  # Tab navigation component
│   ├── TreeView.tsx    # Hierarchical tree rendering
│   ├── StatusBar.tsx   # Header/help display
│   └── types.ts        # Component-specific types
├── lib/
│   ├── types.ts        # Existing: Registry, Plugin, TreeNode types
│   ├── registry.ts     # Existing: filterRegistry(), writeActiveConfig()
│   └── tree-utils.ts   # NEW: Tree traversal utilities (extracted from blessed impl)
├── commands/
│   └── select.ts       # UPDATED: Entry point, launches Ink app
└── select-ink.tsx      # NEW: Main Ink implementation (replaces select-blessed-v3.ts)

tests/
├── integration/
│   ├── ink-tui.test.tsx           # NEW: Ink TUI integration tests
│   ├── hook-selection.test.ts     # UPDATED: Adapt to Ink
│   └── [other tests preserved]
├── unit/
│   ├── tree-utils.test.ts         # NEW: Test tree utilities
│   ├── component-state.test.tsx   # NEW: Component state management
│   └── [other tests preserved]
└── __mocks__/                     # NEW: Ink testing mocks

# TO BE REMOVED after migration:
src/select-blessed-v3.ts (excluded from tsconfig, will be deleted)
tests/integration/test-blessed-tui.ts
tests/integration/test-blessed-simulation.ts
```

**Structure Decision**: Single project structure maintained. New src/components/ directory added for React components following Ink's component-based architecture. Existing lib/ utilities preserved and enhanced. Tests reorganized to use Ink's testing utilities (@testing-library/react with ink-testing-library).

## Complexity Tracking

> **No Constitution violations - this section intentionally left minimal**

No violations to justify. The migration maintains simplicity by:
- Replacing imperative blessed code with declarative React components
- Each component has single responsibility (tree, tabs, keyboard, status)
- Total line count expected to remain similar (~600 lines across components vs ~550 in blessed)
- No new architectural patterns beyond React component model (required by Ink)

## Phase 0: Research & Discovery

**Objective**: Resolve all technical unknowns about Ink patterns, testing strategies, and migration approach.

### Research Tasks

1. **Ink Component Patterns**
   - How to structure hierarchical tree views in Ink
   - Keyboard input handling with useInput() hook
   - State management patterns for multi-tab navigation
   - Best practices for terminal dimension handling

2. **Testing Strategy**
   - ink-testing-library vs @testing-library/react integration
   - How to simulate keyboard events in Ink tests
   - Strategies for testing stateful components with selections
   - Mocking terminal dimensions for test predictability

3. **Migration Patterns**
   - Blessed screen → Ink App component mapping
   - Blessed list widget → Custom Tree component with useInput
   - Blessed listbar → Tab navigation component
   - Event-driven blessed code → React hooks patterns

4. **Terminal State Management**
   - Ink's automatic cleanup mechanisms
   - Handling Ctrl+C and graceful shutdown
   - Terminal resize handling in Ink
   - Cursor visibility and raw mode management

5. **Dependencies & Build**
   - Ink peer dependencies verification (React 18.x compatible)
   - TypeScript configuration for JSX/TSX files
   - Jest configuration for testing React components
   - Package.json updates (add ink-testing-library, remove blessed)

**Output**: `research.md` documenting decisions, patterns, and code examples for each area.

## Phase 1: Design & Architecture

**Objective**: Define component structure, data flow, and API contracts before implementation.

### Artifacts to Generate

#### 1. data-model.md
Define the component state model and data flow:

**Component State**:
- `AppState`: Current tab index, selected component IDs, registry data
- `TreeState`: Flattened tree items, cursor position, expanded nodes
- `SelectionState`: Set of selected IDs, partial selection tracking

**Data Flow**:
- Registry loading → AppState initialization
- User input → State updates → Component re-renders
- Selection confirmation → Registry filtering → File write
- Tab navigation → State preservation across switches

**Tree Structure**:
- TreeNode hierarchy (existing from lib/types.ts)
- Flattening algorithm for rendering
- Parent-child relationship traversal for bulk selection

#### 2. contracts/ Directory

**tree-component.md**:
```typescript
interface TreeViewProps {
  nodes: TreeNode[];
  selectedIds: Set<string>;
  cursorPosition: number;
  onSelect: (id: string) => void;
  onNavigate: (direction: 'up' | 'down') => void;
}
```

**tab-navigation.md**:
```typescript
interface TabNavigationProps {
  plugins: Plugin[];
  activeTab: number;
  onTabChange: (index: number) => void;
}
```

**selection-state.md**:
```typescript
interface SelectionManager {
  selected: Set<string>;
  toggle: (id: string, node: TreeNode) => void;
  isFullySelected: (node: TreeNode) => boolean;
  isPartiallySelected: (node: TreeNode) => boolean;
}
```

#### 3. quickstart.md
Developer guide for working with the new Ink implementation:

- **Setup**: Installing dependencies, TypeScript configuration
- **Running**: `npm run select` → tsx src/select-ink.tsx
- **Testing**: `npm test` → Jest with ink-testing-library
- **Debugging**: Using Ink DevTools, console logging strategies
- **Contributing**: Adding new keyboard shortcuts, extending component props

### Agent Context Update

After Phase 1 artifacts are created, run:
```bash
.specify/scripts/bash/update-agent-context.sh claude
```

This will update `.claude/CLAUDE.md` to include:
- Ink 5.2.1 (React-based TUI framework)
- ink-testing-library (component testing)
- Updated project structure with src/components/

## Phase 2: Task Generation

**NOT PERFORMED IN THIS COMMAND**

Phase 2 (task breakdown) is handled by the `/speckit.tasks` command, which will:
- Break down implementation into atomic tasks
- Define dependencies between tasks
- Create integration and unit test tasks
- Generate `tasks.md` with priority ordering

**Next Command**: `/speckit.tasks` to generate the implementation task list.

## Implementation Notes

### Key Considerations

1. **Backward Compatibility**: The blessed implementation (select-blessed-v3.ts) should remain functional during migration for rollback capability. Only remove after Ink version is verified.

2. **Test Migration Strategy**:
   - Start with unit tests for tree utilities (pure functions)
   - Migrate integration tests to use ink-testing-library
   - Preserve test assertions - only update test harness
   - Manual verification checklist for visual/keyboard behavior

3. **Incremental Approach**:
   - Build Ink components alongside blessed implementation
   - Use feature flag or separate entry point during development
   - Switch over atomically once all tests pass
   - Remove blessed dependencies in final cleanup commit

4. **Performance Validation**:
   - Benchmark TUI initialization with 10-plugin registry
   - Profile keyboard input latency
   - Compare memory usage between blessed and Ink
   - Document any performance regressions with mitigation plans

5. **Documentation Updates**:
   - Update package.json scripts for Ink entry point
   - Document any behavioral differences (if unavoidable)
   - Add troubleshooting section for Ink-specific issues
   - Update README with new testing instructions

## Success Criteria Mapping

Each success criterion from spec.md maps to verification tasks:

- **SC-001** (same keyboard shortcuts): Manual verification checklist + integration tests
- **SC-002** (<100ms response): Performance benchmarks in tests
- **SC-003** (100% test compatibility): Jest test suite must pass
- **SC-004** (unit tests migrated): All unit tests updated and passing
- **SC-005** (terminal compatibility): Manual testing matrix (xterm, iTerm2, Windows Terminal, GNOME Terminal)
- **SC-006** (same keystrokes): Integration test assertions for workflow steps
- **SC-007** (identical config output): Snapshot testing for active-config.json
- **SC-008** (terminal state restored): Automated cleanup tests + manual verification
- **SC-009** (resize handling): Integration test with dimension changes
- **SC-010** (zero blessed deps): package.json validation

## Risk Assessment

### High Risk
- **Ink behavioral differences**: Ink may handle terminal control differently than blessed
  - *Mitigation*: Extensive cross-platform testing, manual verification matrix
  - *Fallback*: Keep blessed implementation available for critical issues

### Medium Risk
- **Test migration complexity**: Ink testing may require significant test rewrites
  - *Mitigation*: Start with pure function tests, use ink-testing-library docs extensively
  - *Fallback*: Prioritize integration tests over unit tests if migration is difficult

- **Performance regression**: React rendering overhead vs blessed's direct manipulation
  - *Mitigation*: Early benchmarking, profiling, optimize component re-renders
  - *Fallback*: Accept minor (<50ms) regression if within SC-002 threshold

### Low Risk
- **TypeScript/JSX configuration**: Should be straightforward
  - *Mitigation*: Use standard tsconfig settings for React

- **Dependency conflicts**: React 18.x already present and compatible
  - *Mitigation*: Lock file should prevent version mismatches

## Post-Implementation Checklist

- [ ] All integration tests pass (`npm test`)
- [ ] Manual TUI testing complete across 4 terminal emulators
- [ ] Performance benchmarks meet SC-002 threshold
- [ ] Active-config.json output verified identical to blessed version
- [ ] Terminal state cleanup verified on all exit paths
- [ ] blessed, @types/blessed, blessed-contrib removed from package.json
- [ ] select-blessed-v3.ts and related files deleted
- [ ] CLAUDE.md updated with Ink patterns
- [ ] README updated with Ink-specific testing instructions
- [ ] Constitution re-check passed

## Appendix: File-Level Changes

**Files to Create** (~8 files):
- src/select-ink.tsx (main Ink implementation)
- src/components/App.tsx
- src/components/PluginTabs.tsx
- src/components/TreeView.tsx
- src/components/StatusBar.tsx
- src/components/types.ts
- src/lib/tree-utils.ts
- tests/integration/ink-tui.test.tsx

**Files to Modify** (~3 files):
- src/commands/select.ts (change entry point)
- package.json (dependencies)
- tsconfig.json (include TSX, adjust excludes)

**Files to Delete** (~7 files):
- src/select-blessed-v3.ts
- src/select-blessed-v3.js (if exists)
- tests/integration/test-blessed-tui.ts
- tests/integration/test-blessed-simulation.ts
- tests/manual/verify-tui-lifecycle.ts
- Other deprecated blessed versions already excluded from tsconfig

**Total Impact**: ~18 files touched, net +1 files (8 new - 7 deleted), ~600 lines of new code.
