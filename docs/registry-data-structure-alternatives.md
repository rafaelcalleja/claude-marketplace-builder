# Registry Data Structure Alternatives Research

**Date**: 2025-11-13
**Context**: Simplifying the `apply` command by storing sufficient metadata in registry.json/active-config.json

## Problem Statement

### Current Issue
The current data structure "flattens" hooks and mcps into arrays, losing source file information:

```json
{
  "hooks": [
    {
      "event": "PreToolUse",
      "command": "python3 ${CLAUDE_PLUGIN_ROOT}/hooks/security_reminder_hook.py"
    }
  ],
  "mcps": ["server-name"]
}
```

**Problems**:
1. No source file path stored (e.g., `hooks/hooks.json`)
2. No matcher information for hooks (lost during flattening)
3. MCP server names lack configuration details
4. `apply` command must re-read original files to reconstruct full configs
5. Commands/agents are simple paths but hooks/mcps need special handling

### Requirements
1. Support individual selection in TUI (specific hooks/mcps)
2. Contain ALL information needed for `apply` (no re-reading files)
3. Backward compatible or provide migration path
4. As simple as commands/agents (just paths ideally)
5. Enable trivial copy/symlink operations

---

## Package Manager Research

### NPM's Approach (package-lock.json)

NPM stores **resolved** metadata for each package:

```json
{
  "packages": {
    "node_modules/express": {
      "version": "4.18.2",
      "resolved": "https://registry.npmjs.org/express/-/express-4.18.2.tgz",
      "integrity": "sha512-...",
      "dependencies": {...}
    }
  }
}
```

**Key Insight**: `resolved` field contains everything needed to fetch/install without re-reading package.json.

### Cargo's Approach (Cargo.lock)

Cargo stores source information with checksums:

```toml
[[package]]
name = "serde"
version = "1.0.197"
source = "registry+https://github.com/rust-lang/crates.io-index"
checksum = "3fb1c873e1b9b056a2c..."
dependencies = [...]
```

**Key Insight**: `source` field explicitly states where package came from.

### Common Pattern

Both store:
1. **Source location** (URL, path, registry)
2. **Resolved content** (what was actually installed)
3. **Integrity/checksums** (verification)
4. **Dependencies** (full graph)

**Lesson**: Store the "resolved" state, not just references that need further resolution.

---

## Alternative Proposals

### Alternative 1: Path-Based (Simplest - Like Commands/Agents)

**Concept**: Store hooks and mcps as file paths, just like commands/agents.

```json
{
  "name": "security-guidance",
  "source": "/path/to/plugin",
  "commands": ["commands/review.md"],
  "agents": ["agents/reviewer.md"],
  "hooks": ["hooks/hooks.json"],
  "mcps": [".mcp.json"]
}
```

**Apply Implementation**:
```typescript
// For hooks
for (const hookFile of plugin.hooks) {
  const sourcePath = join(plugin.source, hookFile);
  const hookData = await readJSON(sourcePath);
  // Merge hookData into output hooks/hooks.json
}

// For mcps
for (const mcpFile of plugin.mcps) {
  const sourcePath = join(plugin.source, mcpFile);
  const mcpData = await readJSON(sourcePath);
  // Merge mcpData into output .mcp.json
}
```

**Pros**:
- ✅ Extremely simple - consistent with commands/agents
- ✅ Easy to understand and maintain
- ✅ Minimal changes to existing code
- ✅ TUI can show file paths clearly
- ✅ Backward compatible (just store paths instead of flattened data)

**Cons**:
- ❌ Still requires reading files during `apply`
- ❌ Cannot select individual hooks from same file
- ❌ No individual hook/mcp selection in TUI
- ❌ Merging logic still complex

**Complexity**: 2/10
**Functionality**: 5/10
**TUI Selection**: File-level only

---

### Alternative 2: Resolved Metadata (NPM-Style)

**Concept**: Store complete resolved configuration inline, no file references.

```json
{
  "name": "security-guidance",
  "source": "/path/to/plugin",
  "commands": ["commands/review.md"],
  "agents": ["agents/reviewer.md"],
  "hooks": [
    {
      "id": "security-guidance:PreToolUse:0",
      "sourceFile": "hooks/hooks.json",
      "event": "PreToolUse",
      "matcher": "Edit|Write|MultiEdit",
      "type": "command",
      "command": "python3 ${CLAUDE_PLUGIN_ROOT}/hooks/security_reminder_hook.py"
    }
  ],
  "mcps": [
    {
      "id": "my-plugin:mcp:filesystem",
      "sourceFile": ".mcp.json",
      "name": "filesystem",
      "config": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"]
      }
    }
  ]
}
```

