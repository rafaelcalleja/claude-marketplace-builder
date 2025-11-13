# Quick Start: Config Fragments Implementation

**Feature**: Config Fragments for Hooks and MCPs
**Branch**: `003-config-fragments`
**Estimated Time**: 2.5 hours

## Prerequisites

- Node.js 16+ and npm installed
- TypeScript 5.x
- Jest test framework
- Existing codebase cloned and built

## Implementation Workflow

### Phase 1: Type System Updates (15 min)

**File**: `src/lib/types.ts`

1. **Update Hook interface**:
```typescript
export interface Hook {
  id: string;              // ADD: Stable identifier
  event: string;           // KEEP: Event name
  config: {                // ADD: Config wrapper
    type: string;
    matcher?: string;
    command: string;
    timeout?: number;
    [key: string]: any;    // Forward compatibility
  };
}
```

2. **Create Mcp interface**:
```typescript
export interface Mcp {
  id: string;
  name: string;
  config: {
    command: string;
    args?: string[];
    env?: Record<string, string>;
    [key: string]: any;
  };
}
```

3. **Update Plugin interface**:
```typescript
export interface Plugin {
  // ... existing fields ...
  hooks?: Hook[];          // CHANGE: now uses new Hook
  mcps?: Mcp[];            // CHANGE: was string[], now Mcp[]
}
```

4. **Verify**: `npm run build` - should compile without errors

---

### Phase 2: Discovery Refactor (20 min)

**File**: `src/commands/discover.ts`

1. **Locate `discoverHooks` function** (around line 360-450)

2. **Replace flattening logic with wrapping**:

```typescript
async function discoverHooks(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Hook[]> {
  // ... existing file finding logic ...

  const result: Hook[] = [];
  let index = 0;

  // Iterate nested structure
  for (const [event, matchers] of Object.entries(hooksObj)) {
    if (!Array.isArray(matchers)) continue;

    for (const matcherObj of matchers) {
      if (!matcherObj || typeof matcherObj !== 'object') continue;

      for (const hookObj of matcherObj.hooks) {
        if (hookObj.type === 'command') {
          // NEW: Wrap instead of flatten
          result.push({
            id: `${pluginName}:${event}:${index}`,
            event: event,
            config: {
              type: hookObj.type,
              matcher: matcherObj.matcher,  // PRESERVE
              command: hookObj.command,
              ...hookObj  // Forward compatibility
            }
          });
          index++;
        }
      }
    }
  }

  return result;
}
```

3. **Locate `discoverMcps` function** (around line 463-505)

4. **Replace name extraction with wrapping**:

```typescript
async function discoverMcps(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Mcp[]> {
  // ... existing file finding logic ...

  const result: Mcp[] = [];

  for (const [name, config] of Object.entries(data.mcpServers)) {
    // NEW: Wrap complete config
    result.push({
      id: `${pluginName}:${name}`,
      name: name,
      config: config as any
    });
  }

  return result;
}
```

5. **Add pluginName parameter** to both functions (extract from pluginPath)

6. **Verify**: `npm run build` - should compile

7. **Test**: `npm run test:unit -- discover.test.ts` - **EXPECT FAILURES** (fix in Phase 5)

---

### Phase 3: Apply Command (30 min) ✨ NEW FILE

**File**: `src/commands/apply.ts` (create new)

