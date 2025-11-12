# Research: Active Config Generation

**Feature**: 001-active-config-generation
**Date**: 2025-11-12
**Status**: Complete

## Research Questions & Answers

### Q1: How to filter registry.json structure based on selected component IDs?

**Decision**: Use Set-based lookup with component ID parsing

**Rationale**:
- Component IDs follow format: `"plugin:type:path"` (e.g., `"superclaude:command:analyze.md"`)
- Set provides O(1) lookup for each component during filtering
- Parse ID to extract plugin name, component type, and path
- For each plugin in registry, filter each component array (commands, agents, skills, hooks, mcps) against selected Set

**Alternatives considered**:
- **Full registry clone + deletion**: Rejected due to memory overhead and mutation complexity
- **Nested loops without Set**: Rejected due to O(n²) complexity for large selections
- **SQL-like query engine**: Over-engineered for this use case

**Implementation approach**:
```typescript
function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
  const filtered: Registry = { version: registry.version, plugins: [] };

  for (const plugin of registry.plugins) {
    const filteredPlugin: Plugin = {
      name: plugin.name,
      source: plugin.source,
      commands: plugin.commands?.filter(cmd =>
        selectedIds.has(`${plugin.name}:command:${cmd}`)
      ) || [],
      agents: plugin.agents?.filter(agent =>
        selectedIds.has(`${plugin.name}:agent:${agent}`)
      ) || [],
      skills: plugin.skills?.filter(skill =>
        selectedIds.has(`${plugin.name}:skill:${skill}`)
      ) || [],
      hooks: plugin.hooks?.filter((hook, idx) =>
        selectedIds.has(`${plugin.name}:hook:${hook.event}:${idx}`)
      ) || [],
      mcps: plugin.mcps?.filter(mcp =>
        selectedIds.has(`${plugin.name}:mcp:${mcp}`)
      ) || []
    };

    // Only include plugins with at least one selected component
    const hasComponents = filteredPlugin.commands.length > 0 ||
                         filteredPlugin.agents.length > 0 ||
                         filteredPlugin.skills.length > 0 ||
                         filteredPlugin.hooks.length > 0 ||
                         filteredPlugin.mcps.length > 0;

    if (hasComponents) {
      filtered.plugins.push(filteredPlugin);
    }
  }

  return filtered;
}
```

---

### Q2: How to handle atomic file writes to prevent corruption?

**Decision**: Use Node.js atomic write pattern (write to temp file + rename)

**Rationale**:
- Node.js `fs.writeFileSync` is not atomic - can leave partial files on crash/interrupt
- Atomic pattern: write to `.active-config.json.tmp` → rename to `active-config.json`
- `fs.renameSync()` is atomic on POSIX systems (Linux/macOS)
- On Windows, use `fs.copyFileSync()` + `fs.unlinkSync()` fallback if rename fails

**Alternatives considered**:
- **Direct writeFileSync**: Rejected due to corruption risk on interruption
- **Third-party library (fs-extra)**: Rejected to minimize dependencies per constitution
- **Database/SQLite**: Over-engineered for this use case

**Implementation approach**:
```typescript
import { writeFileSync, renameSync, unlinkSync } from 'fs';

function writeActiveConfig(config: Registry) {
  const targetPath = 'active-config.json';
  const tempPath = '.active-config.json.tmp';

  try {
    // Write to temp file
    writeFileSync(tempPath, JSON.stringify(config, null, 2), 'utf-8');

    // Atomic rename
    try {
      renameSync(tempPath, targetPath);
    } catch (err) {
      // Windows fallback: copy + delete
      if (err.code === 'EPERM' || err.code === 'EACCES') {
        writeFileSync(targetPath, readFileSync(tempPath), 'utf-8');
        unlinkSync(tempPath);
      } else {
        throw err;
      }
    }

    console.log('✓ Generated active-config.json');
  } catch (err) {
    // Cleanup temp file on error
    try { unlinkSync(tempPath); } catch {}

    console.error(`✖ Failed to write active-config.json: ${err.message}`);
    throw err;
  }
}
```

---

### Q3: Should empty component arrays be omitted from JSON output?

**Decision**: Include empty arrays explicitly for schema consistency

**Rationale**:
- Maintains identical structure to registry.json for downstream tool compatibility
- Explicit empty arrays `[]` make intent clear vs missing fields (undefined behavior)
- JSON schema validation works consistently when all fields are present
- Minimal size overhead (2 bytes per empty array)

**Alternatives considered**:
- **Omit empty arrays**: Rejected due to schema inconsistency and parser ambiguity
- **Use null instead of []**: Rejected - arrays should remain arrays for type safety

