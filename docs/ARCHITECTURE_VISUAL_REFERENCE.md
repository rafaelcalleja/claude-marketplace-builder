# Architecture Visual Reference

Quick reference diagrams for understanding the system architecture.

---

## 1. Module Dependency Tree

```
types.ts (0 deps) ────────────────────────┐
                                          ↓
errors.ts (0 deps) ───────────────────────┤
                                          ↓
filesystem.ts (deps: errors) ─────────────┤
                ↓                         ↓
           ┌────┴────┐              registry.ts
           ↓         ↓              (deps: types, errors, filesystem)
     git-ops.ts   discover.ts                  ↓
     (deps:       (deps: errors,               ↓
      errors)      types)         ┌────────────┴────────────┐
           ↓         ↓            ↓                         ↓
           └────┬────┴────┐   add-plugin.ts         add-marketplace.ts
                ↓         ↓   (deps: git-ops,       (deps: git-ops,
          select.ts   add-plugin.ts  discover,       add-plugin,
          (stub)          registry,       registry,
                          filesystem)     filesystem)
                     ↓                         ↓
                     └────────┬────────────────┘
                              ↓
                          cli.ts
                     (deps: all commands,
                      all errors)
```

**Legend**:
- Arrows point from dependent → dependency
- Indentation shows layer depth
- (deps: ...) lists immediate dependencies

---

## 2. Layered Architecture (Vertical Slice)

```
┌─────────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                          │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  cli.ts (270 lines)                                      │  │
│  │  • Argument parsing (commander)                          │  │
│  │  • Error presentation (chalk colors)                     │  │
│  │  • Help text generation                                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      BUSINESS LOGIC LAYER                       │
│                                                                 │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐   │
│  │ discover.ts │  │add-plugin.ts │  │add-marketplace.ts   │   │
│  │ (562 lines) │  │ (236 lines)  │  │ (310 lines)         │   │
│  │             │  │              │  │                     │   │
│  │ • Plugin    │  │ • Conflict   │  │ • Batch add         │   │
│  │   scanning  │  │   resolution │  │ • Marketplace       │   │
│  │ • Component │  │ • Git/local  │  │   metadata          │   │
│  │   discovery │  │   source     │  │ • Plugin iteration  │   │
│  └─────────────┘  └──────────────┘  └─────────────────────┘   │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  select.ts (49 lines) - TUI STUB                         │  │
│  │  Status: Pending integration (Phase 8)                   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                        SERVICE LAYER                            │
│                                                                 │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────────┐    │
│  │ registry.ts  │  │  git-ops.ts   │  │ filesystem.ts    │    │
│  │ (196 lines)  │  │  (187 lines)  │  │ (145 lines)      │    │
│  │              │  │               │  │                  │    │
│  │ • CRUD ops   │  │ • Git clone   │  │ • Atomic write   │    │
│  │ • Validation │  │ • Repo info   │  │ • JSON I/O       │    │
│  │ • Filtering  │  │ • URL check   │  │ • Dir ops        │    │
│  │ • Merging    │  │               │  │                  │    │
│  └──────────────┘  └───────────────┘  └──────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                       FOUNDATION LAYER                          │
│                                                                 │
│  ┌──────────────────┐          ┌───────────────────────────┐   │
│  │  types.ts        │          │  errors.ts                │   │
│  │  (67 lines)      │          │  (52 lines)               │   │
│  │                  │          │                           │   │
│  │ • Plugin         │          │ • CuratorError (base)     │   │
│  │ • Registry       │          │ • RegistryError           │   │
│  │ • PluginJson     │          │ • GitError                │   │
│  │ • Hook           │          │ • FilesystemError         │   │
│  │ • TreeNode       │          │ • DiscoveryError          │   │
│  └──────────────────┘          └───────────────────────────┘   │
│                                                                 │
│  Zero external dependencies - Pure TypeScript                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Data Flow: Plugin Discovery

```
┌──────────────┐
│     USER     │
│ $ curator    │
│   discover   │
└──────┬───────┘
       │
       ↓