```typescript
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { existsSync } from 'fs';
import type { Registry, Plugin } from '../lib/types';

export interface ApplyOptions {
  configPath?: string;    // Path to active-config.json
  outputDir?: string;     // Output directory (default: ~/.claude/plugins/marketplaces/curated)
  dryRun?: boolean;       // Show actions without executing
  verbose?: boolean;      // Show detailed output
}

export async function applyConfig(options: ApplyOptions = {}): Promise<void> {
  const configPath = options.configPath || join(process.cwd(), 'active-config.json');
  const outputDir = options.outputDir || join(process.env.HOME!, '.claude/plugins/marketplaces/curated');

  // Load active config
  if (!existsSync(configPath)) {
    throw new Error(`Active config not found: ${configPath}`);
  }

  const content = await readFile(configPath, 'utf-8');
  const config: Registry = JSON.parse(content);

  if (options.verbose) {
    console.log(`📥 Loading ${config.plugins.length} plugins from ${configPath}`);
  }

  // Merge hooks
  const mergedHooks = mergeHooks(config.plugins, options.verbose);

  // Merge MCPs
  const mergedMcps = mergeMcps(config.plugins, options.verbose);

  // Write outputs
  if (!options.dryRun) {
    await mkdir(join(outputDir, 'hooks'), { recursive: true });
    await writeFile(
      join(outputDir, 'hooks/hooks.json'),
      JSON.stringify(mergedHooks, null, 2)
    );

    await writeFile(
      join(outputDir, '.mcp.json'),
      JSON.stringify(mergedMcps, null, 2)
    );

    console.log(`✓ Applied configuration to ${outputDir}`);
  } else {
    console.log('DRY RUN - No files written');
    console.log('Hooks:', JSON.stringify(mergedHooks, null, 2));
    console.log('MCPs:', JSON.stringify(mergedMcps, null, 2));
  }
}

function mergeHooks(plugins: Plugin[], verbose?: boolean): any {
  // Step 1: Group by (event, matcher)
  const grouped: Record<string, Record<string, any[]>> = {};

  for (const plugin of plugins) {
    for (const hook of plugin.hooks || []) {
      const event = hook.event;
      const matcher = hook.config.matcher || '';  // Normalize

      if (!grouped[event]) grouped[event] = {};
      if (!grouped[event][matcher]) grouped[event][matcher] = [];

      grouped[event][matcher].push({
        type: hook.config.type,
        command: hook.config.command,
        ...hook.config  // Preserve extra fields
      });
    }
  }

  // Step 2: Convert to hooks.json format
  const output: any = { hooks: {} };

  for (const [event, matchers] of Object.entries(grouped)) {
    output.hooks[event] = [];

    for (const [matcher, hooks] of Object.entries(matchers)) {
      const entry: any = { hooks };
      if (matcher) entry.matcher = matcher;
      output.hooks[event].push(entry);
    }
  }

  if (verbose) {
    const hookCount = Object.values(grouped).reduce(
      (sum, matchers) => sum + Object.values(matchers).reduce(
        (s, hooks) => s + hooks.length, 0
      ), 0
    );
    console.log(`✓ Merged ${hookCount} hooks`);
  }

  return output;
}

function mergeMcps(plugins: Plugin[], verbose?: boolean): any {
  const output: any = { mcpServers: {} };

  for (const plugin of plugins) {
    for (const mcp of plugin.mcps || []) {
      output.mcpServers[mcp.name] = mcp.config;
    }
  }

  if (verbose) {
    const mcpCount = Object.keys(output.mcpServers).length;
    console.log(`✓ Merged ${mcpCount} MCP servers`);
  }

  return output;
}
```

**Register in CLI**: `src/cli.ts`

```typescript
// Add import
import { applyConfig, ApplyOptions } from './commands/apply';

// Add command
program
  .command('apply')
  .description('Apply selected configuration to Claude Code')
  .option('--config <path>', 'Path to active-config.json')
  .option('--output <dir>', 'Output directory')
  .option('--dry-run', 'Show actions without executing')
  .option('--verbose', 'Show detailed output')
  .action(async (options: ApplyOptions) => {
    try {
      await applyConfig(options);
    } catch (error: any) {
      console.error(`✖ Apply failed: ${error.message}`);
      process.exit(1);
    }
  });
```

**Verify**: `npm run build && npm test` - apply command now available

---

### Phase 4: TUI Updates (20 min)

**File**: `src/select-blessed-v3.ts`

1. **Locate hook tree node generation** (around line 292-307)

2. **Replace index-based IDs with hook.id**:

```typescript
// BEFORE
const hookChildren: TreeNode[] = plugin.hooks.map((hook, idx) => {
  return {
    name: label,
    id: `${plugin.name}:hook:${hook.event}:${idx}`,  // OLD: index-based
  };
});

// AFTER
const hookChildren: TreeNode[] = plugin.hooks.map((hook) => {
  const label = `${hook.event}: ${hook.config.matcher || 'always'} (${hook.config.command.substring(0, 40)}...)`;
  return {
    name: label,
    id: hook.id,  // NEW: use stable ID
  };
});
```

3. **Locate MCP tree node generation** (around line 310-324)

4. **Replace name-based IDs with mcp.id**:

```typescript
// BEFORE
const mcpChildren: TreeNode[] = plugin.mcps.map(mcp => {
  return {
    name: mcp,  // OLD: just name string
    id: `${plugin.name}:mcp:${mcp}`,
  };
});

// AFTER
const mcpChildren: TreeNode[] = plugin.mcps.map((mcp) => {
  const label = `${mcp.name}: ${mcp.config.command}`;
  return {
    name: label,
    id: mcp.id,  // NEW: use stable ID
  };
});
```

5. **Update selection filtering logic** to use new IDs (if needed)

6. **Verify**: `npm run build` - should compile

---

### Phase 5: Testing (45 min)

#### Create New Tests

**File**: `tests/unit/config-fragments.test.ts` (new)

```typescript
import { discoverHooks, discoverMcps } from '../../src/commands/discover';

describe('Config Fragments', () => {
  describe('Hook Wrapping', () => {
    it('should wrap hook config with ID', async () => {
      const hooks = await discoverHooks(testPluginPath, 'test-plugin', false);

      expect(hooks[0]).toMatchObject({
        id: expect.stringMatching(/^test-plugin:.+:\d+$/),
        event: expect.any(String),
        config: {
          type: 'command',
          command: expect.any(String)
        }
      });
    });

    it('should preserve matcher field', async () => {
      const hooks = await discoverHooks(testPluginPath, 'test-plugin', false);
      const hookWithMatcher = hooks.find(h => h.config.matcher);

      expect(hookWithMatcher?.config.matcher).toBeDefined();
    });
  });

  describe('MCP Wrapping', () => {
    it('should wrap MCP config with ID and name', async () => {
      const mcps = await discoverMcps(testPluginPath, 'test-plugin', false);

      expect(mcps[0]).toMatchObject({
        id: expect.stringMatching(/^test-plugin:.+$/),
        name: expect.any(String),
        config: {
          command: expect.any(String)
        }
      });
    });
  });
});
```

**File**: `tests/unit/matcher-grouping.test.ts` (new) ⚠️ CRITICAL

```typescript
import { mergeHooks } from '../../src/commands/apply';
import type { Plugin } from '../../src/lib/types';

describe('Matcher Grouping Algorithm', () => {
  it('should group hooks with same (event, matcher)', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        { id: 'test:SessionStart:0', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd1' }},
        { id: 'test:SessionStart:1', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd2' }}
      ]
    }];

    const result = mergeHooks(plugins);

    expect(result.hooks.SessionStart).toHaveLength(1);
    expect(result.hooks.SessionStart[0].hooks).toHaveLength(2);
    expect(result.hooks.SessionStart[0].matcher).toBe('Edit');
  });

  it('should separate hooks with different matchers', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        { id: 'test:SessionStart:0', event: 'SessionStart', config: { type: 'command', matcher: 'Edit', command: 'cmd1' }},
        { id: 'test:SessionStart:1', event: 'SessionStart', config: { type: 'command', matcher: 'Write', command: 'cmd2' }}
      ]
    }];

    const result = mergeHooks(plugins);

    expect(result.hooks.SessionStart).toHaveLength(2);
  });

  it('should normalize undefined matcher to empty string', () => {
    const plugins: Plugin[] = [{
      name: 'test',
      source: '/test',
      hooks: [
        { id: 'test:SessionStart:0', event: 'SessionStart', config: { type: 'command', command: 'cmd1' }},
        { id: 'test:SessionStart:1', event: 'SessionStart', config: { type: 'command', matcher: '', command: 'cmd2' }}
      ]
    }];

    const result = mergeHooks(plugins);

    expect(result.hooks.SessionStart).toHaveLength(1);  // Grouped together
  });
});
```

**File**: `tests/integration/apply.test.ts` (new)

```typescript
describe('Apply Command Integration', () => {
  it('should complete end-to-end workflow', async () => {
    // 1. Discover
    await discoverPlugins();

    // 2. Create active-config (simulate TUI selection)
    const activeConfig = {
      version: '1.0',
      plugins: [/* selected plugins */]
    };
    await writeFile('active-config.json', JSON.stringify(activeConfig));

    // 3. Apply
    await applyConfig({ configPath: 'active-config.json', dryRun: false });

    // 4. Verify outputs
    const hooks = JSON.parse(await readFile('~/.claude/plugins/marketplaces/curated/hooks/hooks.json', 'utf-8'));
    expect(hooks.hooks).toBeDefined();
  });
});
```