**Apply Implementation**:
```typescript
// For hooks - NO FILE READING
const hooksConfig = { hooks: {} };
for (const plugin of activeConfig.plugins) {
  for (const hook of plugin.hooks) {
    if (!hooksConfig.hooks[hook.event]) {
      hooksConfig.hooks[hook.event] = [];
    }
    hooksConfig.hooks[hook.event].push({
      type: hook.type,
      matchers: [{ type: 'always' }], // or parse hook.matcher
      hooks: [{ command: hook.command }]
    });
  }
}
await writeJSON('hooks/hooks.json', hooksConfig);

// For mcps - NO FILE READING
const mcpConfig = { mcpServers: {} };
for (const plugin of activeConfig.plugins) {
  for (const mcp of plugin.mcps) {
    mcpConfig.mcpServers[mcp.name] = mcp.config;
  }
}
await writeJSON('.mcp.json', mcpConfig);
```

**Pros**:
- ✅ Zero file reading during `apply` - trivial implementation
- ✅ Individual hook/mcp selection possible
- ✅ TUI can show full details (event, matcher, command)
- ✅ All metadata available for validation/debugging
- ✅ Similar to npm's proven approach

**Cons**:
- ❌ Larger JSON files (stores full config)
- ❌ Duplication if multiple hooks from same file
- ❌ More complex discovery code (needs to expand)
- ❌ Breaking change to existing structure

**Complexity**: 4/10
**Functionality**: 10/10
**TUI Selection**: Individual component level

---

### Alternative 3: Hybrid Path + Metadata

**Concept**: Store paths with minimal identifying metadata.

```json
{
  "name": "security-guidance",
  "source": "/path/to/plugin",
  "commands": ["commands/review.md"],
  "agents": ["agents/reviewer.md"],
  "hooks": [
    {
      "file": "hooks/hooks.json",
      "event": "PreToolUse",
      "index": 0
    }
  ],
  "mcps": [
    {
      "file": ".mcp.json",
      "server": "filesystem"
    }
  ]
}
```

**Apply Implementation**:
```typescript
// For hooks - Still need to read files but know what to extract
const hooksByFile = new Map();
for (const plugin of activeConfig.plugins) {
  for (const hookRef of plugin.hooks) {
    const key = join(plugin.source, hookRef.file);
    if (!hooksByFile.has(key)) {
      hooksByFile.set(key, await readJSON(key));
    }
    const fileData = hooksByFile.get(key);
    const hook = fileData.hooks[hookRef.event][hookRef.index];
    // Add to output
  }
}
```

**Pros**:
- ✅ Smaller than full metadata (stores references)
- ✅ Individual selection possible
- ✅ Somewhat simple conceptually
- ✅ File paths preserved for debugging

**Cons**:
- ❌ Still requires file reading during `apply`
- ❌ Index-based selection fragile (order dependent)
- ❌ More complex than path-only
- ❌ Not much simpler than current approach

**Complexity**: 6/10
**Functionality**: 8/10
**TUI Selection**: Individual component level

---

### Alternative 4: Source + Selectors (Query-Based)

**Concept**: Store file path + JSONPath-style selector to extract component.

```json
{
  "name": "security-guidance",
  "source": "/path/to/plugin",
  "commands": ["commands/review.md"],
  "agents": ["agents/reviewer.md"],
  "hooks": [
    {
      "file": "hooks/hooks.json",
      "selector": "$.hooks.PreToolUse[0]"
    }
  ],
  "mcps": [
    {
      "file": ".mcp.json",
      "selector": "$.mcpServers.filesystem"
    }
  ]
}
```

**Apply Implementation**:
```typescript
// For hooks - Read and extract using selector
for (const plugin of activeConfig.plugins) {
  for (const hookRef of plugin.hooks) {
    const sourcePath = join(plugin.source, hookRef.file);
    const fileData = await readJSON(sourcePath);
    const hook = JSONPath.query(fileData, hookRef.selector)[0];
    // Add to output
  }
}
```

**Pros**:
- ✅ Flexible selection (can target nested data)
- ✅ Explicit about what's being selected
- ✅ Compact representation