┌──────────────────────────────────────────────────────────────┐
│  CLI: Parse args, validate paths                             │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────────────────────┐
│  discoverPlugins(pluginDir)                                  │
│  • Read directory entries                                    │
│  • Filter for subdirectories                                 │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓ for each plugin directory
┌──────────────────────────────────────────────────────────────┐
│  discoverPlugin(path)                                        │
│  1. readPluginJson() ────────────────┐                       │
│     └─> PluginJson | null            ↓                       │
│                                 [Pass config                  │
│  2. discoverCommands(path, config) ←─┘ to all                │
│     └─> string[]                       discovery              │
│                                        functions]             │
│  3. discoverAgents(path, config) ←─────────┐                 │
│     └─> string[]                           ↓                 │
│                                                               │
│  4. discoverSkills(path, config)                             │
│     └─> string[]                                             │
│                                                               │
│  5. discoverHooks(path, config)                              │
│     └─> Hook[] (flattened)                                   │
│                                                               │
│  6. discoverMcps(path, config)                               │
│     └─> string[]                                             │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓ combine all components
┌──────────────────────────────────────────────────────────────┐
│  Plugin {                                                    │
│    name: string,                                             │
│    source: string,                                           │
│    commands: string[],                                       │
│    agents: string[],                                         │
│    skills: string[],                                         │
│    hooks: Hook[],                                            │
│    mcps: string[]                                            │
│  }                                                           │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓ collect all plugins
┌──────────────────────────────────────────────────────────────┐
│  Registry {                                                  │
│    version: "1.0",                                           │
│    plugins: Plugin[]                                         │
│  }                                                           │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────────────────────┐
│  saveRegistry(registry, "./registry.json")                   │
│  • Validate schema                                           │
│  • Atomic write (temp file + rename)                         │
│  • 2-space JSON formatting                                   │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓
┌──────────────┐
│ registry.json│
│ (persisted)  │
└──────────────┘
```

---

## 4. Data Flow: Add Plugin

```
┌──────────────────────────────────────────┐
│  USER                                    │
│  $ curator add-plugin <git-url|path>     │
└──────┬───────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────┐
│  addPlugin(options)                      │
│  1. Detect source type                   │
│     ├─ Git URL? → cloneRepository()      │
│     └─ Local?   → resolveLocalPath()     │
└──────┬───────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────┐
│  discoverSinglePlugin(path)              │
│  • Same discovery as above               │
│  • Returns single Plugin                 │
└──────┬───────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────┐
│  loadRegistry("./registry.json")         │
│  • If missing, create empty registry     │
└──────┬───────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────┐
│  Conflict Detection                      │
│  • Check if plugin exists (name+source)  │
│  • Options:                              │
│    - overwrite (replace existing)        │
│    - skip (leave existing)               │
│    - prompt (ask user)                   │
└──────┬───────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────┐
│  Registry Update                         │
│  • Add new plugin OR                     │
│  • Replace existing plugin               │
└──────┬───────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────┐
│  saveRegistry(registry, path)            │
│  • Validate before save                  │
│  • Atomic write                          │
└──────────────────────────────────────────┘
```

---

## 5. Component Discovery Details

### Commands & Agents (Similar Logic)

```
discoverCommands(pluginPath, pluginJson)
       │
       ↓
┌─────────────────────────────────────┐
│ Check pluginJson?.commands          │
└──┬─────────────────────────────┬────┘
   │                             │
   ↓ Array                       ↓ String
┌──────────────┐          ┌──────────────┐
│ Return exact │          │ Use as dir   │
│ file list:   │          │ path:        │
│              │          │              │
│ ["cmd1.md",  │          │ "my-cmds/**/ │
│  "cmd2.md"]  │          │  *.md"       │
└──────────────┘          └──┬───────────┘
                             │
                             ↓ undefined
                     ┌────────────────┐
                     │ Default:       │
                     │ "commands/**   │
                     │  /*.md"        │
                     └────┬───────────┘
                          │
                          ↓
                   ┌──────────────────┐
                   │ fast-glob:       │
                   │ • Pattern match  │
                   │ • Relative paths │
                   │ • Normalize ./   │
                   └──────────────────┘
```

### Skills (SKILL.md Validation)

```
discoverSkills(pluginPath, pluginJson)
       │
       ↓
┌─────────────────────────────────────┐
│ Check pluginJson?.skills            │
└──┬────────────────────────────────┬─┘
   │                                │
   ↓ Array (explicit)               ↓ undefined
┌──────────────┐              ┌──────────────────┐
│ Return exact │              │ Scan for valid   │
│ directories: │              │ skill dirs:      │
│              │              │                  │
│ ["skill-a",  │              │ glob("skills/*/  │
│  "skill-b"]  │              │      SKILL.md")  │
└──────────────┘              │                  │
                              │ Extract parent:  │
                              │ skills/thinking/ │
                              │ SKILL.md         │
                              │    ↓             │
                              │ skills/thinking  │
                              └──────────────────┘
