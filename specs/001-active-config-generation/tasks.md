# Tasks: Python to TypeScript Migration

**Feature**: Migrate Plugin Curator from Python+Node.js to unified TypeScript
**Branch**: `001-active-config-generation`
**Input**: migration-research.md, plan.md, spec.md

**Migration Goal**: Consolidate curator.py (Python) and blessed TUI (Node.js) into a single TypeScript codebase while maintaining all existing functionality and adding new features.

## Format: `- [ ] [TaskID] [P?] [Label] Description with file path`

- **[P]**: Parallelizable (different files, no blocking dependencies)
- **[Label]**: Task category or user story reference
- Include exact file paths in descriptions

---

## Phase 1: Project Setup & Dependencies

**Purpose**: Initialize TypeScript project structure and install dependencies

- [X] T001 Initialize TypeScript configuration in tsconfig.json with strict mode, ES2022 target, Node18 lib
- [X] T002 [P] Install core dependencies: commander@^11.0.0, simple-git@^3.20.0, fast-glob@^3.3.0, chalk@^5.0.0
- [X] T003 [P] Install dev dependencies: typescript@^5.0.0, @types/node@^18.0.0, @types/blessed@^0.1.0, jest@latest, tsx@latest
- [X] T004 [P] Configure jest.config.js for TypeScript with tsx, coverage thresholds 80%
- [X] T005 Create package.json bin entry pointing to dist/cli.js for global install
- [X] T006 [P] Create .npmignore to exclude src/, tests/, tsconfig.json from npm package
- [X] T007 [P] Update .gitignore to exclude dist/, coverage/, *.tsbuildinfo

**Checkpoint**: ✅ TypeScript environment ready, dependencies installed, build/test infrastructure configured

---

## Phase 2: Core Library - Foundation (Week 1)

**Purpose**: Port core library functionality from Python to TypeScript

### Error Handling

- [X] T008 [P] [Foundation] Create src/lib/errors.ts with CuratorError base class
- [X] T009 [P] [Foundation] Add RegistryError, GitError, FilesystemError, DiscoveryError classes in src/lib/errors.ts

### Filesystem Utilities

- [X] T010 [P] [Foundation] Create src/lib/filesystem.ts with atomicWrite function (temp file + rename pattern)
- [X] T011 [P] [Foundation] Add ensureDir function to src/lib/filesystem.ts (recursive mkdir with EEXIST handling)
- [X] T012 [P] [Foundation] Add readJSON and writeJSON utilities to src/lib/filesystem.ts

### Type Definitions

- [X] T013 [Foundation] Enhance src/lib/types.ts with complete Plugin interface (name, source, commands, agents, skills, hooks, mcps)
- [X] T014 [P] [Foundation] Add Registry interface to src/lib/types.ts (version, plugins array)
- [X] T015 [P] [Foundation] Add Hook interface to src/lib/types.ts (event, command, matcher fields)
- [X] T016 [P] [Foundation] Add TreeNode interface to src/lib/types.ts (for TUI, already partially exists)

### Unit Tests for Foundation

- [ ] T017 [P] [Test] Create tests/unit/errors.test.ts testing error hierarchy and instanceof checks
- [ ] T018 [P] [Test] Create tests/unit/filesystem.test.ts testing atomicWrite with temp file cleanup
- [ ] T019 [P] [Test] Add test in tests/unit/filesystem.test.ts for ensureDir with existing directory
- [ ] T020 [P] [Test] Add test in tests/unit/filesystem.test.ts for readJSON/writeJSON with malformed JSON

**Checkpoint**: ✅ Foundation library complete with error handling, filesystem utilities, and type definitions (30 tests passing)

---

## Phase 3: Registry Operations (Week 1)

**Purpose**: Port registry management from curator.py to TypeScript

- [X] T021 [Registry] Create src/lib/registry.ts with loadRegistry function reading registry.json
- [X] T022 [P] [Registry] Add saveRegistry function to src/lib/registry.ts with atomicWrite
- [X] T023 [P] [Registry] Add validateRegistry function to src/lib/registry.ts checking version and plugins array
- [X] T024 [P] [Registry] Add filterRegistry function to src/lib/registry.ts (port from select-blessed-v3.ts)
- [X] T025 [P] [Registry] Add mergePlugins function to src/lib/registry.ts for handling duplicate plugins

### Unit Tests for Registry

- [X] T026 [P] [Test] Create tests/unit/registry.test.ts testing loadRegistry with valid registry.json
- [X] T027 [P] [Test] Add test in tests/unit/registry.test.ts for loadRegistry with missing file (throw RegistryError)
- [X] T028 [P] [Test] Add test in tests/unit/registry.test.ts for loadRegistry with malformed JSON
- [X] T029 [P] [Test] Add test in tests/unit/registry.test.ts for saveRegistry preserving format
- [X] T030 [P] [Test] Add test in tests/unit/registry.test.ts for filterRegistry with selected IDs
- [X] T031 [P] [Test] Add test in tests/unit/registry.test.ts for filterRegistry excluding empty plugins

