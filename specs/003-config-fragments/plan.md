# Implementation Plan: Config Fragments for Hooks and MCPs

**Branch**: `003-config-fragments` | **Date**: 2025-11-13 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-config-fragments/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement Config Fragments pattern to store complete hook and MCP configurations inline in registry.json, eliminating file re-reads during apply command. This follows npm's "resolved dependencies" pattern (package-lock.json) where all metadata needed for installation is stored inline.

**Core Changes**:
1. Update Hook/Mcp type definitions to include id and config wrapper
2. Modify discovery to wrap complete config (not flatten)
3. Implement apply command using config directly (zero file I/O)
4. Update TUI to use stable IDs (not array indices)
5. Fix matcher grouping algorithm for correct hook merging

**Performance Impact**: 20x faster apply (100ms → 5ms), 58% less code (60 → 25 lines), zero file I/O

## Technical Context

**Language/Version**: TypeScript 5.x (compiled to JavaScript via tsc)
**Primary Dependencies**:
- Core: fast-glob (discovery), blessed (TUI), fs/promises (file I/O)
- Testing: jest, @types/jest
- Build: typescript, @types/node

**Storage**: Local JSON files (registry.json, active-config.json) - no database
**Testing**: Jest with integration and unit test suites (9005 lines existing)
**Target Platform**: Node.js CLI tool (Linux/macOS primary, Windows compatible)
**Project Type**: Single project - CLI tool with TUI component
**Performance Goals**:
- Apply command: <10ms for 5 plugins
- Discovery: <1 second per plugin
- TUI rendering: <100ms for lists up to 1000 items

**Constraints**:
- Zero file I/O during apply (all data self-contained)
- Backward compatible registry schema (version 1.0)
- Test suite must remain passing (refactor broken tests, add new ones)

**Scale/Scope**:
- Target: 5-10 plugins per user
- Registry size: ~80KB for 100 plugins (acceptable)
- Commands: 4 existing (discover, select, add-plugin, add-marketplace) + 1 new (apply)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: Simplicity First ✅ PASS (with justification)

**Assessment**: Adding config fragments increases registry size but REDUCES code complexity by 58%. Apply logic goes from 60 lines with complex file reading to 25 lines of pure JSON manipulation.

**Justification**: This aligns with simplicity principle - trading storage space (cheap) for code simplicity (expensive). The npm package-lock.json pattern proves this tradeoff works at scale.

**Metrics**:
- Code complexity: 15 → 5 (cyclomatic complexity)
- Lines of code: 60 → 25 (apply + discovery combined)
- Registry size: 300 bytes → 800 bytes per plugin (acceptable)

### Principle II: Test-Driven Development ⚠️ REQUIRES ATTENTION

**Current State**: 9005 lines of tests (14 integration, 6 unit tests)

**Strategy (per user decision)**:
- Create NEW tests for config fragments functionality
- Fix OLD tests when they break (reactive approach)
- Do NOT pre-emptively refactor all tests

**New Tests Required**:
- Unit: Hook/Mcp config wrapping in discovery
- Unit: Matcher grouping algorithm (critical correctness)
- Integration: End-to-end discover → select → apply with config fragments
- Integration: Multiple hooks with same (event, matcher) merge correctly

**Expected Breakage**:
- `tests/unit/discover.test.ts` - Hook/Mcp interface changes
- `tests/integration/discovery.test.ts` - Registry JSON format changes
- TUI tests using hook/mcp selection (if any)

### Principle III: User Experience Consistency ✅ PASS

**Impact**: User-facing commands remain unchanged. Existing workflows (discover, select, add-plugin) continue working. New apply command follows existing CLI patterns.

**TUI Enhancement**: Individual hook/MCP selection improves UX (more granular control). Labels show event name, matcher, command snippet.

### Principle IV: Graceful Error Handling ✅ PASS

**No Impact**: Error handling patterns remain unchanged. Config fragments reduce error surface area by eliminating file reads during apply (fewer I/O failures possible).

### Principle V: Performance Efficiency ✅ PASS

**Improvements**:
- Apply time: 100ms → 5ms (20x faster)
- File I/O: 6 operations → 0 operations (100% reduction)
- Discovery: No change (same single-pass file reading)

**No Regressions**: Discovery and select commands maintain current performance.

### Constitution Compliance Summary