```

### Hooks (Nested Flattening)

```
discoverHooks(pluginPath, pluginJson)
       │
       ↓
┌─────────────────────────────────────┐
│ File search order:                  │
│ 1. pluginJson?.hooks (custom)       │
│ 2. hooks/hooks.json (standard)      │
│ 3. settings.json (fallback)         │
└──┬──────────────────────────────────┘
   │
   ↓
┌─────────────────────────────────────┐
│ Parse JSON:                         │
│ {                                   │
│   "hooks": {                        │
│     "EventName": [                  │
│       {                             │
│         "matcher": "...",           │
│         "hooks": [                  │
│           {                         │
│             "type": "command",      │
│             "command": "/analyze"   │
│           }                         │
│         ]                           │
│       }                             │
│     ]                               │
│   }                                 │
│ }                                   │
└──┬──────────────────────────────────┘
   │
   ↓
┌─────────────────────────────────────┐
│ 3-Level Iteration:                  │
│                                     │
│ for (event, matchers) of hooks:    │
│   for matcher of matchers:         │
│     for hook of matcher.hooks:     │
│       if hook.type === "command":  │
│         result.push({              │
│           event: event,             │
│           command: hook.command     │
│         })                          │
└──┬──────────────────────────────────┘
   │
   ↓
┌─────────────────────────────────────┐
│ Flat array result:                  │
│ [                                   │
│   { event: "EventName",             │
│     command: "/analyze" },          │
│   { event: "EventName",             │
│     command: "/fix" }               │
│ ]                                   │
└─────────────────────────────────────┘
```

### MCPs (Server Name Extraction)

```
discoverMcps(pluginPath, pluginJson)
       │
       ↓
┌─────────────────────────────────────┐
│ File search order:                  │
│ 1. pluginJson?.mcpServers (custom)  │
│ 2. .mcp.json (standard)             │
└──┬──────────────────────────────────┘
   │
   ↓
┌─────────────────────────────────────┐
│ Parse JSON:                         │
│ {                                   │
│   "mcpServers": {                   │
│     "server-a": { ... },            │
│     "server-b": { ... }             │
│   }                                 │
│ }                                   │
└──┬──────────────────────────────────┘
   │
   ↓
┌─────────────────────────────────────┐
│ Extract keys:                       │
│ Object.keys(config.mcpServers)      │
│                                     │
│ Result: ["server-a", "server-b"]    │
└─────────────────────────────────────┘
```

---

## 6. Error Handling Flow

```
┌──────────────────────────────────────────────────────────────┐
│  User Action (e.g., curator discover /missing/path)          │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────────────────────┐
│  Command Layer (discover.ts)                                 │
│  • Path validation fails                                     │
│  • throw new DiscoveryError("Directory does not exist")      │
└──────┬───────────────────────────────────────────────────────┘
       │ error propagates
       ↓
┌──────────────────────────────────────────────────────────────┐
│  CLI Layer (cli.ts)                                          │
│  • catch (error)                                             │
│  • handleError(error)                                        │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────────────────────┐
│  handleError() Switch                                        │
│                                                              │
│  if (error instanceof DiscoveryError):                       │
│    console.error(chalk.red('✖ Discovery Error'))            │
│    console.error(error.message)                              │
│    if (message.includes('does not exist')):                  │
│      console.error(chalk.yellow(                             │
│        'Tip: Check that the path is correct'))               │
│                                                              │
│  if (error instanceof RegistryError):                        │
│    console.error(chalk.red('✖ Registry Error'))             │
│    ...                                                       │
│                                                              │
│  if (error instanceof GitError):                             │
│    console.error(chalk.red('✖ Git Error'))                  │
│    ...                                                       │
└──────┬───────────────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────────────────────┐
│  User sees friendly error message:                           │
│                                                              │
│  ✖ Discovery Error: Directory does not exist: /missing/path │
│                                                              │
│  Tip: Check that the path is correct and accessible         │
│                                                              │
│  (Process exits with code 1)                                │
└──────────────────────────────────────────────────────────────┘
```

---

## 7. Test Structure

```
tests/
├── unit/                         ← Fast, isolated tests
│   ├── errors.test.ts           (Error hierarchy)
│   ├── filesystem.test.ts       (File I/O operations)
│   ├── registry.test.ts         (CRUD, validation, filtering)
│   ├── git-ops.test.ts          (Git operations)
│   ├── discover.test.ts         (Discovery logic)
│   ├── add-plugin.test.ts       (Plugin addition logic)
│   └── add-marketplace.test.ts  (Marketplace logic)
│
└── integration/                  ← End-to-end workflows
    ├── discovery.test.ts        (Full plugin scanning)
    ├── add-plugin.test.ts       (Add from git/local)
    ├── add-marketplace.test.ts  (Marketplace processing)
    ├── end-to-end.test.ts       (Complete workflows)
    ├── performance.test.ts      (Speed benchmarks)
    ├── cross-platform.test.ts   (Windows/Mac/Linux)
    ├── marketplace-naming.test.ts (Path handling)
    └── plugin-json-variations.test.ts (Config scenarios)
