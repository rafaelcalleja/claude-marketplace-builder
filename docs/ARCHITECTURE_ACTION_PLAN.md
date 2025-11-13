# Architecture Action Plan

**Based on**: ARCHITECTURE_ANALYSIS.md
**Created**: 2025-11-13
**Target Completion**: 3 sprints (3 weeks)

---

## Quick Reference: Priority Matrix

| Priority | Task | Effort | Impact | Risk | Sprint |
|----------|------|--------|--------|------|--------|
| **P0** | T1: TUI Integration | 8h | HIGH | Low | Sprint 1 |
| **P1** | T2: Git URL Extraction | 1h | MEDIUM | Very Low | Sprint 2 |
| **P1** | T3: Refactor addMarketplace | 2h | MEDIUM | Low | Sprint 2 |
| **P1** | T4: Path Resolution Helper | 0.5h | LOW | Very Low | Sprint 2 |
| **P2** | T5: Remove Plugin Command | 3h | MEDIUM | Low | Sprint 3 |
| **P2** | T6: Status Command | 2h | MEDIUM | Low | Sprint 3 |
| **P2** | T7: Update Detection | 4h | MEDIUM | Medium | Backlog |
| **P3** | T8: Service Interfaces (DIP) | 4h | LOW | Low | Backlog |
| **P3** | T9: Discovery Strategy Pattern | 6h | LOW | Medium | Backlog |
| **P3** | T10: Caching Layer | 3h | LOW | Low | Backlog |

---

## Sprint Breakdown

### Sprint 1: Beta Readiness (Week 1)
**Goal**: Make system production-ready for beta release

#### T1: Complete TUI Integration ⚠️ BLOCKING
**Effort**: 8 hours
**Files**: `src/commands/select.ts`
**Priority**: P0 (CRITICAL)

**Current State**:
```typescript
// Placeholder implementation
export async function selectComponents(options: SelectOptions): Promise<void> {
  console.log('TUI not yet integrated...');
}
```

**Target State**:
```typescript
// Port from select-blessed-v3.ts
import blessed from 'blessed';
import { loadRegistry, filterRegistry, saveRegistry } from '../lib/registry';

export async function selectComponents(options: SelectOptions): Promise<void> {
  // 1. Load registry
  const registry = await loadRegistry(options.registryPath);

  // 2. Build tree from registry
  const tree = buildTreeFromRegistry(registry);

  // 3. Launch blessed TUI
  const screen = blessed.screen({ /* ... */ });
  const treeWidget = blessed.tree({ /* ... */ });

  // 4. Handle selection
  screen.key(['enter'], () => {
    const selectedIds = getSelectedIds(treeWidget);
    const filtered = filterRegistry(registry, selectedIds);
    await saveRegistry(filtered, options.outputPath);
    screen.destroy();
  });

  screen.render();
}
```

**Implementation Steps**:
1. Copy blessed tree setup from `select-blessed-v3.ts`
2. Replace hardcoded paths with options parameters
3. Integrate `filterRegistry()` from `registry.ts`
4. Add error handling and validation
5. Write integration test:
   ```typescript
   it('should filter registry based on selection', async () => {
     // Create test registry with 3 plugins
     // Simulate selection of 2 components
     // Verify active-config.json contains only selected items
   });
   ```

**Acceptance Criteria**:
- [ ] TUI launches with arrow key navigation
- [ ] Space key toggles checkboxes
- [ ] Enter key saves filtered registry
- [ ] q/Esc exits without saving
- [ ] Integration test passes
- [ ] Manual test with real registry succeeds

**Risk Mitigation**:
- Reference implementation exists (select-blessed-v3.ts)
- Blessed library stable (used in many projects)
- If blocked: Ship v2.0 with CLI-only selection, defer TUI to v2.1

---

### Sprint 2: Code Quality (Week 2)
**Goal**: Eliminate technical debt, improve maintainability

#### T2: Extract Git URL Validation
**Effort**: 1 hour
**Files**: `src/lib/git-ops.ts`, `src/commands/add-plugin.ts`, `src/commands/add-marketplace.ts`
**Priority**: P1

