# Implementation Plan: Fix Python Migration Gaps

**Branch**: `002-fix-python-migration` | **Date**: 2025-11-13 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-fix-python-migration/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Fix 5 critical bugs from incomplete Python→TypeScript migration:
1. **Hooks discovery** - Flatten nested structure correctly and extract event+command pairs
2. **plugin.json support** - Read configuration file and use custom paths for all components
3. **MCP discovery** - Change filename from `claude_desktop_config.json` to `.mcp.json`
4. **Skills validation** - Only count directories containing `SKILL.md`
5. **Custom paths** - Support array-based file lists and custom directories

**Technical Approach**: Test-Driven Development (TDD) - Write failing tests first, then fix implementation to match Python behavior exactly.

## Technical Context

**Language/Version**: TypeScript 5.x (Node.js 18+)
**Primary Dependencies**:
- `fast-glob` (file pattern matching)
- `chalk` (terminal colors)
- `simple-git` (git operations)
- `jest` (testing framework)

**Storage**: File system (JSON registry + plugin directories)
**Testing**: Jest with integration and unit tests
**Target Platform**: Cross-platform CLI (Linux, macOS, Windows)
**Project Type**: Single project (CLI tool)
**Performance Goals**:
- Plugin discovery: <1s per plugin
- Hook flattening: <100ms for 100 hooks
- No regression vs Python performance

**Constraints**:
- Must maintain backward compatibility with existing registry.json
- Zero breaking changes for existing plugins
- Code behavior must match Python implementation exactly

**Scale/Scope**:
- Support 10+ marketplaces with 100+ plugins each
- Handle plugins with mixed component types
- Process nested hooks structures with multiple events

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: Simplicity First ✅
- Fixes are localized to `src/commands/discover.ts`
- No new abstractions needed
- Total code change: ~200 lines modified/added
- Each fix addresses single responsibility

### Principle II: Test-Driven Development ✅
- **CRITICAL**: All 5 problems use TDD approach
- Write failing test → Fix code → Verify all tests pass
- Integration tests cover complete workflows
- Test fixtures from Python implementation

### Principle III: User Experience Consistency ✅
- No changes to CLI interface
- Maintain existing success/warning/error message patterns
- No new user-facing commands

### Principle IV: Graceful Error Handling ✅
- Malformed plugin.json: log warning, use defaults
- Missing files: return empty arrays (no crashes)
- Invalid JSON: catch errors, provide clear messages

### Principle V: Performance Efficiency ✅
- Use glob patterns (existing)
- No performance regression
- Single pass through file system

**GATE STATUS**: ✅ PASS - All principles satisfied, no violations

## Project Structure

### Documentation (this feature)

```text
specs/002-fix-python-migration/
├── spec.md              # Feature specification
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (Python code analysis)
├── data-model.md        # Phase 1 output (Hook, PluginJson entities)
├── quickstart.md        # Phase 1 output (TDD workflow guide)
├── contracts/           # Phase 1 output (Type definitions)
│   └── discovery-types.ts
├── checklists/
│   └── requirements.md  # Spec validation checklist
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
src/
├── commands/
│   ├── discover.ts          # [MODIFY] All 5 fixes here
│   ├── add-plugin.ts         # [NO CHANGE] Uses discover functions
│   └── add-marketplace.ts    # [NO CHANGE] Uses discover functions
└── lib/
    └── types.ts              # [MODIFY] Add Hook interface

tests/
├── integration/
│   ├── discover.test.ts      # [MODIFY] Add tests for all 5 problems
│   ├── add-plugin.test.ts    # [NO CHANGE] Existing tests should pass
│   └── add-marketplace.test.ts # [NO CHANGE] Existing tests should pass
└── unit/
    └── discover.test.ts      # [NEW] Unit tests for helper functions

.archive/
└── python-backup/
    └── curator.py            # [REFERENCE] Source of truth for correct behavior
```

**Structure Decision**: Single project structure fits perfectly. All changes localized to `src/commands/discover.ts` with supporting tests. No new modules needed.

## Complexity Tracking

> **No violations** - All constitution principles satisfied without exceptions.

## Phase 0: Research & Analysis

**Goal**: Extract correct implementation patterns from Python code

### Research Tasks

1. **Python Hooks Implementation**
   - File: `.archive/python-backup/curator.py` lines 96-132
   - Extract: Exact flattening algorithm
   - Extract: Fallback file search order
   - Extract: Type filtering logic