**Cons**:
- ❌ Requires JSONPath library
- ❌ Complex selectors hard to understand
- ❌ Still requires file reading
- ❌ Over-engineered for the use case

**Complexity**: 8/10
**Functionality**: 9/10
**TUI Selection**: Individual component level

---

### Alternative 5: Embedded Config Fragments (Recommended)

**Concept**: Store minimal but sufficient config fragments that can be directly written.

```json
{
  "name": "security-guidance",
  "source": "/path/to/plugin",
  "commands": ["commands/review.md"],
  "agents": ["agents/reviewer.md"],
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
      "id": "my-plugin:filesystem",
      "name": "filesystem",
      "config": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"]
      }
    }
  ]
}
```

**Apply Implementation**:
```typescript
// For hooks - NO FILE READING - Direct assembly
const hooksConfig = { hooks: {} };
for (const plugin of activeConfig.plugins) {
  for (const hook of plugin.hooks) {
    if (!hooksConfig.hooks[hook.event]) {
      hooksConfig.hooks[hook.event] = [];
    }
    hooksConfig.hooks[hook.event].push({
      hooks: [hook.config],
      matcher: hook.config.matcher
    });
  }
}
await writeJSON('hooks/hooks.json', hooksConfig);

// For mcps - NO FILE READING - Direct merge
const mcpConfig = { mcpServers: {} };
for (const plugin of activeConfig.plugins) {
  for (const mcp of plugin.mcps) {
    mcpConfig.mcpServers[mcp.name] = mcp.config;
  }
}
await writeJSON('.mcp.json', mcpConfig);
```

**Pros**:
- ✅ Zero file reading during `apply` (trivial!)
- ✅ Individual selection fully supported
- ✅ Compact - only stores needed config
- ✅ TUI can show meaningful names (event, server name)
- ✅ Config fragments are self-contained
- ✅ Balanced complexity vs functionality

**Cons**:
- ❌ Some duplication if same hook selected multiple times
- ❌ Larger than path-only approach
- ❌ Discovery code must expand configs

**Complexity**: 5/10
**Functionality**: 10/10
**TUI Selection**: Individual component level

---

## Comparison Table

| Alternative | Apply Complexity | File Reading | Individual Selection | Data Size | Migration Cost |
|-------------|------------------|--------------|---------------------|-----------|----------------|
| **1. Path-Based** | Low | Yes | File-level only | Smallest | Low |
| **2. Resolved Metadata** | Trivial | No | Yes | Large | High |
| **3. Hybrid Path+Meta** | Medium | Yes | Yes | Medium | Medium |
| **4. Source+Selectors** | High | Yes | Yes | Small | High |
| **5. Config Fragments** ⭐ | Trivial | No | Yes | Medium | Medium |

---

## Recommendation: Alternative 5 (Config Fragments)

### Why Config Fragments?

1. **Trivial `apply` implementation**: No file reading, just assemble JSON
2. **Individual selection**: Users can pick specific hooks/mcps
3. **Reasonable size**: Stores only necessary config, not entire files
4. **Clear semantics**: Each item has `id`, `name`, and `config`
5. **Proven pattern**: Similar to how npm stores "resolved" package configs

### Example Complete Registry

```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugin",
      "commands": [
        "commands/review-security.md"
      ],
      "agents": [
        "agents/security-analyzer.md"
      ],
      "skills": [
        "skills/security-best-practices"
      ],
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

### TUI Display

```
[✓] security-guidance
  Commands:
    [✓] review-security.md
  Agents:
    [✓] security-analyzer.md
  Hooks:
    [✓] PreToolUse: Edit|Write|MultiEdit (security_reminder_hook.py)
  MCPs:
    [✓] filesystem (server-filesystem)