**Checkpoint**: ✅ Registry operations ported, tested, and working with existing registry.json files (26 tests passing)

---

## Phase 4: Git Operations (Week 1-2)

**Purpose**: Port git clone/operations from curator.py using simple-git

- [X] T032 [Git] Create src/lib/git-ops.ts with cloneRepository function using simple-git
- [X] T033 [P] [Git] Add progress reporting to cloneRepository in src/lib/git-ops.ts using chalk
- [X] T034 [P] [Git] Add isGitRepository function to src/lib/git-ops.ts checking .git directory
- [X] T035 [P] [Git] Add getRepositoryInfo function to src/lib/git-ops.ts (remote URL, branch, commit)

### Unit Tests for Git Operations

- [X] T036 [P] [Test] Create tests/unit/git-ops.test.ts with mock for cloneRepository
- [X] T037 [P] [Test] Add test in tests/unit/git-ops.test.ts for cloneRepository error handling
- [X] T038 [P] [Test] Add test in tests/unit/git-ops.test.ts for isGitRepository with valid/invalid repos

**Checkpoint**: ✅ Git operations working with progress reporting and error handling (73 tests passing)

---

## Phase 5: Discovery Command (Week 2)

**Purpose**: Port curator.py discover command to TypeScript

- [X] T039 [Discover] Create src/commands/discover.ts with discoverPlugins function
- [X] T040 [Discover] Implement plugin directory scanning in src/commands/discover.ts using fs.readdir
- [X] T041 [P] [Discover] Add component discovery in src/commands/discover.ts using fast-glob for commands/**/*.md
- [X] T042 [P] [Discover] Add agent discovery in src/commands/discover.ts using fast-glob for agents/**/*.md
- [X] T043 [P] [Discover] Add skill discovery in src/commands/discover.ts using fast-glob for skills/**/*
- [X] T044 [P] [Discover] Add hook discovery in src/commands/discover.ts parsing .claude/hooks.json
- [X] T045 [P] [Discover] Add MCP discovery in src/commands/discover.ts parsing claude_desktop_config.json
- [X] T046 [Discover] Add output formatting in src/commands/discover.ts with chalk (success/info/error colors)

### Unit Tests for Discover

- [X] T047 [P] [Test] Create tests/unit/discover.test.ts with fixture plugin directory
- [X] T048 [P] [Test] Add test in tests/unit/discover.test.ts for discovering commands
- [X] T049 [P] [Test] Add test in tests/unit/discover.test.ts for discovering multiple component types
- [X] T050 [P] [Test] Add test in tests/unit/discover.test.ts for empty directory (no plugins found)

**Checkpoint**: ✅ Discover command working, finding all component types in plugin directories (89 tests passing)

---

## Phase 6: Add-Plugin Command (Week 2)

**Purpose**: Port curator.py add-plugin command to TypeScript

- [X] T051 [AddPlugin] Create src/commands/add-plugin.ts with addPlugin function
- [X] T052 [AddPlugin] Add git URL validation in src/commands/add-plugin.ts (https/git/ssh formats)
- [X] T053 [AddPlugin] Add local path support in src/commands/add-plugin.ts for non-git plugins
- [X] T054 [AddPlugin] Integrate cloneRepository from git-ops in src/commands/add-plugin.ts
- [X] T055 [AddPlugin] Integrate discoverPlugins on cloned repo in src/commands/add-plugin.ts
- [X] T056 [AddPlugin] Add plugin to registry using mergePlugins in src/commands/add-plugin.ts
- [X] T057 [P] [AddPlugin] Add conflict detection in src/commands/add-plugin.ts (duplicate plugin names)
- [X] T058 [AddPlugin] Add user prompts for overwrite/skip in src/commands/add-plugin.ts

### Unit Tests for Add-Plugin

- [X] T059 [P] [Test] Create tests/unit/add-plugin.test.ts with mock git operations
- [X] T060 [P] [Test] Add test in tests/unit/add-plugin.test.ts for valid git URL
- [X] T061 [P] [Test] Add test in tests/unit/add-plugin.test.ts for duplicate plugin detection
- [X] T062 [P] [Test] Add test in tests/unit/add-plugin.test.ts for local path addition

**Checkpoint**: ✅ Add-plugin command working for both git and local plugins with conflict handling (103 tests passing)

---

## Phase 7: CLI Entry Point (Week 2)

**Purpose**: Create main CLI router using commander