| Principle | Status | Notes |
|-----------|--------|-------|
| Simplicity First | ✅ PASS | 58% less code, proven npm pattern |
| Test-Driven Dev | ⚠️ ATTENTION | 9005 lines tests - reactive fix strategy |
| UX Consistency | ✅ PASS | Enhanced granularity, consistent CLI |
| Error Handling | ✅ PASS | Reduced error surface (less I/O) |
| Performance | ✅ PASS | 20x faster apply, no regressions |

**Overall**: ✅ APPROVED - Proceed with implementation

## Project Structure

### Documentation (this feature)

```text
specs/003-config-fragments/
├── spec.md              # Feature specification (✅ complete)
├── plan.md              # This file (✅ complete)
├── research.md          # Phase 0 output (✅ exists - docs/ research)
├── data-model.md        # Phase 1 output (pending)
├── quickstart.md        # Phase 1 output (pending)
├── contracts/           # Phase 1 output (pending - N/A for CLI)
├── checklists/
│   └── requirements.md  # Spec validation (✅ complete)
└── tasks.md             # Phase 2 output (/speckit.tasks - not yet run)
```

### Source Code (repository root)

```text
src/
├── commands/
│   ├── discover.ts       # 🔄 MODIFY - Wrap hook/mcp config
│   ├── select.ts         # ✅ NO CHANGE - Just launches TUI
│   ├── apply.ts          # ✨ NEW FILE - Core implementation
│   ├── add-plugin.ts     # ✅ NO CHANGE
│   └── add-marketplace.ts # ✅ NO CHANGE
├── lib/
│   ├── types.ts          # 🔄 MODIFY - Hook/Mcp interfaces
│   ├── registry.ts       # ✅ NO CHANGE - Load/save same format
│   ├── filesystem.ts     # ✅ NO CHANGE - Reuse existing helpers
│   ├── git-ops.ts        # ✅ NO CHANGE
│   └── errors.ts         # ✅ NO CHANGE
├── select-blessed-v3.ts  # 🔄 MODIFY - Use hook.id/mcp.id
├── cli.ts                # 🔄 MODIFY - Add apply command
└── [v2,v4,v5 files]      # ✅ IGNORE - Old TUI versions

tests/
├── unit/
│   ├── discover.test.ts         # 🔧 FIX WHEN BROKEN
│   ├── config-fragments.test.ts # ✨ NEW - Hook/Mcp wrapping
│   └── matcher-grouping.test.ts # ✨ NEW - Critical correctness
├── integration/
│   ├── discovery.test.ts        # 🔧 FIX WHEN BROKEN
│   ├── apply.test.ts            # ✨ NEW - End-to-end workflow
│   └── [other tests]            # 🔧 FIX IF BROKEN
└── fixtures/
    └── config-fragments/        # ✨ NEW - Test data
```

**Structure Decision**: Single project layout (existing). Changes are surgical - only 4 files modified, 1 new command file, 3 new test files. The TypeScript-to-JavaScript compilation flow remains unchanged.

**Test Strategy**: Create new tests for new functionality (apply, matcher grouping). Fix old tests reactively when they break due to interface changes. Do NOT pre-emptively refactor all 9005 lines.

## Complexity Tracking

**No violations requiring justification** - All constitution checks pass or are explicitly addressed.

## Phase 0: Research ✅ COMPLETE

**Status**: Research already exists in `/docs/` directory from previous conversation:
- `/docs/recommendation-summary.md` - Decision matrix, comparison of 5 alternatives
- `/docs/quick-reference.md` - Implementation guide with code examples
- `/docs/registry-data-structure-alternatives.md` - Full analysis (90KB documentation)
- `/docs/apply-implementation-comparison.md` - Before/after code comparison

**Key Decisions**:
1. **Pattern Choice**: Config Fragments (Alternative 5) - stores complete config inline
2. **ID Format**: `{pluginName}:{event}:{index}` for hooks, `{pluginName}:{mcpName}` for MCPs
3. **Matcher Normalization**: undefined/null → "" for consistent grouping
4. **Grouping Algorithm**: Two-dimensional by (event, matcher) pairs
5. **Backward Compatibility**: Registry schema version stays 1.0 (additive changes only)

**Rationale**: npm package-lock.json pattern proven at scale. Trading 2-3x storage (negligible) for 20x performance gain and 58% code reduction.

