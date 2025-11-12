# Research: Python to TypeScript Migration Strategy

**Date**: 2025-11-12
**Status**: Phase 0 Complete
**Purpose**: Resolve migration unknowns for consolidating Python + Node.js → TypeScript

## Overview

This document provides concrete decisions for migrating curator.py (Python) functionality to TypeScript while preserving the existing blessed TUI. All "NEEDS CLARIFICATION" items from plan.md are resolved here.

---

## Decision 1: CLI Framework Selection

### Question
Which CLI framework: commander vs yargs vs clipanion?

### Research

**commander** (most popular):
- ✅ 33k+ GitHub stars, battle-tested
- ✅ Simplest API, minimal learning curve
- ✅ Excellent TypeScript support
- ✅ Built-in help generation
- ❌ Less flexible than yargs

**yargs** (most powerful):
- ✅ Very flexible, middleware support
- ✅ Advanced command composition
- ❌ More complex API
- ❌ Steeper learning curve

**clipanion** (TypeScript-first):
- ✅ Excellent TS integration
- ❌ Less mature ecosystem
- ❌ Smaller community

### Decision

**Use commander**

**Rationale**:
- Constitution: "Simplicity First" - commander's API is the simplest
- Our CLI is straightforward: `discover`, `add-plugin`, `select`, `apply`, `status`
- We don't need yargs' advanced features
- Wide adoption = better docs and community support

**Implementation**:
```typescript
import { Command } from 'commander';

const program = new Command();

program
  .name('curator')
  .description('Claude Code plugin manager')
  .version('2.0.0');

program
  .command('discover')
  .description('Discover plugins in current directory')
  .action(async () => {
    await discoverCommand();
  });

program.parse();
```

**Alternatives Rejected**:
- yargs: Over-complex for our simple command structure
- clipanion: Less mature, unnecessary TS-specific features

---

## Decision 2: Git Operations Library

### Question
simple-git vs nodegit vs dugite?

### Research

**simple-git**:
- ✅ Promise-based, async/await friendly
- ✅ 4k+ stars, very active
- ✅ Wraps git CLI (uses system git)
- ✅ Progress events for UX
- ❌ Requires git installed

**nodegit**:
- ✅ Native libgit2 bindings
- ✅ No system git required
- ❌ Complex API
- ❌ Platform-specific compilation
- ❌ Maintenance burden

**dugite**:
- ✅ Ships with bundled git
- ❌ GitHub-specific
- ❌ Less active development

### Decision

**Use simple-git**