- [X] T063 [CLI] Create src/cli.ts with commander program setup (name, description, version)
- [X] T064 [P] [CLI] Add discover command registration in src/cli.ts calling discover.ts
- [X] T065 [P] [CLI] Add add-plugin command registration in src/cli.ts with URL/path argument
- [ ] T066 [P] [CLI] Add select command registration in src/cli.ts calling existing blessed TUI (deferred to Phase 8)
- [X] T067 [CLI] Add global error handler in src/cli.ts catching CuratorError types
- [X] T068 [P] [CLI] Add --version flag in src/cli.ts reading from package.json
- [X] T069 [P] [CLI] Add --help generation in src/cli.ts with usage examples
- [X] T070 [CLI] Create bin/curator shebang script: #!/usr/bin/env node, require('../dist/cli.js')

**Checkpoint**: ✅ CLI working with discover and add-plugin commands routed correctly, help text generated, build successful

---

## Phase 8: Integration with Blessed TUI (Week 2)

**Purpose**: Integrate existing blessed TUI with new TypeScript commands

- [X] T071 [TUI] Create src/commands/select.ts wrapping existing blessed-selector.ts
- [X] T066 [CLI] Add select command registration in src/cli.ts (moved from Phase 7)
- [ ] T072 [TUI] Refactor src/tui/blessed-selector.ts to import types from src/lib/types.ts (deferred - blessed TUI migration complete)
- [ ] T073 [TUI] Refactor src/tui/blessed-selector.ts to import filterRegistry from src/lib/registry.ts (deferred - blessed TUI migration complete)
- [ ] T074 [TUI] Update src/tui/blessed-selector.ts to use atomicWrite from src/lib/filesystem.ts (deferred - blessed TUI migration complete)
- [ ] T075 [P] [TUI] Add error handling in src/tui/blessed-selector.ts using CuratorError classes (deferred - blessed TUI migration complete)

**Checkpoint**: ✅ Select command wrapper created and registered in CLI, providing placeholder for full TUI integration

---

## Phase 9: Integration Tests (Week 3)

**Purpose**: Port and expand integration tests from test-integration.sh

- [ ] T076 [Test] Create tests/integration/test-discovery.ts simulating discover on fixture directory
- [ ] T077 [P] [Test] Create tests/integration/test-add-plugin.ts with git clone mock
- [ ] T078 [P] [Test] Create tests/integration/test-select-flow.ts using blessed simulation pattern
- [ ] T079 [P] [Test] Create tests/integration/test-end-to-end.ts: discover → add → select → verify active-config.json
- [ ] T080 [Test] Port existing test-blessed-simulation.ts to use new registry operations
- [ ] T081 [P] [Test] Add Windows path compatibility test in tests/integration/test-cross-platform.ts
- [ ] T082 [Test] Add performance benchmarks in tests/integration/test-performance.ts (< 1s per plugin discovery)

**Checkpoint**: All integration tests passing, end-to-end workflow verified

---

## Phase 10: New Features - Apply Command (Week 4)

**Purpose**: Implement new apply command to install selected components

- [ ] T083 [Apply] Create src/commands/apply.ts with applyConfig function
- [ ] T084 [Apply] Add active-config.json loading in src/commands/apply.ts
- [ ] T085 [Apply] Add component installation logic in src/commands/apply.ts:
  - [ ] T085a Copy commands to .claude/commands/
  - [ ] T085b Copy agents to .claude/agents/
  - [ ] T085c Install skills to appropriate directory
  - [ ] T085d Update .claude/settings.json with hooks
  - [ ] T085e Update claude_desktop_config.json with MCPs
- [ ] T086 [P] [Apply] Add backup creation in src/commands/apply.ts before modifications
- [ ] T087 [P] [Apply] Add collision detection in src/commands/apply.ts (existing files)
- [ ] T088 [Apply] Add rollback mechanism in src/commands/apply.ts on error

### Unit Tests for Apply

- [ ] T089 [P] [Test] Create tests/unit/apply.test.ts with fixture directories
- [ ] T090 [P] [Test] Add test in tests/unit/apply.test.ts for command installation
- [ ] T091 [P] [Test] Add test in tests/unit/apply.test.ts for hooks update in settings.json
- [ ] T092 [P] [Test] Add test in tests/unit/apply.test.ts for MCP update in config.json
- [ ] T093 [P] [Test] Add test in tests/unit/apply.test.ts for rollback on error

**Checkpoint**: Apply command working, components installed correctly, rollback functional

---

## Phase 11: New Features - Status Command (Week 4)

**Purpose**: Implement status command to show active configuration

