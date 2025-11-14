# Implementation Plan: Upgrade to Ink 6.5.0

**Branch**: `005-ink-upgrade` | **Date**: 2025-11-14 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/005-ink-upgrade/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Upgrade the Ink TUI framework from version 3.2.0 to 6.5.0 to maintain compatibility, access modern features, and benefit from performance improvements. This upgrade involves updating the Ink package, resolving breaking changes, updating related dependencies (React types, testing libraries), and ensuring all existing TUI functionality continues working without regressions.

## Technical Context

**Language/Version**: TypeScript 5.9 (compiled to CommonJS via tsc)
**Primary Dependencies**: Ink (3.2.0 → 6.5.0), React 18.3.1, @types/react 18.3.26, ink-testing-library 2.1.0
**Storage**: N/A (dependency upgrade)
**Testing**: Jest with ink-testing-library
**Target Platform**: Node.js (terminal applications)
**Project Type**: Single (TypeScript CLI application with TUI components)
**Performance Goals**: TUI rendering < 100ms, no memory leaks, equal or better startup time than Ink 3.2.0
**Constraints**: Zero regression in existing TUI functionality, maintain test coverage, TypeScript compilation must succeed
**Scale/Scope**: Existing TUI components in src/ directory, all tests in tests/ directory

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Simplicity First

✅ **COMPLIANT**: This is a dependency upgrade focused on maintaining existing functionality. No new complex abstractions are being introduced. The work involves updating package versions and resolving breaking changes.

### II. Test-Driven Development

✅ **COMPLIANT**: The upgrade requires all existing integration tests to pass. The spec explicitly states "System MUST verify that all existing automated tests pass after the upgrade" (FR-009) and "Code coverage remains at or above current levels" (SC-005).

### III. User Experience Consistency

✅ **COMPLIANT**: The upgrade maintains existing UX patterns. Success criterion SC-001 requires "All existing TUI screens render correctly without visual regressions" and SC-006 requires "All interactive TUI components respond to user input as they did before the upgrade."

### IV. Graceful Error Handling

✅ **COMPLIANT**: Existing error handling will be preserved. Any breaking changes that affect error handling will be addressed to maintain graceful degradation behavior.

### V. Performance Efficiency

✅ **COMPLIANT**: Success criterion SC-007 explicitly requires "Application startup time is equal to or better than the current Ink 3.2.0 version." Performance improvements in Ink 6.5.0 should maintain or improve existing performance.

**Overall Assessment**: ✅ All constitution principles are satisfied. This upgrade maintains existing architecture and quality standards while updating dependencies.

## Project Structure

### Documentation (this feature)

```text
specs/005-ink-upgrade/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output - breaking changes & migration guide
├── data-model.md        # N/A - no data model changes for dependency upgrade
├── quickstart.md        # Phase 1 output - upgrade steps summary
├── contracts/           # N/A - no API contracts for dependency upgrade
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
# Single project structure
src/
├── commands/           # CLI commands (select.ts, apply.ts, etc.)
├── components/         # Ink TUI components (App.tsx, TreeView.tsx, etc.)
├── models/            # Data models
├── services/          # Business logic
└── select-ink.tsx     # Ink-based TUI entry point

tests/
├── unit/              # Unit tests for components and services
│   ├── components/    # Ink component tests
│   └── *.test.ts
└── integration/       # Integration tests

package.json           # Dependency definitions
tsconfig.json         # TypeScript configuration
jest.config.js        # Jest configuration
```

**Structure Decision**: Using existing single project structure. The upgrade will touch:
1. `package.json` - Update Ink and related dependencies
2. `src/components/` - Any Ink component API changes
3. `src/select-ink.tsx` - Main Ink TUI entry point
4. `tests/unit/components/` - Update test imports if needed
5. TypeScript configuration - Ensure compatibility with Ink 6.5.0 types

## Complexity Tracking

> **Not applicable** - No constitution violations. This is a straightforward dependency upgrade maintaining existing functionality.