**Changes**:
```typescript
// git-ops.ts
export function isValidGitUrl(url: string): boolean {
  if (url.startsWith('https://') || url.startsWith('http://')) return true;
  if (url.startsWith('git://')) return true;
  if (url.match(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+:[a-zA-Z0-9._/-]+$/)) return true;
  return false;
}

// add-plugin.ts (DELETE lines 218-235)
import { isValidGitUrl } from '../lib/git-ops';

// add-marketplace.ts (DELETE lines 293-310)
import { isValidGitUrl } from '../lib/git-ops';
```

**Test**:
```typescript
// tests/unit/git-ops.test.ts
describe('isValidGitUrl', () => {
  it('should accept https URLs', () => {
    expect(isValidGitUrl('https://github.com/user/repo.git')).toBe(true);
  });

  it('should accept ssh URLs', () => {
    expect(isValidGitUrl('git@github.com:user/repo.git')).toBe(true);
  });

  it('should reject invalid URLs', () => {
    expect(isValidGitUrl('/local/path')).toBe(false);
  });
});
```

**Acceptance Criteria**:
- [ ] Function exported from git-ops.ts
- [ ] Duplicates removed from add-plugin.ts and add-marketplace.ts
- [ ] All existing tests still pass
- [ ] New unit test added and passing

---

#### T3: Refactor addMarketplace()
**Effort**: 2 hours
**File**: `src/commands/add-marketplace.ts`
**Priority**: P1

**Current Structure** (146 lines, 4 concerns):
```typescript
export async function addMarketplace(options) {
  // 1. Resolve source (git clone or local path) - 30 lines
  // 2. Load marketplace.json - 40 lines
  // 3. Iterate plugins and add each - 50 lines
  // 4. Print summary - 20 lines
}
```

**Target Structure** (4 focused functions):
```typescript
async function resolveMarketplaceSource(
  source: string,
  marketplaceDir: string
): Promise<string> {
  // Returns absolute path to marketplace
  // Handles git clone or local path validation
}

async function loadMarketplaceMetadata(
  marketplacePath: string
): Promise<MarketplaceMetadata> {
  // Tries 3 locations: .claude-plugin/marketplace.json, plugin.json, root
  // Parses and validates metadata
}

async function resolvePluginSources(
  metadata: MarketplaceMetadata,
  marketplacePath: string
): Promise<string[]> {
  // Returns list of plugin paths (absolute)
  // Auto-discovers plugins/ if not explicit
}

export async function addMarketplace(
  options: AddMarketplaceOptions
): Promise<Registry> {
  const path = await resolveMarketplaceSource(options.source, options.marketplaceDir);
  const metadata = await loadMarketplaceMetadata(path);
  const sources = await resolvePluginSources(metadata, path);

  // Add each plugin (existing logic)
  for (const source of sources) { /* ... */ }

  return loadRegistry(options.registryPath);
}
```

**Acceptance Criteria**:
- [ ] Each function < 40 lines
- [ ] Each function has single responsibility
- [ ] All existing integration tests pass
- [ ] Code coverage maintained at 80%+

---

#### T4: Extract Path Resolution Helper
**Effort**: 30 minutes
**Files**: `src/lib/filesystem.ts`, `src/commands/add-plugin.ts`, `src/commands/add-marketplace.ts`
**Priority**: P1

**Changes**:
```typescript
// filesystem.ts
export function resolveAndValidatePath(localPath: string): string {
  const resolved = isAbsolute(localPath) ? localPath : resolve(process.cwd(), localPath);

  if (!existsSync(resolved)) {
    throw new FilesystemError(`Path does not exist: ${resolved}`);
  }

  return resolved;
}

// add-plugin.ts (replace lines 194-208)
import { resolveAndValidatePath } from '../lib/filesystem';
const resolved = resolveAndValidatePath(source);

// add-marketplace.ts (replace lines 280-288)
import { resolveAndValidatePath } from '../lib/filesystem';
const resolved = resolveAndValidatePath(localPath);
```

**Acceptance Criteria**:
- [ ] Function added to filesystem.ts
- [ ] Duplicates removed from commands
- [ ] All tests pass

---

### Sprint 3: Feature Completeness (Week 3)
**Goal**: Complete CRUD operations, improve UX

