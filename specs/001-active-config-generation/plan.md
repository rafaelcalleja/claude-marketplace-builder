# Implementation Plan: Migrate to Node.js/TypeScript Architecture

**Branch**: `001-active-config-generation` | **Date**: 2025-11-12 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-active-config-generation/spec.md`

**Note**: This plan covers migrating the entire Plugin Curator from Python+Node.js to a unified Node.js/TypeScript architecture.

## Summary

The current Plugin Curator has a split architecture: Python (curator.py) for CLI operations and Node.js (blessed) for the TUI selector. This creates complexity with two runtimes, two package managers, and duplicated logic. The migration will consolidate all functionality into a single Node.js/TypeScript codebase, leveraging TypeScript's type safety, blessed's mature TUI capabilities, and simpler distribution via npm. The end result will be a unified `curator` CLI tool that handles discovery, plugin management, selection, and activation all in one runtime.

## Technical Context

**Language/Version**: Node.js 18+ / TypeScript 5.0+
**Primary Dependencies**:
- blessed (TUI interface) - already in use
- fs-extra (enhanced filesystem operations)
- simple-git (git operations)
- chalk (terminal colors/formatting)
- commander or yargs (CLI framework)

**Storage**: File-based (registry.json, active-config.json) - no database
**Testing**:
- jest (unit tests)
- tsx (TypeScript execution for integration tests)
- existing blessed simulation tests

**Target Platform**: Cross-platform CLI (Linux, macOS, Windows via Node.js)
**Project Type**: Single CLI application
**Performance Goals**:
- Plugin discovery: < 1 second per plugin
- TUI rendering: < 100ms for 1000 items
- Registry operations: < 100ms

**Constraints**:
- Must maintain compatibility with existing registry.json format
- No breaking changes to user workflows
- Single binary distribution via npm

**Scale/Scope**:
- Support 10+ plugins with 100+ total components
- Handle multiple project configurations
- Offline-first after initial git clones

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Simplicity First ✅ PASS
**Rationale**: Migration actually *reduces* complexity by eliminating dual runtime overhead. Single codebase in TypeScript is simpler than maintaining Python + Node.js. Code organization will remain under 500 lines per module.

### II. Test-Driven Development ✅ PASS
**Rationale**: All existing tests will be migrated:
- Integration test for discovery/add-plugin workflows
- Blessed simulation tests already in TypeScript
- New tests for ported Python functionality

### III. User Experience Consistency ✅ PASS
**Rationale**: Migration is transparent to users. All CLI commands (`discover`, `add-plugin`, `select`) maintain identical interfaces. Error messages and feedback patterns remain consistent.

### IV. Graceful Error Handling ✅ PASS
**Rationale**: TypeScript enables better error typing. Will maintain all existing try-catch patterns and improve with typed error classes.

### V. Performance Efficiency ✅ PASS
**Rationale**: Node.js filesystem operations are as fast as Python's. Git operations use optimized simple-git library. TUI already meets performance targets with blessed.

**GATE RESULT**: ✅ ALL CHECKS PASS - No violations, proceed to Phase 0

## Project Structure

### Documentation (this feature)

```text
specs/001-active-config-generation/
├── plan.md              # This file
├── research.md          # Phase 0: Migration strategy & best practices
├── data-model.md        # Phase 1: Registry/Config TypeScript interfaces
├── quickstart.md        # Phase 1: Developer onboarding
├── contracts/           # Phase 1: Internal API contracts
│   ├── cli-commands.ts  # CLI command signatures
│   ├── registry-ops.ts  # Registry operations interface
│   └── tui-api.ts       # TUI component interface
└── tasks.md             # Phase 2: Implementation tasks (created by /speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── commands/
│   ├── discover.ts      # Port from curator.py discover
│   ├── add-plugin.ts    # Port from curator.py add-plugin
│   ├── select.ts        # Wrapper for blessed TUI (already exists)
│   └── apply.ts         # NEW: Apply active-config to system
│
├── lib/
│   ├── registry.ts      # Port registry operations from Python
│   ├── filesystem.ts    # File operations utilities
│   ├── git-ops.ts       # Git clone/operations
│   └── types.ts         # Shared TypeScript interfaces (already exists)
│
├── tui/
│   └── blessed-selector.ts  # Existing blessed TUI (keep)
│
└── cli.ts               # Main CLI entry point