2. **Python plugin.json Handling**
   - File: `.archive/python-backup/curator.py` lines 484-492
   - Extract: Reading strategy
   - Extract: Default fallback logic
   - Extract: How config passed to discovery functions

3. **Python MCP Discovery**
   - File: `.archive/python-backup/curator.py` lines 135-152
   - Extract: Correct filename (`.mcp.json`)
   - Extract: Server name extraction logic

4. **Python Skills Validation**
   - File: `.archive/python-backup/curator.py` lines 74-93
   - Extract: SKILL.md glob pattern
   - Extract: Directory extraction logic

5. **Python Custom Paths**
   - File: `.archive/python-backup/curator.py` lines 37-71
   - Extract: Array vs string handling
   - Extract: Relative path resolution

### Expected Research Outputs

Document in `research.md`:
- Exact Python algorithms for each component
- Test data from Python test fixtures
- Expected input/output formats
- Edge case handling strategies

## Phase 1: Design

### Data Model

**Key Entities** (to be documented in `data-model.md`):

1. **Hook** (CORRECTED FORMAT)
   ```typescript
   interface Hook {
     event: string;    // Extracted from object key
     command: string;  // From hook_obj["command"]
   }
   ```

2. **PluginJson** (NEW)
   ```typescript
   interface PluginJson {
     name?: string;
     commands?: string | string[];
     agents?: string | string[];
     skills?: string[];
     hooks?: string;
     mcpServers?: string;
   }
   ```

3. **ComponentPath**
   ```typescript
   type ComponentPath = string | string[];
   ```

### API Contracts

**Modified Function Signatures** (to be documented in `contracts/discovery-types.ts`):

```typescript
// NEW: Read plugin.json
function readPluginJson(pluginPath: string): PluginJson | null;

// MODIFIED: All discovery functions now accept pluginJson
function discoverHooks(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Hook[]>;

function discoverMcps(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;

function discoverSkills(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;

function discoverCommands(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;

function discoverAgents(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;
```

### Quickstart

**TDD Workflow** (to be documented in `quickstart.md`):

For each of the 5 problems:
1. Create test fixture (from Python test data)
2. Write failing test that demonstrates bug
3. Run test suite - verify failure
4. Implement fix following Python algorithm
5. Run test suite - verify ALL tests pass (including existing 159)
6. Commit with descriptive message

**Order of Implementation** (Priority based on spec):
1. Problem 2 (plugin.json) - CRITICAL prerequisite for all others
2. Problem 1 (hooks) - CRITICAL, most visible bug
3. Problem 3 (MCP) - Important filename fix
4. Problem 4 (skills) - Important validation fix
5. Problem 5 (custom paths) - Enhancement

## Phase 2: Implementation Tasks

**Will be generated by `/speckit.tasks` command**

High-level task breakdown:
1. Setup: Create test fixtures from Python data
2. Problem 2: Implement plugin.json reading (tests first)
3. Problem 1: Fix hooks flattening (tests first)
4. Problem 3: Fix MCP filename (tests first)
5. Problem 4: Fix skills validation (tests first)
6. Problem 5: Add custom paths support (tests first)
7. Integration: Verify with real marketplace (anthropics/claude-code)
8. Documentation: Update README with changes

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Breaking existing plugins | HIGH | Run full test suite after each change; verify 159 tests pass |
| Python behavior unclear | MEDIUM | Use root-cause-analyst report; compare outputs on same inputs |
| Test coverage gaps | MEDIUM | Add integration test for each of 5 problems; use real fixtures |
| Performance regression | LOW | Benchmark before/after; no new file I/O introduced |

## Success Validation

After all fixes implemented:

1. **Test Suite**: All 159 existing tests + new tests pass
2. **Real Marketplace**: `npm run dev add-marketplace https://github.com/anthropics/claude-code` shows:
   - Hooks: 3 plugins with hooks discovered
   - Format: Hooks in `{event, command}` format
   - Skills: Correct count (only dirs with SKILL.md)
3. **Python Parity**: Run same plugin through both implementations, verify identical output
4. **No Regressions**: All existing plugins continue to work

## Notes

- **NO backward compatibility (BC) code** - Remove `.claude/hooks.json` fallback (deprecated)
- **Python is source of truth** - When in doubt, check `.archive/python-backup/curator.py`
- **Test EVERYTHING** - Each problem gets dedicated test coverage
- **Atomic commits** - One problem per commit for easy review/revert

---

**STATUS**: ✅ Ready for Phase 0 (Research) - Proceed to analyze Python implementation in detail