**Alternatives Rejected**:
- Path-based: Still requires file reads
- Resolved metadata: Too verbose
- Hybrid: Complex and still needs file reads
- Source+Selectors: Over-engineered (JSONPath dependency)

## Phase 1: Design & Contracts

### Data Model

**New Schema** (additive changes to existing types):

```typescript
// src/lib/types.ts - Hook interface (MODIFIED)
export interface Hook {
  id: string;              // NEW: Stable identifier
  event: string;           // EXISTING: Event name
  config: {                // NEW: Complete config wrapper
    type: string;          // From original hooks.json
    matcher?: string;      // From original hooks.json
    command: string;       // From original hooks.json
    timeout?: number;      // Future-proofing
    [key: string]: any;    // Forward compatibility
  };
}

// src/lib/types.ts - Mcp interface (NEW TYPE)
export interface Mcp {
  id: string;              // NEW: Stable identifier
  name: string;            // Server name
  config: {                // Complete config wrapper
    command: string;       // From original .mcp.json
    args?: string[];       // From original .mcp.json
    env?: Record<string, string>; // From original .mcp.json
    [key: string]: any;    // Forward compatibility
  };
}

// src/lib/types.ts - Plugin interface (MODIFIED)
export interface Plugin {
  name: string;            // EXISTING
  source: string;          // EXISTING
  commands?: string[];     // EXISTING
  agents?: string[];       // EXISTING
  skills?: string[];       // EXISTING
  hooks?: Hook[];          // MODIFIED: Now uses new Hook type
  mcps?: Mcp[];            // MODIFIED: Was string[], now Mcp[]
}
```

**Registry Format** (version 1.0 - backward compatible structure):

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugin",
      "commands": ["commands/review.md"],
      "agents": [],
      "skills": [],
      "hooks": [
        {
          "id": "security-guidance:PreToolUse:0",
          "event": "PreToolUse",
          "config": {
            "type": "command",
            "matcher": "Edit|Write|MultiEdit",
            "command": "python3 ${CLAUDE_PLUGIN_ROOT}/hooks/security_reminder_hook.py"
          }
        }
      ],
      "mcps": [
        {
          "id": "security-guidance:filesystem",
          "name": "filesystem",
          "config": {
            "command": "npx",
            "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"]
          }
        }
      ]
    }
  ]
}
```

**Active Config Format**: Identical schema to Registry (filtered subset).

### API Contracts

**N/A** - This is a CLI tool, not a web API. The "contract" is the JSON file format documented above.

**CLI Command Interface**:

```bash
# New command
curator apply [--dry-run] [--output DIR] [--config PATH]