**Rationale**:
- Git already required (tool's purpose is git-based plugins)
- Clean Promise-based API
- Built-in progress reporting for UX
- No native compilation issues
- Most actively maintained

**Implementation**:
```typescript
import simpleGit from 'simple-git';

export async function clonePlugin(url: string, dest: string): Promise<void> {
  const git = simpleGit();

  await git.clone(url, dest, {
    '--depth': 1,  // Shallow clone for speed
    '--progress': (data) => {
      console.log(`📥 ${data}`);
    }
  });
}
```

**Alternatives Rejected**:
- nodegit: Violates "Simplicity First" with complex API and compilation
- dugite: GitHub-centric, less general-purpose

---

## Decision 3: Filesystem Operations

### Question
fs-extra or native fs/promises?

### Research

**fs-extra**:
- ✅ Drop-in fs replacement with utilities
- ✅ copy(), move(), ensureDir(), emptyDir()
- ✅ Promise support
- ❌ Extra dependency (Constitution violation?)

**Native fs/promises**:
- ✅ No dependencies
- ✅ Modern Promise API
- ❌ Missing utilities
- ❌ Manual atomic write implementation

### Decision

**Use native fs/promises with custom atomicWrite utility**

**Rationale**:
- Constitution: "Dependencies MUST be minimized"
- We only need: read, write, mkdir, copy, exists
- Atomic write pattern is simple (20 lines)
- Smaller bundle size
- One less dependency to maintain

**Implementation**:
```typescript
// src/lib/filesystem.ts
import { promises as fs } from 'fs';
import { join } from 'path';

export async function atomicWrite(
  path: string,
  data: string
): Promise<void> {
  const tempPath = `${path}.tmp`;

  try {
    await fs.writeFile(tempPath, data, 'utf-8');
    await fs.rename(tempPath, path);
  } catch (error) {
    // Cleanup temp file on error
    try { await fs.unlink(tempPath); } catch {}
    throw error;
  }
}

export async function ensureDir(dir: string): Promise<void> {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (error: any) {
    if (error.code !== 'EEXIST') throw error;
  }
}
```

**Alternatives Rejected**:
- fs-extra: Unnecessary dependency for our limited needs

---

## Decision 4: Glob Pattern Implementation

### Question
How to port Python's `glob.glob("**/*.md", recursive=True)`?

### Research

**fast-glob**:
- ✅ Modern async API
- ✅ Gitignore support
- ✅ 3k+ stars, active
- ✅ TypeScript definitions
- ✅ Fast performance

**glob** (classic):
- ✅ 8k+ stars, mature
- ❌ Callback-based (older)
- ❌ Slower than fast-glob

**Native fs.readdir recursive**:
- ✅ No dependencies
- ❌ Manual implementation
- ❌ Slower for large trees

### Decision

**Use fast-glob**

**Rationale**:
- Modern async/await API
- Gitignore support useful for discovery
- Performance critical for < 1s/plugin goal
- Well-maintained with 3k+ stars
- Single focused dependency is acceptable

**Implementation**:
```typescript
import fg from 'fast-glob';

export async function findComponents(
  pluginDir: string,
  pattern: string
): Promise<string[]> {
  return fg(pattern, {
    cwd: pluginDir,
    onlyFiles: true,
    ignore: ['**/node_modules/**', '**/.git/**']
  });
}

// Usage:
const commands = await findComponents(dir, 'commands/**/*.md');
const agents = await findComponents(dir, 'agents/**/*.md');
```

**Alternatives Rejected**:
- glob: Outdated callback API
- Native: Performance insufficient for large plugin directories

---

## Decision 5: CLI Distribution Strategy

### Question
npm global vs npx vs standalone binary?

### Research

**npm global install**:
- ✅ Standard Node.js pattern
- ✅ Simple for users
- ✅ Easy updates
- ❌ Requires npm

**npx**:
- ✅ No installation
- ✅ Always latest version
- ❌ Slow (re-downloads)
- ❌ Offline issues

**Standalone binary** (pkg/nexe):
- ✅ No Node.js needed
- ✅ Single executable
- ❌ 30-50MB file size
- ❌ Build complexity
- ❌ Platform-specific binaries

### Decision

**Primary: npm global install + Secondary: npx support**

**Rationale**:
- Target audience (Claude Code devs) has npm
- Constitution: "Simplicity First"
- Users choose: `npm install -g curator` or `npx curator`
- Easy updates: `npm update -g curator`
- Can add binary later if demand exists

**package.json Configuration**:
```json
{
  "name": "@claude/curator",
  "version": "2.0.0",
  "bin": {
    "curator": "./dist/cli.js"
  },
  "files": [
    "dist",
    "README.md",
    "LICENSE"
  ],
  "engines": {
    "node": ">=18.0.0"
  }
}
```

**Alternatives Rejected**:
- npx-only: Offline usage important
- Standalone: Over-engineered for current scope

---

## Decision 6: Error Handling Pattern

### Question
Best practice for async TypeScript error handling?

### Research

**Custom Error Classes**:
```typescript
class RegistryError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'RegistryError';
  }
}
```

**Result Type Pattern**:
```typescript
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: Error };
```

**Try-Catch with instanceof**:
```typescript
try {
  await operation();
} catch (error) {
  if (error instanceof RegistryError) {
    // Handle specific error
  }
}
```

### Decision

**Custom Error Classes + Try-Catch**

**Rationale**:
- TypeScript's instanceof enables type narrowing
- Error codes useful for testing/debugging
- Simpler than Result pattern for CLI
- Aligns with Python try-except pattern

**Error Hierarchy**:
```typescript
// src/lib/errors.ts
export class CuratorError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'CuratorError';
  }
}

export class RegistryError extends CuratorError {}
export class GitError extends CuratorError {}
export class FilesystemError extends CuratorError {}
export class DiscoveryError extends CuratorError {}
```

**Usage**:
```typescript
try {
  const registry = await loadRegistry();
} catch (error) {
  if (error instanceof RegistryError) {
    console.error(`✖ Registry error: ${error.message}`);
    process.exit(1);
  }
  throw error;  // Re-throw unexpected errors
}
```

**Alternatives Rejected**:
- Result types: Over-engineering for CLI context
- Plain Error: Loses type information

---

## Decision 7: Python → TypeScript Port Strategy

### Question
Port Python code line-by-line or redesign from scratch?

### Research

**Line-by-line port**:
- ✅ Lower risk of missing logic
- ✅ Easier to verify correctness
- ❌ May carry over Python-isms
- ❌ Misses TypeScript idioms

**Redesign from scratch**:
- ✅ TypeScript-native patterns
- ✅ Better architecture
- ❌ Higher risk of bugs
- ❌ More time consuming

### Decision

**Hybrid: Port logic, refactor patterns**

**Strategy**:
1. Port core logic algorithmically equivalent
2. Replace Python patterns with TypeScript idioms:
   - Dict → Map or object
   - List comprehensions → array methods
   - `if __name__ == "__main__"` → CLI entry point
3. Add TypeScript-specific improvements:
   - Type annotations
   - Async/await where beneficial
   - Error handling with custom classes

**Example - Discovery Logic**:

Python (curator.py):
```python
def discover_plugins(directory: Path) -> List[Plugin]:
    plugins = []
    for subdir in directory.iterdir():
        if not subdir.is_dir():
            continue

        commands = list(subdir.glob("commands/**/*.md"))
        agents = list(subdir.glob("agents/**/*.md"))

        if commands or agents:
            plugins.append(Plugin(
                name=subdir.name,
                commands=[str(c.relative_to(subdir)) for c in commands],
                agents=[str(a.relative_to(subdir)) for a in agents]
            ))

    return plugins
```

TypeScript (src/commands/discover.ts):
```typescript
import fg from 'fast-glob';
import { readdir } from 'fs/promises';
import { join } from 'path';
import type { Plugin } from '../lib/types';

export async function discoverPlugins(directory: string): Promise<Plugin[]> {
  const plugins: Plugin[] = [];
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const pluginDir = join(directory, entry.name);

    const [commands, agents] = await Promise.all([
      fg('commands/**/*.md', { cwd: pluginDir }),
      fg('agents/**/*.md', { cwd: pluginDir })
    ]);

    if (commands.length > 0 || agents.length > 0) {
      plugins.push({
        name: entry.name,
        source: pluginDir,
        commands,
        agents,
        skills: [],
        hooks: [],
        mcps: []
      });
    }
  }

  return plugins;
}
```

**Key Changes**:
- Python `Path.glob()` → TypeScript `fast-glob`
- Python `list()` comprehensions → TypeScript `await Promise.all()`
- Python synchronous I/O → TypeScript async I/O
- Added type annotations for TypeScript safety

**Alternatives Rejected**:
- Exact line-by-line: Would miss TypeScript performance gains
- Complete redesign: Too risky, unnecessary

---

## Technology Stack Final

| Component | Choice | Version | Rationale |
|-----------|--------|---------|-----------|
| Runtime | Node.js | 18+ | Modern features, wide compatibility |
| Language | TypeScript | 5.0+ | Type safety, better DX |
| CLI Framework | commander | ^11.0.0 | Simplest API |
| Git Ops | simple-git | ^3.20.0 | Clean async API |
| File Glob | fast-glob | ^3.3.0 | Performance + gitignore |
| TUI | blessed | ^0.1.81 | Already in use, mature |
| Testing | jest + tsx | Latest | Standard Node.js testing |
| Colors | chalk | ^5.0.0 | Terminal formatting |

**Total New Dependencies**: 4 (commander, simple-git, fast-glob, chalk)
**Existing Dependencies**: 1 (blessed)
**Standard Library**: fs, path, etc. (no external deps)

---

## Migration Timeline

### Week 1: Foundation
- ✅ TypeScript project setup (tsconfig, jest)
- ✅ Error classes (src/lib/errors.ts)
- ✅ Filesystem utilities (src/lib/filesystem.ts)
- ✅ Types (enhance existing src/types.ts)

### Week 2: Core Library + Commands
- ✅ Registry operations (src/lib/registry.ts)
- ✅ Git operations (src/lib/git-ops.ts)
- ✅ Discover command (src/commands/discover.ts)
- ✅ Add-plugin command (src/commands/add-plugin.ts)
- ✅ CLI entry point (src/cli.ts)

### Week 3: Integration + Testing
- ✅ Integration tests (tests/integration/)
- ✅ Unit tests (tests/unit/)
- ✅ Documentation (README, quickstart.md)
- ✅ npm package config

### Week 4: New Features
- ✅ Apply command (src/commands/apply.ts)
- ✅ Status command (src/commands/status.ts)
- ✅ Polish and release v2.0.0

---

## Risks & Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Windows path issues | High | Use `path.join()` exclusively, test on Windows |
| Git auth edge cases | Medium | Document SSH setup, handle errors gracefully |
| Performance regression | High | Benchmark vs Python, optimize hot paths |
| Breaking user workflows | High | Maintain registry format, extensive testing |
| Blessed rendering bugs | Medium | Keep existing TUI code, test thoroughly |

---

## Backward Compatibility

### Registry Format
**Decision**: NO CHANGES to registry.json structure

**Rationale**:
- Existing registry.json files must work unchanged
- Users shouldn't re-discover plugins
- TypeScript interfaces map directly to Python dicts

**Verification**:
```typescript
// Test to ensure compatibility
it('loads Python-generated registry.json', async () => {
  const pythonRegistry = await loadRegistry('test/fixtures/python-registry.json');
  expect(pythonRegistry.version).toBe('1.0');
  expect(pythonRegistry.plugins).toBeInstanceOf(Array);
});
```

### Migration Path for Users

1. **Deprecation Notice** (v1.x Python):
   ```
   ⚠️  curator.py is deprecated.
   Please upgrade to curator v2.0 (TypeScript):
   npm install -g @claude/curator

   Your existing registry.json will work unchanged.
   ```

2. **Seamless Upgrade**:
   - User: `npm install -g @claude/curator`
   - Existing `registry.json` works immediately
   - No data migration needed
   - Same commands: `curator discover`, `curator add-plugin`, etc.

3. **No Compatibility Layer Needed**:
   - Clean break at v2.0.0
   - Users can pin to curator.py v1.x if needed
   - But recommended to upgrade (better UX, new features)

---

## Next Steps

All research complete. Ready for **Phase 1: Design Artifacts**.

Phase 1 deliverables:
1. ✅ data-model.md - TypeScript interfaces
2. ✅ contracts/ - API contracts
3. ✅ quickstart.md - Developer guide
4. ✅ Update agent context

---

## References

- [commander documentation](https://github.com/tj/commander.js)
- [simple-git documentation](https://github.com/steveukx/git-js)
- [fast-glob documentation](https://github.com/mrmlnc/fast-glob)
- [Node.js fs/promises](https://nodejs.org/api/fs.html#promises-api)
- [TypeScript best practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