#### Fix Broken Tests

1. **Run tests**: `npm test`

2. **Identify failures** (expected: 2-5 tests related to Hook/Mcp format)

3. **For each failure**:
   - Update assertion to match new format
   - Example: `expect(hook.command)` → `expect(hook.config.command)`

4. **Verify**: `npm test` - all tests should pass

---

### Phase 6: Documentation (15 min)

**File**: `README.md`

Add apply command section:

```markdown
## Commands

### curator apply

Apply selected configuration to Claude Code.

bash
curator apply [options]


**Options**:
- `--config <path>` - Path to active-config.json (default: ./active-config.json)
- `--output <dir>` - Output directory (default: ~/.claude/plugins/marketplaces/curated)
- `--dry-run` - Show actions without executing
- `--verbose` - Show detailed output

**Example**:
bash
curator discover
curator select
curator apply --verbose

```

Add migration section:

```markdown
## Migration Guide

### Upgrading to Config Fragments

If you have an existing registry.json:

1. Re-run discovery to regenerate with config fragments:
   bash
   curator discover


2. Re-select components in TUI:
   bash
   curator select


3. Apply configuration:
   bash
   curator apply


**Note**: Old registry.json format is no longer compatible. Discovery is idempotent and safe to re-run.
```

---

## Testing Strategy

### Unit Tests (New)
- ✅ Hook config wrapping
- ✅ MCP config wrapping
- ✅ Matcher grouping algorithm (CRITICAL)

### Integration Tests (New)
- ✅ End-to-end discover → select → apply workflow

### Broken Tests (Fix Reactively)
- 🔧 `tests/unit/discover.test.ts` - Update Hook/Mcp assertions
- 🔧 `tests/integration/discovery.test.ts` - Update registry format checks

### Manual Testing

1. **Real Plugin Test**:
```bash
cd marketplaces/anthropics/claude-code
curator discover
curator select  # Select security-guidance hooks
curator apply --verbose
cat ~/.claude/plugins/marketplaces/curated/hooks/hooks.json
```

2. **Performance Test**:
```bash
time curator apply --config active-config.json
# Should complete in <10ms
```

3. **Matcher Grouping Verification**:
- Select 2+ hooks with same event + matcher
- Verify merged hooks.json groups them correctly
- Check output format matches spec

---

## Performance Verification

### Measure Apply Time

```bash
time curator apply
```

**Target**: <10ms for 5 plugins

### Verify Zero File I/O

```bash
strace -e openat curator apply 2>&1 | grep -v ".so" | grep "hooks\|mcp"
```

**Expected**: Zero reads of plugin source files

---

## Troubleshooting

### Test Failures

**Issue**: `discover.test.ts` fails with "config is not defined"

**Fix**: Update assertions from `hook.command` to `hook.config.command`

### Type Errors

**Issue**: "Property 'config' does not exist on type 'Hook'"

**Fix**: Run `npm run build` to recompile types

### Apply Command Not Found

**Issue**: `curator apply` command not recognized

**Fix**: Verify CLI registration in `src/cli.ts` and rebuild

### Matcher Grouping Bug

**Issue**: Duplicate matcher entries in hooks.json

**Fix**: Review `mergeHooks` algorithm - ensure two-level grouping by (event, matcher)

---

## Success Checklist

- [ ] Types updated (Hook, Mcp interfaces)
- [ ] Discovery wraps config (not flattens)
- [ ] Apply command implemented
- [ ] TUI uses stable IDs
- [ ] Matcher grouping algorithm correct
- [ ] 3 new tests added
- [ ] Broken tests fixed
- [ ] All tests passing
- [ ] Documentation updated
- [ ] Performance verified (<10ms apply)
- [ ] Manual testing complete

---

## Next Steps

After implementation complete:

1. Create PR from `003-config-fragments` branch
2. Include performance benchmarks in PR description
3. Provide migration instructions for users
4. Tag release with version bump (MINOR: new feature)

---

## References

- Feature Spec: [spec.md](./spec.md)
- Implementation Plan: [plan.md](./plan.md)
- Data Model: [data-model.md](./data-model.md)
- Research: `/docs/recommendation-summary.md`