```

### Apply Code (Simplified)

```typescript
export async function applyConfig(options: ApplyOptions = {}): Promise<void> {
  const config = await loadRegistry(options.configPath || './active-config.json');
  const curatedDir = options.outputDir || join(homedir(), '.claude/plugins/marketplaces/curated');

  // 1. Create directory structure
  await mkdir(join(curatedDir, '.claude-plugin'), { recursive: true });
  await mkdir(join(curatedDir, 'commands'), { recursive: true });
  await mkdir(join(curatedDir, 'agents'), { recursive: true });
  await mkdir(join(curatedDir, 'skills'), { recursive: true });

  // 2. Generate manifest
  const manifest = {
    name: options.pluginName || 'curated',
    version: '1.0.0',
    description: 'Curated plugin components',
    commands: ['./commands'],
    agents: ['./agents'],
    skills: ['./skills'],
    hooks: './hooks/hooks.json',
    mcps: '.mcp.json'
  };
  await writeJSON(join(curatedDir, '.claude-plugin/plugin.json'), manifest);

  // 3. Symlink commands and agents (unchanged)
  for (const plugin of config.plugins) {
    for (const cmd of plugin.commands || []) {
      await symlink(
        join(plugin.source, cmd),
        join(curatedDir, 'commands', `${plugin.name}-${basename(cmd)}`)
      );
    }
    // ... same for agents and skills
  }

  // 4. Assemble hooks - NO FILE READING!
  const hooksConfig: any = { hooks: {} };
  for (const plugin of config.plugins) {
    for (const hook of plugin.hooks || []) {
      if (!hooksConfig.hooks[hook.event]) {
        hooksConfig.hooks[hook.event] = [];
      }
      hooksConfig.hooks[hook.event].push({
        hooks: [hook.config],
        matcher: hook.config.matcher
      });
    }
  }
  await writeJSON(join(curatedDir, 'hooks/hooks.json'), hooksConfig);

  // 5. Assemble MCPs - NO FILE READING!
  const mcpConfig: any = { mcpServers: {} };
  for (const plugin of config.plugins) {
    for (const mcp of plugin.mcps || []) {
      mcpConfig.mcpServers[mcp.name] = mcp.config;
    }
  }
  await writeJSON(join(curatedDir, '.mcp.json'), mcpConfig);
}
```

### Migration Path

**Phase 1: Update Discovery** (in `src/commands/discover.ts`)

```typescript
async function discoverHooks(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Hook[]> {
  // ... find hooks file ...
  const hooksData = JSON.parse(await readFile(hooksFile, 'utf-8'));
  const result: Hook[] = [];

  for (const [event, matchers] of Object.entries(hooksData.hooks)) {
    for (const matcherObj of matchers as any[]) {
      for (const hookObj of matcherObj.hooks) {
        if (hookObj.type === 'command') {
          result.push({
            id: `${pluginName}:${event}:${result.length}`,
            event: event,
            config: {
              type: hookObj.type,
              matcher: matcherObj.matcher,
              command: hookObj.command
            }
          });
        }
      }
    }
  }

  return result;
}

async function discoverMcps(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Mcp[]> {
  // ... find mcp file ...
  const mcpData = JSON.parse(await readFile(mcpFile, 'utf-8'));
  const result: Mcp[] = [];

  for (const [name, config] of Object.entries(mcpData.mcpServers)) {
    result.push({
      id: `${pluginName}:${name}`,
      name: name,
      config: config
    });
  }

  return result;
}
```

**Phase 2: Update Types** (in `src/lib/types.ts`)

```typescript
export interface Hook {
  id: string;
  event: string;
  config: {
    type: string;
    matcher?: string;
    command: string;
  };
}

export interface Mcp {
  id: string;
  name: string;
  config: {
    command: string;
    args?: string[];
    env?: Record<string, string>;
  };
}

export interface Plugin {
  name: string;
  source?: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: Hook[];
  mcps?: Mcp[];
}
```

**Phase 3: Update TUI Selection** (use `hook.id` and `mcp.id` for selection tracking)

**Phase 4: Implement Simplified Apply** (as shown above)

---

## Implementation Checklist

- [ ] Update type definitions (`Hook`, `Mcp` interfaces)
- [ ] Modify `discoverHooks()` to return config fragments
- [ ] Modify `discoverMcps()` to return config fragments
- [ ] Update TUI to display hook events and mcp names
- [ ] Update selection IDs to use new `id` field
- [ ] Simplify `apply` command (remove file reading)
- [ ] Update tests for new structure
- [ ] Add migration script for existing registries
- [ ] Update documentation

**Estimated Effort**: 4-6 hours

---

## Conclusion

**Config Fragments (Alternative 5)** provides the best balance of:
- Simplicity (trivial `apply` implementation)
- Functionality (individual selection)
- Data size (reasonable overhead)
- Migration path (clear steps)

This approach follows industry best practices (npm's "resolved" pattern) and makes the `apply` command truly trivial by eliminating all file reading operations.