#### T5: Add Plugin Removal Command
**Effort**: 3 hours
**File**: `src/commands/remove-plugin.ts` (NEW)
**Priority**: P2

**Design**:
```typescript
export interface RemovePluginOptions {
  pluginName: string;
  registryPath?: string;
  skipConfirmation?: boolean;
}

export async function removePlugin(
  options: RemovePluginOptions
): Promise<Registry> {
  // 1. Load registry
  const registry = await loadRegistry(options.registryPath);

  // 2. Find plugin by name
  const index = registry.plugins.findIndex(p => p.name === options.pluginName);
  if (index === -1) {
    throw new RegistryError(`Plugin not found: ${options.pluginName}`);
  }

  // 3. Confirm removal (unless skipped)
  if (!options.skipConfirmation) {
    // Prompt user (use readline or prompts library)
  }

  // 4. Remove from registry
  registry.plugins.splice(index, 1);

  // 5. Save updated registry
  await saveRegistry(registry, options.registryPath);

  return registry;
}
```

**CLI Integration**:
```typescript
// cli.ts
program
  .command('remove-plugin')
  .description('Remove a plugin from the registry')
  .argument('<plugin-name>', 'Name of plugin to remove')
  .option('-r, --registry <path>', 'Registry file path', './registry.json')
  .option('--yes', 'Skip confirmation prompt')
  .action(async (pluginName, options) => {
    await removePlugin({
      pluginName,
      registryPath: options.registry,
      skipConfirmation: options.yes
    });
  });
```

**Tests**:
```typescript
describe('removePlugin', () => {
  it('should remove plugin from registry', async () => {
    // Setup registry with 3 plugins
    // Remove middle plugin
    // Verify only 2 remain
  });

  it('should throw error if plugin not found', async () => {
    // Expect RegistryError
  });
});
```

**Acceptance Criteria**:
- [ ] Command removes plugin by name
- [ ] Confirmation prompt works (can be skipped with --yes)
- [ ] Error handling for missing plugin
- [ ] Unit + integration tests pass
- [ ] CLI help text updated

---

#### T6: Add Registry Status Command
**Effort**: 2 hours
**File**: `src/commands/status.ts` (NEW)
**Priority**: P2

**Design**:
```typescript
export interface StatusOptions {
  registryPath?: string;
  verbose?: boolean;
}

export async function showStatus(options: StatusOptions): Promise<void> {
  const registry = await loadRegistry(options.registryPath);

  console.log(chalk.blue(`\nRegistry: ${options.registryPath || './registry.json'}`));
  console.log(chalk.blue(`Version: ${registry.version}`));
  console.log(chalk.blue(`Plugins: ${registry.plugins.length}\n`));

  for (const plugin of registry.plugins) {
    console.log(chalk.cyan(`${plugin.name}`));

    if (options.verbose) {
      console.log(chalk.gray(`  Source: ${plugin.source}`));
    }

    console.log(chalk.white(`  Commands: ${plugin.commands?.length || 0}`));
    console.log(chalk.white(`  Agents:   ${plugin.agents?.length || 0}`));
    console.log(chalk.white(`  Skills:   ${plugin.skills?.length || 0}`));
    console.log(chalk.white(`  Hooks:    ${plugin.hooks?.length || 0}`));
    console.log(chalk.white(`  MCPs:     ${plugin.mcps?.length || 0}\n`));
  }
}
```

**CLI Integration**:
```typescript
// cli.ts
program
  .command('status')
  .description('Show registry status and plugin summary')
  .option('-r, --registry <path>', 'Registry file path', './registry.json')
  .option('--verbose', 'Show detailed information')
  .action(async (options) => {
    await showStatus({
      registryPath: options.registry,
      verbose: options.verbose
    });
  });
```

**Example Output**:
```
Registry: ./registry.json
Version: 1.0
Plugins: 3

superclaude-framework
  Commands: 12
  Agents:   5
  Skills:   3
  Hooks:    8
  MCPs:     2

claudekit-skills
  Commands: 15
  Agents:   2
  Skills:   0
  Hooks:    0
  MCPs:     1

fabric-patterns
  Commands: 20
  Agents:   0
  Skills:   0
  Hooks:    0
  MCPs:     0
```

