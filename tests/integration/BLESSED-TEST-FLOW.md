# Blessed TUI Simulation Test - Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    BLESSED TUI SIMULATION TEST FLOW                         │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 1: INITIALIZATION                                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  📖 Load registry.json                                                       │
│  ┌──────────────────────┐                                                   │
│  │ {                    │                                                   │
│  │   version: "1.0",    │                                                   │
│  │   plugins: [         │                                                   │
│  │     superclaude,     │ ──────┐                                          │
│  │     claudekit-skills,│       │ Parse & Store                             │
│  │     speckit          │       │                                           │
│  │   ]                  │ ◄─────┘                                           │
│  │ }                    │                                                   │
│  └──────────────────────┘                                                   │
│                                                                              │
│  🗑️  Clean active-config.json (if exists)                                   │
│  📦 Initialize: selected = new Set<string>()                                │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 2: BUILD TREE STRUCTURE (for each plugin)                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Plugin: superclaude                                                         │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ 📦 superclaude:root                                                   │  │
│  │   ├─ 📁 COMMANDS (4)           [section]                              │  │
│  │   │   ├─ 📄 analyze            [superclaude:command:commands/...]    │  │
│  │   │   ├─ 📄 build              [superclaude:command:commands/...]    │  │
│  │   │   ├─ 📄 design             [superclaude:command:commands/...]    │  │
│  │   │   └─ 📄 implement          [superclaude:command:commands/...]    │  │
│  │   │                                                                   │  │
│  │   ├─ 📁 AGENTS (2)             [section]                              │  │
│  │   │   ├─ 🤖 refactoring-expert [superclaude:agent:agents/...]        │  │
│  │   │   └─ 🤖 system-architect   [superclaude:agent:agents/...]        │  │
│  │   │                                                                   │  │
│  │   ├─ 📁 SKILLS (2)             [section]                              │  │
│  │   │   ├─ 🎯 sequential-thinking [superclaude:skill:skills/...]       │  │
│  │   │   └─ 🎯 code-review        [superclaude:skill:skills/...]        │  │
│  │   │                                                                   │  │
│  │   ├─ 📁 HOOKS (1)              [section]                              │  │
│  │   │   └─ 🔗 UserPromptSubmit   [superclaude:hook:UserPromptSubmit:0] │  │
│  │   │                                                                   │  │
│  │   └─ 📁 MCPs (2)               [section]                              │  │
│  │       ├─ 🔌 tavily-remote      [superclaude:mcp:tavily-remote]       │  │
│  │       └─ 🔌 sequential-thinking [superclaude:mcp:sequential-thinking]│  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  (Same process for claudekit-skills and speckit...)                         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 3: SIMULATE USER INTERACTIONS                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Current Plugin: superclaude (index: 0)                                     │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 1: [TAB]                                            │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ Action: Set currentPlugin = 0 (superclaude)                     │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 2: [DOWN + SPACE] ─► Select "analyze"              │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ 1. flattenTree(superclaude) → Get all items                    │        │
│  │ 2. Find item where:                                             │        │
│  │    - id.includes(':command:')                                   │        │
│  │    - name === 'analyze'                                         │        │
│  │ 3. Found: superclaude:command:commands/analyze.md               │        │
│  │ 4. selected.add('superclaude:command:commands/analyze.md')      │        │
│  │                                                                 │        │
│  │ selected = Set {                                                │        │
│  │   'superclaude:command:commands/analyze.md' ✅                  │        │
│  │ }                                                               │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 3: [DOWN + SPACE] ─► Select "build"                │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('superclaude:command:commands/build.md')           │        │
│  │                                                                 │        │
│  │ selected = Set {                                                │        │
│  │   'superclaude:command:commands/analyze.md' ✅                  │        │
│  │   'superclaude:command:commands/build.md' ✅                    │        │
│  │ }                                                               │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 4: [DOWN + SPACE] ─► Select "refactoring-expert"   │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('superclaude:agent:agents/refactoring-expert.md')  │        │
│  │                                                                 │        │
│  │ selected = Set {                                                │        │
│  │   'superclaude:command:commands/analyze.md' ✅                  │        │
│  │   'superclaude:command:commands/build.md' ✅                    │        │
│  │   'superclaude:agent:agents/refactoring-expert.md' ✅           │        │
│  │ }                                                               │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 5: [DOWN + SPACE] ─► Select MCP "tavily-remote"    │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('superclaude:mcp:tavily-remote')                   │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 6: [DOWN + SPACE] ─► Select hook "UserPromptSubmit"│        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('superclaude:hook:UserPromptSubmit:0')             │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 7: [TAB] ─► Switch to claudekit-skills             │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ currentPlugin = 1                                               │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 8: [DOWN + SPACE] ─► Select skill "ai-multimodal"  │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('claudekit-skills:skill:skills/ai-multimodal')     │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 9: [TAB] ─► Switch to speckit                      │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ currentPlugin = 2                                               │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 10: [DOWN + SPACE] ─► Select "specify"             │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('speckit:command:commands/specify.md')             │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 11: [DOWN + SPACE] ─► Select "implement"           │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('speckit:command:commands/implement.md')           │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 12: [DOWN + SPACE] ─► Select MCP "sequential-..."  │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('speckit:mcp:sequential-thinking')                 │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ Interaction 13: [DOWN + SPACE] ─► Select hook "PreResponse"    │        │
│  │ ────────────────────────────────────────────────────────────────│        │
│  │ selected.add('speckit:hook:PreResponse:0')                      │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  📊 FINAL SELECTION STATE:                                                   │
│  ═══════════════════════════════════════════════════════════════            │
│  selected = Set(10) {                                                       │
│    'superclaude:command:commands/analyze.md',                               │
│    'superclaude:command:commands/build.md',                                 │
│    'superclaude:agent:agents/refactoring-expert.md',                        │
│    'superclaude:mcp:tavily-remote',                                         │
│    'superclaude:hook:UserPromptSubmit:0',                                   │
│    'claudekit-skills:skill:skills/ai-multimodal',                           │
│    'speckit:command:commands/specify.md',                                   │
│    'speckit:command:commands/implement.md',                                 │
│    'speckit:mcp:sequential-thinking',                                       │
│    'speckit:hook:PreResponse:0'                                             │
│  }                                                                          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 4: SIMULATE [ENTER] KEY - FILTER & GENERATE CONFIG                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  1️⃣  Filter out section/root IDs                                            │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ selectedItems = selected.filter(id =>                           │        │
│  │   !id.includes(':section:') && !id.endsWith(':root')            │        │
│  │ )                                                               │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  2️⃣  Call filterRegistry(registry, selectedIds)                             │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ FOR EACH plugin IN registry.plugins:                           │        │
│  │                                                                 │        │
│  │   Filter commands where:                                       │        │
│  │   selectedIds.has(`${plugin.name}:command:${cmd}`)             │        │
│  │                                                                 │        │
│  │   Filter agents where:                                         │        │
│  │   selectedIds.has(`${plugin.name}:agent:${agent}`)             │        │
│  │                                                                 │        │
│  │   Filter skills where:                                         │        │
│  │   selectedIds.has(`${plugin.name}:skill:${skill}`)             │        │
│  │                                                                 │        │
│  │   Filter hooks where:                                          │        │
│  │   selectedIds.has(`${plugin.name}:hook:${hook.event}:${idx}`)  │        │
│  │                                                                 │        │
│  │   Filter mcps where:                                           │        │
│  │   selectedIds.has(`${plugin.name}:mcp:${mcp}`)                 │        │
│  │                                                                 │        │
│  │   IF plugin has any components:                                │        │
│  │     Include plugin in filtered registry                        │        │
│  │   ELSE:                                                         │        │
│  │     Exclude plugin                                             │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  3️⃣  Filtered Result:                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ filteredRegistry = {                                            │        │
│  │   version: "1.0",                                               │        │
│  │   plugins: [                                                    │        │
│  │     {                                                           │        │
│  │       name: "superclaude",                                      │        │
│  │       commands: [                                               │        │
│  │         "commands/analyze.md",    ◄── ✅ Selected               │        │
│  │         "commands/build.md"       ◄── ✅ Selected               │        │
│  │       ],                                                        │        │
│  │       agents: [                                                 │        │
│  │         "agents/refactoring-expert.md" ◄── ✅ Selected          │        │
│  │       ],                                                        │        │
│  │       skills: [],                 ◄── ❌ None selected          │        │
│  │       hooks: [                                                  │        │
│  │         { event: "UserPromptSubmit", ... } ◄── ✅ Selected      │        │
│  │       ],                                                        │        │
│  │       mcps: [                                                   │        │
│  │         "tavily-remote"           ◄── ✅ Selected               │        │
│  │       ]                                                         │        │
│  │     },                                                          │        │
│  │     {                                                           │        │
│  │       name: "claudekit-skills",                                 │        │
│  │       commands: [],               ◄── ❌ None selected          │        │
│  │       agents: [],                 ◄── ❌ None selected          │        │
│  │       skills: [                                                 │        │
│  │         "skills/ai-multimodal"    ◄── ✅ Selected               │        │
│  │       ],                                                        │        │
│  │       hooks: [],                  ◄── ❌ None selected          │        │
│  │       mcps: []                    ◄── ❌ None selected          │        │
│  │     },                                                          │        │
│  │     {                                                           │        │
│  │       name: "speckit",                                          │        │
│  │       commands: [                                               │        │
│  │         "commands/specify.md",    ◄── ✅ Selected               │        │
│  │         "commands/implement.md"   ◄── ✅ Selected               │        │
│  │       ],                                                        │        │
│  │       agents: [],                 ◄── ❌ None selected          │        │
│  │       skills: [],                 ◄── ❌ None selected          │        │
│  │       hooks: [                                                  │        │
│  │         { event: "PreResponse", ... } ◄── ✅ Selected           │        │
│  │       ],                                                        │        │
│  │       mcps: [                                                   │        │
│  │         "sequential-thinking"     ◄── ✅ Selected               │        │
│  │       ]                                                         │        │
│  │     }                                                           │        │
│  │   ]                                                             │        │
│  │ }                                                               │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
│  4️⃣  Write to file:                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐        │
│  │ writeActiveConfig(filteredRegistry, 'active-config.json')       │        │
│  │                                                                 │        │
│  │ JSON.stringify(filteredRegistry, null, 2)                       │        │
│  │          │                                                      │        │
│  │          ▼                                                      │        │
│  │ 💾 active-config.json                                           │        │
│  └─────────────────────────────────────────────────────────────────┘        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 5: VERIFICATION                                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ✅ File exists?                                                             │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │ existsSync('active-config.json') === true            │                   │
│  └──────────────────────────────────────────────────────┘                   │
│                                                                              │
│  ✅ Valid JSON?                                                              │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │ JSON.parse(readFileSync('active-config.json'))      │                   │
│  └──────────────────────────────────────────────────────┘                   │
│                                                                              │
│  ✅ Version preserved?                                                       │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │ output.version === registry.version                  │                   │
│  └──────────────────────────────────────────────────────┘                   │
│                                                                              │
│  ✅ All selections present?                                                  │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │ FOR EACH selectedId:                                 │                   │
│  │   Parse: [plugin, type, ...path]                     │                   │
│  │   Find plugin in output                              │                   │
│  │   Verify component exists in plugin[type]            │                   │
│  │                                                      │                   │
│  │ Result: 10/10 verified ✅                             │                   │
│  └──────────────────────────────────────────────────────┘                   │
│                                                                              │
│  ✅ Structure valid?                                                         │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │ All plugins have:                                    │                   │
│  │   - commands: Array (not undefined)                  │                   │
│  │   - agents: Array (not undefined)                    │                   │
│  │   - skills: Array (not undefined)                    │                   │
│  │   - hooks: Array (not undefined)                     │                   │
│  │   - mcps: Array (not undefined)                      │                   │
│  └──────────────────────────────────────────────────────┘                   │
│                                                                              │
│  ✅ registry.json unchanged?                                                 │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │ Original registry === Current registry.json          │                   │
│  │ (Read-only operation verified)                       │                   │
│  └──────────────────────────────────────────────────────┘                   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│                    🎉 TEST PASSED ✅                                         │
│                                                                              │
│  📊 Summary:                                                                 │
│  ─────────────────────────────────────────────────────                      │
│  • 12 SPACE key presses simulated                                           │
│  • 3 TAB key presses simulated                                              │
│  • 10 components selected                                                   │
│  • 3 plugins involved                                                       │
│  • 5 component types tested:                                                │
│      ├─ command: 4 items                                                    │
│      ├─ agent: 1 item                                                       │
│      ├─ mcp: 2 items                                                        │
│      ├─ hook: 2 items                                                       │
│      └─ skill: 1 item                                                       │
│  • active-config.json generated ✅                                           │
│  • All verifications passed ✅                                               │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘


═══════════════════════════════════════════════════════════════════════════════
KEY CONCEPTS
═══════════════════════════════════════════════════════════════════════════════

1. TREE BUILDING
   ═══════════════
   Each plugin's components are organized into a hierarchical tree:

   Plugin Root
     ├─ COMMANDS (section)
     │   ├─ command1 (leaf)
     │   └─ command2 (leaf)
     ├─ AGENTS (section)
     │   └─ agent1 (leaf)
     └─ MCPs (section)
         └─ mcp1 (leaf)

2. ID FORMAT
   ══════════
   Component IDs follow the pattern:

   {plugin-name}:{type}:{path}

   Examples:
   • superclaude:command:commands/analyze.md
   • claudekit-skills:skill:skills/ai-multimodal
   • speckit:hook:PreResponse:0

3. SELECTION TRACKING
   ═══════════════════
   A Set<string> tracks selected IDs:

   selected = Set {
     'plugin:type:path',
     'plugin:type:path',
     ...
   }

4. FILTERING LOGIC
   ════════════════
   filterRegistry() uses Set.has() for O(1) lookup:

   IF selectedIds.has(`${plugin.name}:${type}:${path}`):
     Include component
   ELSE:
     Exclude component

5. KEYBOARD SIMULATION
   ════════════════════
   Instead of actual key events, we:

   • TAB → Change currentPlugin index
   • DOWN → Find next item in flattened tree
   • SPACE → Add item ID to selected Set
   • ENTER → Trigger filterRegistry() + writeActiveConfig()

═══════════════════════════════════════════════════════════════════════════════