tests/
├── integration/
│   ├── test-blessed-simulation.ts  # Already exists
│   ├── test-discovery.ts           # Port from test-integration.sh
│   └── test-end-to-end.ts          # Full workflow test
│
└── unit/
    ├── registry.test.ts
    ├── filesystem.test.ts
    └── git-ops.test.ts

bin/
└── curator              # npm binary executable
```

**Structure Decision**: Single project structure chosen because this is a CLI tool, not a web app or multi-platform system. All code lives under `src/` with clear separation between commands (user-facing), lib (internal logic), and tui (interface). Tests mirror the source structure for easy navigation.

## Complexity Tracking

> No violations detected - table not needed

## Phase 0: Research & Migration Strategy

### Research Tasks

1. **Python to TypeScript Port Best Practices**
   - Decision needed: How to handle Python glob patterns in Node.js
   - Decision needed: Best practices for CLI argument parsing (commander vs yargs vs clipanion)
   - Decision needed: Error handling patterns in async TypeScript

2. **Git Operations in Node.js**
   - Research: simple-git vs nodegit vs dugite
   - Decision needed: How to handle git authentication for private repos
   - Best practices: Progress reporting for long-running git clones

3. **Filesystem Operations**
   - Research: fs-extra vs native fs/promises
   - Decision needed: Symlink strategy (Windows compatibility)
   - Best practices: Atomic writes for registry.json

4. **CLI Distribution**
   - Research: npm global install vs npx vs standalone binary (pkg/nexe)
   - Decision needed: How to bundle TypeScript for distribution
   - Best practices: Cross-platform executable generation

### Unknowns to Resolve

- **NEEDS CLARIFICATION**: Should we support Python 3.x alongside Node.js during migration?
  - Provisional: No, clean break migration with deprecation notice

- **NEEDS CLARIFICATION**: How to handle existing user data (registry.json format changes)?
  - Provisional: Maintain backward compatibility, no format changes

- **NEEDS CLARIFICATION**: Migration timeline and backward compatibility period
  - Provisional: Single migration, no compatibility layer needed

## Phase 1: Design Artifacts

### Deliverables

1. **data-model.md**: TypeScript interfaces for:
   - Registry structure
   - Plugin metadata
   - Component types (Command, Agent, Skill, Hook, MCP)
   - ActiveConfig structure
   - CLI command contracts

2. **contracts/**: API contracts for:
   - CLI command signatures (discover, add-plugin, select, apply, status)
   - Registry operations (load, save, filter, validate)
   - Git operations (clone, pull, validate)
   - Filesystem operations (copy, symlink, backup)
   - TUI interface (buildTree, flatten, selection handling)

3. **quickstart.md**: Developer guide for:
   - Setting up TypeScript development environment
   - Running tests
   - Building and testing CLI locally
   - Contributing to the migration

## Phase 2: Implementation Tasks

**Note**: This section will be populated by `/speckit.tasks` command after Phase 1 completes.

Tasks will include:
- Port registry operations to TypeScript
- Port discovery logic to TypeScript
- Port add-plugin functionality
- Integrate with existing blessed TUI
- Create unified CLI entry point
- Migrate integration tests
- Create npm package configuration
- Update documentation

## Migration Milestones

### M1: Core Library Port (Week 1)
- ✅ TypeScript project setup
- ✅ Port registry.ts operations
- ✅ Port filesystem.ts utilities
- ✅ Unit tests for ported code

### M2: CLI Commands Port (Week 2)
- ✅ Port discover command
- ✅ Port add-plugin command
- ✅ Integrate with existing select (blessed)
- ✅ CLI entry point and routing

### M3: Testing & Integration (Week 3)
- ✅ Integration tests migrated
- ✅ End-to-end workflow tests
- ✅ Documentation updates
- ✅ npm package ready

### M4: New Features (Week 4)
- ✅ Implement apply command
- ✅ Implement status command
- ✅ Final testing and polish

## Success Metrics

- ✅ All existing functionality works in TypeScript
- ✅ All tests pass (unit + integration)
- ✅ Installation is `npm install -g curator` (single command)
- ✅ No Python dependencies required
- ✅ Performance meets or exceeds Python version
- ✅ Documentation complete and accurate