```

**Coverage**: 80%+
**Speed**: Unit tests ~2s, Integration tests ~5s

---

## 8. Critical Path to Production

```
Current State          Required         Target State
  (Alpha)             Actions            (Beta)
     │                   │                  │
     ↓                   ↓                  ↓
┌──────────┐        ┌─────────┐       ┌──────────┐
│ Registry │        │   TUI   │       │ Complete │
│  Engine  │───────>│  Integ  │──────>│  System  │
│ Complete │        │ (8hrs)  │       │  Ready   │
└──────────┘        └─────────┘       └──────────┘
     ✅                  ⚠️                 ⏳

All core          Port blessed       User can
functionality     tree widget        select
working           from v3            components
                                     interactively
```

**Blocker**: TUI integration (select.ts)
**Effort**: 8 hours
**Risk**: Low (reference impl exists)

---

## 9. Component Interaction Map

```
          ┌──────────────────────────────────────────┐
          │         External Systems                 │
          │                                          │
          │  ┌────────┐  ┌─────────┐  ┌─────────┐  │
          │  │  Git   │  │  File   │  │Terminal │  │
          │  │ Remote │  │ System  │  │  (TTY)  │  │
          │  └────────┘  └─────────┘  └─────────┘  │
          └──────────────────────────────────────────┘
                 ↑            ↑            ↑
                 │            │            │
          ┌──────┴────────────┴────────────┴──────┐
          │        External Dependencies          │
          │                                        │
          │  simple-git  fs/promises  blessed     │
          │  chalk       commander    fast-glob   │
          └──────┬────────────┬────────────┬──────┘
                 │            │            │
          ┌──────┴────────────┴────────────┴──────┐
          │           Service Layer               │
          │                                        │
          │  git-ops     filesystem    registry   │
          └──────┬────────────┬────────────┬──────┘
                 │            │            │
          ┌──────┴────────────┴────────────┴──────┐
          │         Command Layer                  │
          │                                        │
          │  discover  add-plugin  add-marketplace │
          └──────┬────────────┬────────────┬──────┘
                 │            │            │
          ┌──────┴────────────┴────────────┴──────┐
          │            CLI Layer                   │
          │                                        │
          │  Argument parsing, error handling     │
          └────────────────────────────────────────┘
                           ↑
                           │
                    ┌──────┴──────┐
                    │    USER     │
                    │  Terminal   │
                    └─────────────┘
```

---

## 10. Scaling Characteristics

### Current Performance (100 plugins)
```
Discovery:  480ms  ████████████████████ 100%
Add Plugin: 130ms  █████ 27%
Save:        12ms  █ 3%
```

### Projected Performance (1000 plugins)
```
                    No Optimization    With Parallelization
                    ───────────────    ────────────────────
Discovery:          4,800ms ████████   3,200ms █████
Add Plugin:         1,300ms ███        1,300ms ███ (unchanged)
Save:                 120ms █            120ms █   (unchanged)
```

**Optimization Strategy**: Parallelize plugin discovery (T10 in backlog)

---

**For Implementation Details**: See source files in `src/`
**For Full Analysis**: See `ARCHITECTURE_ANALYSIS.md`
**For Action Plan**: See `ARCHITECTURE_ACTION_PLAN.md`
**For Executive Summary**: See `ARCHITECTURE_EXECUTIVE_SUMMARY.md`

---

**Document Version**: 1.0
**Last Updated**: 2025-11-13
**Maintained By**: System Architect