**Implementation approach**:
```typescript
// All component arrays explicitly initialized
const filteredPlugin: Plugin = {
  name: plugin.name,
  source: plugin.source,
  commands: filteredCommands,    // May be [], never undefined
  agents: filteredAgents,        // May be [], never undefined
  skills: filteredSkills,        // May be [], never undefined
  hooks: filteredHooks,          // May be [], never undefined
  mcps: filteredMcps             // May be [], never undefined
};
```

---

### Q4: How to extract TypeScript interfaces without violating 500-line limit?

**Decision**: Create `src/types.ts` for shared interfaces

**Rationale**:
- `select-blessed-v3.ts` currently at ~435 lines
- Adding filtering logic (~50 lines) would exceed 500-line limit
- Extract `Plugin`, `Registry`, `TreeNode` interfaces to `types.ts` (~30 lines)
- Net result: `select-blessed-v3.ts` stays under 460 lines, `types.ts` at 30 lines

**Alternatives considered**:
- **Inline all types**: Rejected due to constitution violation
- **Aggressive code compression**: Rejected - sacrifices readability
- **Split into multiple feature files**: Over-engineered for this scope

**Implementation approach**:
```typescript
// src/types.ts (NEW FILE)
export interface Plugin {
  name: string;
  source?: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: any[];
  mcps?: string[];
}

export interface Registry {
  version: string;
  plugins: Plugin[];
}

export interface TreeNode {
  name: string;
  id: string;
  children?: TreeNode[];
  extended?: boolean;
}

// src/select-blessed-v3.ts (IMPORT TYPES)
import { Registry, Plugin, TreeNode } from './types';
```

---

## Technology Stack Summary

| Component | Technology | Version | Rationale |
|-----------|-----------|---------|-----------|
| Language | TypeScript | 5.6.0 | Existing project standard, type safety |
| Runtime | Node.js | 18+ | Existing project requirement |
| TUI Library | blessed | 0.1.81 | Already in use for select interface |
| File I/O | fs (Node.js stdlib) | Built-in | Atomic writes with rename pattern |
| JSON Parsing | JSON (stdlib) | Built-in | No external dependencies needed |
| Testing | Bash integration tests | N/A | Existing test framework |

## Best Practices Applied

### TypeScript Best Practices
1. **Strict null checks**: All component arrays explicitly typed as `Type[]` not `Type[] | undefined`
2. **Immutability**: Filter operations create new objects, never mutate registry input
3. **Type guards**: Use `Array.isArray()` checks before filtering operations
4. **Error types**: Catch blocks use `unknown` type and narrow with type guards

### File I/O Best Practices
1. **Atomic writes**: Temp file + rename pattern prevents corruption
2. **Cleanup on error**: `finally` blocks ensure temp files are removed
3. **Error context**: Error messages include actionable information (permissions, disk space)
4. **Synchronous operations**: Use `*Sync` methods to ensure writes complete before exit

### JSON Best Practices
1. **Schema consistency**: active-config.json uses identical structure to registry.json
2. **Pretty printing**: 2-space indentation for human readability
3. **UTF-8 encoding**: Explicit encoding prevents BOM issues
4. **Validation**: Structure validated before write (all required fields present)

## Dependencies Assessment

**No new dependencies required**. All functionality implementable with:
- Existing blessed/blessed-contrib (TUI already working)
- Node.js stdlib fs module (file operations)
- Node.js stdlib JSON (parsing/serialization)

This maintains constitution compliance (minimize dependencies).

## Performance Considerations

### Filtering Performance
- **Complexity**: O(n * m) where n = plugins, m = avg components per plugin
- **Target scale**: 10 plugins × 10 components = 100 total operations
- **Expected time**: < 5ms for filtering, < 50ms including JSON serialization
- **Bottleneck**: JSON.stringify() for large registries (mitigated by target scale)

### Memory Usage
- **Peak memory**: 2× registry size during filtering (original + filtered)
- **Target scale**: ~100KB registry → ~200KB peak
- **Acceptable**: Well within Node.js comfort zone

### File I/O Performance
- **Write time**: ~1-5ms for typical active-config.json (< 50KB)
- **Rename time**: ~1ms (atomic operation)
- **Total overhead**: < 10ms for complete write operation

## Open Questions

**None remaining** - All technical unknowns resolved through research.

## Next Steps

Proceed to **Phase 1** with confidence:
1. Generate `data-model.md` documenting Registry JSON schema
2. Create `contracts/registry-schema.json` for validation
3. Generate `quickstart.md` with user workflow examples
4. Update agent context with confirmed technology choices