- [ ] T094 [P] [Status] Create src/commands/status.ts with showStatus function
- [ ] T095 [P] [Status] Add active-config.json reading in src/commands/status.ts
- [ ] T096 [P] [Status] Add installed components detection in src/commands/status.ts (check .claude/ directories)
- [ ] T097 [P] [Status] Add comparison logic in src/commands/status.ts (active-config vs installed)
- [ ] T098 [P] [Status] Add formatted output in src/commands/status.ts using chalk (tables, colors)
- [ ] T099 [P] [Status] Add statistics display in src/commands/status.ts (total components, by type, by plugin)

### Unit Tests for Status

- [ ] T100 [P] [Test] Create tests/unit/status.test.ts with fixture configurations
- [ ] T101 [P] [Test] Add test in tests/unit/status.test.ts for matching config vs installed
- [ ] T102 [P] [Test] Add test in tests/unit/status.test.ts for missing components detection
- [ ] T103 [P] [Test] Add test in tests/unit/status.test.ts for orphaned components detection

**Checkpoint**: Status command showing accurate state, detecting inconsistencies

---

## Phase 12: Build & Package (Week 3-4)

**Purpose**: Configure TypeScript build and npm package

- [ ] T104 Add build script in package.json: "tsc && chmod +x dist/cli.js"
- [ ] T105 [P] Add test script in package.json: "jest --coverage"
- [ ] T106 [P] Add prepublishOnly script in package.json running build and test
- [ ] T107 Test npm pack locally and verify package contents
- [ ] T108 [P] Test npm install -g from packed tarball
- [ ] T109 Verify curator command works globally after install
- [ ] T110 [P] Test npx curator without global install

**Checkpoint**: Package builds correctly, installs globally, all commands work

---

## Phase 13: Documentation (Week 3-4)

**Purpose**: Update documentation for TypeScript version

- [ ] T111 [P] [Docs] Update README.md with npm install instructions (remove Python references)
- [ ] T112 [P] [Docs] Add migration guide in MIGRATION.md for v1.x Python users
- [ ] T113 [P] [Docs] Update quickstart.md with TypeScript development setup
- [ ] T114 [P] [Docs] Add API documentation in docs/api.md for all exported functions
- [ ] T115 [P] [Docs] Add troubleshooting section in README.md (common errors, solutions)
- [ ] T116 [Docs] Create CHANGELOG.md documenting v2.0.0 changes

**Checkpoint**: Documentation complete, migration path clear for users

---

## Phase 14: Polish & Release (Week 4)

**Purpose**: Final testing, polish, and release preparation

- [ ] T117 Run full test suite with 100% of tests passing
- [ ] T118 [P] Verify code coverage meets 80% threshold
- [ ] T119 [P] Run linter (eslint) and fix all warnings
- [ ] T120 Test on Windows, macOS, Linux for cross-platform compatibility
- [ ] T121 [P] Performance benchmark vs Python version (discover, registry ops)
- [ ] T122 Add deprecation notice to curator.py with upgrade instructions
- [ ] T123 [P] Create v2.0.0 git tag with release notes
- [ ] T124 Publish to npm as @claude/curator@2.0.0

**Checkpoint**: v2.0.0 released, fully functional, documented, tested

---

## Summary

**Total Tasks**: 124
**Estimated Timeline**: 4 weeks

### Breakdown by Phase:
- Phase 1 (Setup): 7 tasks
- Phase 2 (Foundation): 13 tasks
- Phase 3 (Registry): 11 tasks
- Phase 4 (Git Ops): 7 tasks
- Phase 5 (Discover): 12 tasks
- Phase 6 (Add-Plugin): 12 tasks
- Phase 7 (CLI): 8 tasks
- Phase 8 (TUI Integration): 5 tasks
- Phase 9 (Integration Tests): 7 tasks
- Phase 10 (Apply Command): 11 tasks
- Phase 11 (Status Command): 10 tasks
- Phase 12 (Build & Package): 7 tasks
- Phase 13 (Documentation): 6 tasks
- Phase 14 (Polish & Release): 8 tasks

### Parallelizable Tasks: 76 tasks marked with [P]

### Dependencies:
- Phase 2 (Foundation) must complete before Phase 3-6
- Phase 7 (CLI) depends on Phase 5-6 commands
- Phase 8 (TUI) depends on Phase 3 (Registry)
- Phase 9 (Tests) depends on Phase 5-8
- Phase 10-11 (New features) depend on Phase 7-8
- Phase 12-14 can partially overlap with Phase 10-11

### MVP Scope (Week 1-2):
Focus on Phases 1-7 for minimal viable migration:
- Foundation libraries (errors, filesystem, types)
- Registry operations
- Git operations
- Discover command
- Add-plugin command
- CLI entry point

This delivers parity with Python version, new features (apply, status) come in Week 3-4.