## Phase 0: Research (Breaking Changes Analysis)

### Research Tasks

1. **Ink 3.x to 6.x Breaking Changes**
   - Research official Ink CHANGELOG and migration guides for versions 4.0, 5.0, and 6.0
   - Identify API removals, renames, and behavior changes
   - Document required code changes

2. **React Compatibility**
   - Verify React 18.3.1 compatibility with Ink 6.5.0
   - Check for required React peer dependency updates
   - Document any React API changes affecting Ink usage

3. **Testing Library Compatibility**
   - Research ink-testing-library versions compatible with Ink 6.5.0
   - Check @testing-library/react compatibility
   - Document testing API changes

4. **TypeScript Type Definitions**
   - Verify @types/react version compatibility
   - Check if Ink 6.5.0 includes built-in TypeScript types or requires @types/ink
   - Document type definition changes

5. **Current Component Inventory**
   - Audit existing Ink components in src/components/
   - Identify Ink API usage patterns
   - Map components to potential breaking changes

**Output**: `research.md` with decisions on:
- Complete list of breaking changes affecting this codebase
- Required dependency version updates
- Component migration patterns
- Testing strategy for validating the upgrade

## Phase 1: Migration Design

**Prerequisites**: `research.md` complete with all breaking changes identified

### 1. Migration Checklist (quickstart.md)

Generate step-by-step migration guide:
- Pre-upgrade checklist (backup, baseline tests)
- Dependency update sequence
- Code change categories
- Testing validation steps
- Rollback procedure

### 2. Component Migration Map

For each affected Ink component:
- Current API usage
- Required changes for Ink 6.5.0
- Testing strategy
- Risk assessment (low/medium/high)

### 3. Agent Context Update

Run `.specify/scripts/bash/update-agent-context.sh claude` to add:
- Ink 6.5.0 to active technologies
- Updated React version (if changed)
- Updated testing library versions

**Output**:
- `quickstart.md` - Migration execution guide
- Updated `CLAUDE.md` with Ink 6.5.0 technology stack

## Phase 2: Task Generation

**Covered by `/speckit.tasks` command** - Not executed in this plan phase.

The tasks.md will include:
1. Update package.json dependencies
2. Run npm install and verify lock file
3. Fix TypeScript compilation errors
4. Update component imports and API usage
5. Update test imports and assertions
6. Run test suite and fix failures
7. Visual regression testing
8. Performance validation
9. Documentation updates

## Risk Assessment

### High Risk Areas

1. **Custom Hooks**: If the codebase uses custom React hooks with Ink components, these may need updates
2. **Testing Library**: ink-testing-library may have breaking changes requiring test rewrites
3. **Type Definitions**: TypeScript strict mode may reveal previously hidden type issues

### Mitigation Strategies

1. **Incremental Testing**: After each code change, run affected tests immediately
2. **Visual Validation**: Manual testing of all TUI screens after upgrade
3. **Performance Baseline**: Capture current performance metrics before upgrade
4. **Git Branch**: All work on feature branch with easy rollback capability

### Rollback Plan

If upgrade fails:
1. Discard changes: `git reset --hard origin/main`
2. Remove node_modules: `rm -rf node_modules`
3. Reinstall old dependencies: `npm ci`
4. Verify tests pass

## Success Validation

After completing the upgrade, validate:

1. ✅ All TypeScript compilation succeeds without errors
2. ✅ `npm run build` completes successfully
3. ✅ All unit tests pass (npm test)
4. ✅ All integration tests pass
5. ✅ Manual TUI testing shows no visual regressions
6. ✅ Performance metrics equal or better than baseline
7. ✅ Test coverage maintained or improved

## Next Steps

After `/speckit.plan` completion:
1. Review `research.md` for breaking changes
2. Review `quickstart.md` for migration steps
3. Run `/speckit.tasks` to generate detailed task list
4. Execute tasks in dependency order
5. Validate success criteria