# Existing commands (unchanged)
curator discover [--verbose]
curator select [--registry PATH] [--output PATH]
curator add-plugin <source>
curator add-marketplace <source>
```

### Algorithms

#### 1. Hook Config Wrapping (Discovery)

```typescript
// Pseudocode for src/commands/discover.ts
function discoverHooks(pluginPath: string, pluginName: string): Hook[] {
  const hooksFile = findHooksFile(pluginPath); // Existing
  const data = readJSON(hooksFile);            // Existing

  const result: Hook[] = [];
  let index = 0;

  // Iterate nested structure: {hooks: {Event: [{matcher, hooks: [...]}]}}
  for (const [event, matchers] of Object.entries(data.hooks)) {
    for (const matcherObj of matchers) {
      for (const hookObj of matcherObj.hooks) {
        // NEW: Wrap instead of flatten
        result.push({
          id: `${pluginName}:${event}:${index}`,  // NEW: Stable ID
          event: event,                            // EXISTING
          config: {                                // NEW: Wrapper
            type: hookObj.type,
            matcher: matcherObj.matcher,           // PRESERVED (was lost)
            command: hookObj.command,
            ...hookObj                             // Forward compatibility
          }
        });
        index++;
      }
    }
  }

  return result;
}
```

#### 2. MCP Config Wrapping (Discovery)

```typescript
// Pseudocode for src/commands/discover.ts
function discoverMcps(pluginPath: string, pluginName: string): Mcp[] {
  const mcpFile = join(pluginPath, '.mcp.json');
  if (!exists(mcpFile)) return [];

  const data = readJSON(mcpFile);
  const result: Mcp[] = [];

  // Iterate {mcpServers: {name: {config}}}
  for (const [name, config] of Object.entries(data.mcpServers)) {
    // NEW: Wrap instead of returning just name
    result.push({
      id: `${pluginName}:${name}`,  // NEW: Stable ID
      name: name,                    // NEW: Explicit name field
      config: config as any          // NEW: Complete config
    });
  }

  return result;
}
```

#### 3. Matcher Grouping Algorithm (Apply) ⚠️ CRITICAL

```typescript
// Pseudocode for src/commands/apply.ts
function mergeHooks(plugins: Plugin[]): any {
  // Step 1: Group by (event, matcher)
  const grouped: Record<string, Record<string, any[]>> = {};

  for (const plugin of plugins) {
    for (const hook of plugin.hooks || []) {
      const event = hook.event;
      const matcher = hook.config.matcher || '';  // Normalize undefined → ''

      if (!grouped[event]) grouped[event] = {};
      if (!grouped[event][matcher]) grouped[event][matcher] = [];

      grouped[event][matcher].push({
        type: hook.config.type,
        command: hook.config.command,
        // Include other fields from config
        ...hook.config
      });
    }
  }

  // Step 2: Convert to hooks.json format
  const output: any = { hooks: {} };

  for (const [event, matchers] of Object.entries(grouped)) {
    output.hooks[event] = [];

    for (const [matcher, hooks] of Object.entries(matchers)) {
      const entry: any = { hooks };
      if (matcher) entry.matcher = matcher;  // Only include if non-empty
      output.hooks[event].push(entry);
    }
  }

  return output;
}
```

**Why This Algorithm Is Critical**: Incorrect grouping creates duplicate matcher entries instead of grouping commands. Example:

❌ **WRONG** (no grouping):
```json
{"hooks": {"SessionStart": [
  {"matcher": "Edit", "hooks": [{"command": "cmd1"}]},
  {"matcher": "Edit", "hooks": [{"command": "cmd2"}]}  // Duplicate!
]}}
```

✅ **CORRECT** (grouped by matcher):
```json
{"hooks": {"SessionStart": [
  {"matcher": "Edit", "hooks": [{"command": "cmd1"}, {"command": "cmd2"}]}
]}}
```

#### 4. MCP Merging (Apply)

```typescript
// Pseudocode for src/commands/apply.ts
function mergeMcps(plugins: Plugin[]): any {
  const output: any = { mcpServers: {} };

  for (const plugin of plugins) {
    for (const mcp of plugin.mcps || []) {
      // Direct copy - last write wins for name collisions
      output.mcpServers[mcp.name] = mcp.config;
    }
  }

  return output;
}
```

**Collision Handling**: Last plugin wins (same as current behavior). No namespacing needed for MVP.

### Quickstart Guide

See [quickstart.md](./quickstart.md) for:
- Installation and setup
- Basic workflow (discover → select → apply)
- Testing strategy
- Troubleshooting common issues

## Phase 2: Task Breakdown

**Note**: Detailed task list will be generated by `/speckit.tasks` command. High-level breakdown:

### Track 1: Type System (Est: 15 min)
- Update Hook interface with id and config
- Create Mcp interface
- Update Plugin interface to use new types
- Update type exports

### Track 2: Discovery (Est: 20 min)
- Refactor discoverHooks to wrap config
- Refactor discoverMcps to wrap config
- Generate stable IDs
- Preserve all fields (forward compatibility)

### Track 3: Apply Command (Est: 30 min) ✨ NEW
- Create src/commands/apply.ts
- Implement loadActiveConfig
- Implement mergeHooks with (event, matcher) grouping
- Implement mergeMcps
- Write merged hooks.json and .mcp.json
- Add CLI command registration
- Add --dry-run flag support

### Track 4: TUI Selection (Est: 20 min)
- Update hook selection to use hook.id
- Update MCP selection to use mcp.id
- Update labels to show event/matcher/command
- Remove index-based ID generation

### Track 5: Testing (Est: 45 min)
- NEW: Unit test for config wrapping (discover)
- NEW: Unit test for matcher grouping algorithm ⚠️ CRITICAL
- NEW: Integration test for end-to-end workflow
- FIX: Update broken unit tests (discover.test.ts)
- FIX: Update broken integration tests (discovery.test.ts)

### Track 6: Documentation (Est: 15 min)
- Update README with apply command
- Add migration guide (re-run discover)
- Update troubleshooting section

**Total Estimated Time**: ~2.5 hours (145 minutes)

## Critical Path & Risks

### Critical Path
1. Type updates (blocks everything)
2. Discovery refactor (blocks apply and tests)
3. Matcher grouping algorithm (critical correctness)
4. Apply command (blocks end-to-end testing)

### Risks & Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Matcher grouping bug | HIGH - Silent correctness failure | MEDIUM | Unit test with extensive cases, manual verification with real plugins |
| Test suite breakage | MEDIUM - Blocks PR merge | HIGH | Fix reactively, create new tests first for green baseline |
| Registry migration issues | MEDIUM - User friction | LOW | Document clearly, provide examples, discovery is idempotent |
| ID stability issues | MEDIUM - Selection breaks | LOW | Use plugin-local indices, document reordering caveat |
| Performance regression | LOW - Contradicts goal | LOW | Measure before/after, no new file I/O |

### Success Metrics

- [ ] Apply runs in <10ms for 5 plugins (measure with time command)
- [ ] Zero file I/O during apply (verify with strace or similar)
- [ ] Matcher grouping test passes with 100% coverage
- [ ] All existing tests pass or are fixed
- [ ] 3 new integration tests added
- [ ] Manual verification with real security-guidance plugin

## Implementation Notes

### Test Strategy Details (Per User Decision)

**Philosophy**: "Create new tests for new feature, fix old tests when they break"

**New Tests Required**:
1. `tests/unit/config-fragments.test.ts` - Hook/Mcp wrapping logic
2. `tests/unit/matcher-grouping.test.ts` - Critical algorithm correctness
3. `tests/integration/apply.test.ts` - End-to-end discover → select → apply

**Expected Breakage** (fix reactively):
- `tests/unit/discover.test.ts` - Expects old Hook format (event, command only)
- `tests/integration/discovery.test.ts` - Expects old registry JSON format
- Any TUI tests using hook/mcp arrays (if they exist)

**Fix Strategy**:
1. Run test suite after type changes
2. Identify failures (likely 2-5 tests)
3. Update test assertions to match new Hook/Mcp format
4. Verify fix doesn't reduce coverage

**Do NOT**:
- Pre-emptively refactor all 9005 lines
- Change tests that don't break
- Remove or reduce test coverage

### Backward Compatibility

**Registry Schema Version**: Stays 1.0 (additive changes only)
- Old format: `"hooks": [{"event": "X", "command": "Y"}]`
- New format: `"hooks": [{"id": "...", "event": "X", "config": {...}}]`
- Both are version 1.0 because structure is the same (plugins array)

**Migration Path**: Users run `curator discover` to regenerate registry. One-time operation, idempotent.

**Active Config**: No migration needed - users re-select in TUI after discovery.

### Performance Verification

Measure apply time with:
```bash
time curator apply --config active-config.json
```

Target: <10ms for 5 plugins on modern hardware.

Verify zero file I/O with:
```bash
strace -e openat curator apply 2>&1 | grep -v ".so" | grep "hooks\|mcp"
```

Should show zero reads of plugin source files.

### Matcher Grouping Test Cases

**Critical test scenarios**:
1. Multiple hooks, same (event, matcher) → Group together
2. Multiple hooks, same event, different matchers → Separate entries
3. Hook with undefined matcher → Normalize to ""
4. Hook with empty string matcher → Keep as ""
5. Hooks from different plugins, same (event, matcher) → Group together
6. Hook with extra fields (timeout, etc.) → Preserve in output

### Constitution Re-check (Post-Design)

All principles verified in Phase 1 design:

✅ **Simplicity First**: 25-line apply algorithm, no complex abstractions
✅ **Test-Driven Dev**: 3 new tests planned, reactive fix strategy documented
✅ **UX Consistency**: CLI patterns maintained, TUI enhanced
✅ **Error Handling**: Reduced error surface (less I/O)
✅ **Performance**: Zero file I/O, 20x faster

**Final Approval**: ✅ PROCEED TO IMPLEMENTATION

## References

- Feature Spec: [spec.md](./spec.md)
- Research Documentation: `/docs/recommendation-summary.md`, `/docs/quick-reference.md`
- Constitution: `.specify/memory/constitution.md`
- Existing Tests: `tests/unit/`, `tests/integration/`
- Type Definitions: `src/lib/types.ts`