**Acceptance Criteria**:
- [ ] Command displays registry summary
- [ ] Verbose mode shows source paths
- [ ] Error handling for missing registry
- [ ] Integration test validates output format

---

## Backlog (Post-Sprint 3)

### T7: Plugin Update Detection
**Effort**: 4 hours | **Priority**: P2 | **Risk**: Medium

**Concept**:
```bash
curator check-updates
# Output:
# Checking for updates...
#
# superclaude-framework (git)
#   Current:  abc1234 (2025-01-10)
#   Latest:   def5678 (2025-01-12)
#   Status:   UPDATE AVAILABLE
#
# claudekit-skills (git)
#   Current:  xyz9876 (2025-01-11)
#   Latest:   xyz9876 (2025-01-11)
#   Status:   UP TO DATE
```

**Defer Reason**: Requires git fetch, version comparison logic, more complex than MVP needs

---

### T8: Service Interfaces (DIP)
**Effort**: 4 hours | **Priority**: P3 | **Risk**: Low

**Concept**:
```typescript
// Interfaces for dependency injection
export interface IRegistryService {
  load(path?: string): Promise<Registry>;
  save(registry: Registry, path?: string): Promise<void>;
}

// Enables mocking in tests
const mockRegistry: IRegistryService = {
  load: jest.fn().mockResolvedValue({ version: '1.0', plugins: [] }),
  save: jest.fn()
};
```

**Defer Reason**: Current testing approach works well, premature abstraction

---

### T9: Discovery Strategy Pattern
**Effort**: 6 hours | **Priority**: P3 | **Risk**: Medium

**Defer Reason**: Over-engineering for current component types (5 types, unlikely to grow rapidly)

---

### T10: Caching Layer
**Effort**: 3 hours | **Priority**: P3 | **Risk**: Low

**Defer Reason**: Current performance acceptable (480ms for 100 plugins), no user complaints

---

## Success Metrics

### Sprint 1 Success Criteria
- [ ] TUI launches and functions correctly
- [ ] User can select components interactively
- [ ] active-config.json generated successfully
- [ ] All 159+ tests passing
- [ ] Manual testing on 3 real plugins successful

### Sprint 2 Success Criteria
- [ ] No duplicate code (Git URL, path resolution)
- [ ] addMarketplace() function < 80 lines
- [ ] Code coverage maintained at 80%+
- [ ] All tests passing

### Sprint 3 Success Criteria
- [ ] User can remove plugins from registry
- [ ] User can view registry status without TUI
- [ ] CRUD operations complete (Create, Read, Update, Delete)
- [ ] All tests passing

---

## Risk Mitigation

### TUI Integration Blocked?
**Fallback**: Ship v2.0 with CLI-only selection
```bash
# Alternative: Manual selection via CLI
curator select --plugin superclaude --components "commands/analyze.md,agents/expert.md"
```

### Performance Issues at Scale?
**Mitigation**: Parallelize discovery (already identified, 30-40% improvement)

### Breaking Changes to plugin.json?
**Mitigation**: Add schema version check, migration guide

---

## Communication Plan

### Weekly Updates
- Sprint start: Review tasks, assign ownership
- Mid-sprint: Progress check, unblock issues
- Sprint end: Demo completed features, retrospective

### Documentation Updates
- Update README.md with new commands (T5, T6)
- Document plugin.json schema changes
- Add troubleshooting section for common issues

---

## Definition of Done

### For Each Task
- [ ] Implementation complete and code reviewed
- [ ] Unit tests written and passing
- [ ] Integration tests written and passing (if applicable)
- [ ] Documentation updated (README, inline comments)
- [ ] No regressions (all existing tests pass)
- [ ] Manual testing performed

### For Each Sprint
- [ ] All P0/P1 tasks complete
- [ ] Test coverage ≥ 80%
- [ ] No critical bugs
- [ ] Documentation up to date
- [ ] Demo to stakeholders completed

---

## Next Steps

1. **Review this plan** with team
2. **Assign T1** (TUI integration) to developer
3. **Schedule Sprint 1** kickoff meeting
4. **Set up tracking** (GitHub project board or Jira)
5. **Begin implementation** following TDD approach

---

**Document Owner**: System Architect
**Last Updated**: 2025-11-13
**Next Review**: End of Sprint 1
