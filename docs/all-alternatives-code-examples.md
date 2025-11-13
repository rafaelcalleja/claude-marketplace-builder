# All Alternatives: Complete Code Examples

This document provides **complete, runnable code examples** for all 5 proposed alternatives.

---

## Alternative 1: Path-Based (Simplest)

### Data Structure
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugin",
      "commands": ["commands/review.md"],
      "agents": ["agents/analyzer.md"],
      "hooks": ["hooks/hooks.json"],
      "mcps": [".mcp.json"]
    }
  ]
}
```

### Type Definitions
```typescript
// src/lib/types.ts
export interface Plugin {
  name: string;
  source: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: string[];      // Just file paths
  mcps?: string[];       // Just file paths
}
```

### Discovery Code
```typescript
// src/commands/discover.ts
async function discoverHooks(pluginPath: string): Promise<string[]> {
  const candidates = [
    'hooks/hooks.json',
    'settings.json'
  ];

  for (const candidate of candidates) {
    const path = join(pluginPath, candidate);
    if (existsSync(path)) {
      return [candidate];  // Return path, not contents
    }
  }

  return [];
}

async function discoverMcps(pluginPath: string): Promise<string[]> {
  const mcpPath = '.mcp.json';
  if (existsSync(join(pluginPath, mcpPath))) {
    return [mcpPath];
  }
  return [];
}
```

### Apply Code
```typescript
// src/commands/apply.ts
export async function applyConfig(options: ApplyOptions): Promise<void> {
  const config = await loadRegistry('./active-config.json');

  // Merge hooks
  const mergedHooks: any = { hooks: {} };
  for (const plugin of config.plugins) {
    for (const hooksFile of plugin.hooks || []) {
      const sourcePath = join(plugin.source, hooksFile);
      const hooksData = await readJSON(sourcePath);  // Still need file I/O

      // Merge hooks structure
      for (const [event, matchers] of Object.entries(hooksData.hooks)) {
        if (!mergedHooks.hooks[event]) {
          mergedHooks.hooks[event] = [];
        }
        mergedHooks.hooks[event].push(...(matchers as any[]));
      }
    }
  }
  await writeJSON('hooks/hooks.json', mergedHooks);

  // Merge MCPs
  const mergedMcps: any = { mcpServers: {} };
  for (const plugin of config.plugins) {
    for (const mcpFile of plugin.mcps || []) {
      const sourcePath = join(plugin.source, mcpFile);
      const mcpData = await readJSON(sourcePath);  // Still need file I/O

      Object.assign(mergedMcps.mcpServers, mcpData.mcpServers);
    }
  }
  await writeJSON('.mcp.json', mergedMcps);
}
```

**Pros**: Simple, minimal changes
**Cons**: Still needs file I/O, no individual selection

---

## Alternative 2: Resolved Metadata (NPM-Style)

### Data Structure
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugin",
      "commands": ["commands/review.md"],
      "agents": ["agents/analyzer.md"],
      "hooks": [
        {
          "id": "security-guidance:PreToolUse:0",
          "sourceFile": "hooks/hooks.json",
          "event": "PreToolUse",
          "type": "command",
          "matcher": "Edit|Write|MultiEdit",
          "command": "python3 ${CLAUDE_PLUGIN_ROOT}/hooks/security_reminder_hook.py",
          "description": "Security reminder for file edits"
        }
      ],
      "mcps": [
        {
          "id": "security-guidance:filesystem",
          "sourceFile": ".mcp.json",
          "name": "filesystem",
          "command": "npx",
          "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"],
          "env": {}
        }
      ]
    }
  ]
}
```

### Type Definitions
```typescript
// src/lib/types.ts
export interface Hook {
  id: string;
  sourceFile: string;
  event: string;
  type: string;
  matcher: string;
  command: string;
  description?: string;
}

export interface Mcp {
  id: string;
  sourceFile: string;
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface Plugin {
  name: string;
  source: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: Hook[];
  mcps?: Mcp[];
}
```

### Discovery Code
```typescript
// src/commands/discover.ts
async function discoverHooks(
  pluginPath: string,
  pluginName: string
): Promise<Hook[]> {
  const hooksFile = findHooksFile(pluginPath);
  if (!hooksFile) return [];

  const data = await readJSON(join(pluginPath, hooksFile));
  const result: Hook[] = [];

  for (const [event, matchers] of Object.entries(data.hooks)) {
    for (const matcherObj of matchers as any[]) {
      for (const hookObj of matcherObj.hooks) {
        result.push({
          id: `${pluginName}:${event}:${result.length}`,
          sourceFile: hooksFile,
          event: event,
          type: hookObj.type,
          matcher: matcherObj.matcher,
          command: hookObj.command,
          description: hookObj.description
        });
      }
    }
  }

  return result;
}

async function discoverMcps(
  pluginPath: string,
  pluginName: string
): Promise<Mcp[]> {
  const mcpFile = '.mcp.json';
  const fullPath = join(pluginPath, mcpFile);
  if (!existsSync(fullPath)) return [];

  const data = await readJSON(fullPath);
  const result: Mcp[] = [];

  for (const [name, config] of Object.entries(data.mcpServers)) {
    const mcpConfig = config as any;
    result.push({
      id: `${pluginName}:${name}`,
      sourceFile: mcpFile,
      name: name,
      command: mcpConfig.command,
      args: mcpConfig.args,
      env: mcpConfig.env
    });
  }

  return result;
}
```

### Apply Code
```typescript
// src/commands/apply.ts
export async function applyConfig(options: ApplyOptions): Promise<void> {
  const config = await loadRegistry('./active-config.json');

  // Assemble hooks - NO FILE I/O!
  const mergedHooks: any = { hooks: {} };
  for (const plugin of config.plugins) {
    for (const hook of plugin.hooks || []) {
      if (!mergedHooks.hooks[hook.event]) {
        mergedHooks.hooks[hook.event] = [];
      }

      mergedHooks.hooks[hook.event].push({
        matcher: hook.matcher,
        hooks: [{
          type: hook.type,
          command: hook.command
        }]
      });
    }
  }
  await writeJSON('hooks/hooks.json', mergedHooks);

  // Assemble MCPs - NO FILE I/O!
  const mergedMcps: any = { mcpServers: {} };
  for (const plugin of config.plugins) {
    for (const mcp of plugin.mcps || []) {
      mergedMcps.mcpServers[mcp.name] = {
        command: mcp.command,
        args: mcp.args,
        env: mcp.env
      };
    }
  }
  await writeJSON('.mcp.json', mergedMcps);
}
```

**Pros**: Zero file I/O, complete metadata, individual selection
**Cons**: Verbose, larger files

---

## Alternative 3: Hybrid Path + Metadata

### Data Structure
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugin",
      "commands": ["commands/review.md"],
      "agents": ["agents/analyzer.md"],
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
  ]
}
```

### Type Definitions
```typescript
// src/lib/types.ts
export interface HookRef {
  file: string;
  event: string;
  index: number;
}

export interface McpRef {
  file: string;
  server: string;
}

export interface Plugin {
  name: string;
  source: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: HookRef[];
  mcps?: McpRef[];
}
```

### Discovery Code
```typescript
// src/commands/discover.ts
async function discoverHooks(
  pluginPath: string
): Promise<HookRef[]> {
  const hooksFile = findHooksFile(pluginPath);
  if (!hooksFile) return [];

  const data = await readJSON(join(pluginPath, hooksFile));
  const result: HookRef[] = [];

  for (const [event, matchers] of Object.entries(data.hooks)) {
    let index = 0;
    for (const matcherObj of matchers as any[]) {
      for (const hookObj of matcherObj.hooks) {
        result.push({
          file: hooksFile,
          event: event,
          index: index++
        });
      }
    }
  }

  return result;
}

async function discoverMcps(
  pluginPath: string
): Promise<McpRef[]> {
  const mcpFile = '.mcp.json';
  const fullPath = join(pluginPath, mcpFile);
  if (!existsSync(fullPath)) return [];

  const data = await readJSON(fullPath);
  const result: McpRef[] = [];

  for (const name of Object.keys(data.mcpServers)) {
    result.push({
      file: mcpFile,
      server: name
    });
  }

  return result;
}
```

### Apply Code
```typescript
// src/commands/apply.ts
export async function applyConfig(options: ApplyOptions): Promise<void> {
  const config = await loadRegistry('./active-config.json');

  // Cache files by path to avoid re-reading
  const hooksCache = new Map<string, any>();
  const mcpCache = new Map<string, any>();

  // Assemble hooks - needs file I/O but cached
  const mergedHooks: any = { hooks: {} };
  for (const plugin of config.plugins) {
    for (const hookRef of plugin.hooks || []) {
      const filePath = join(plugin.source, hookRef.file);

      if (!hooksCache.has(filePath)) {
        hooksCache.set(filePath, await readJSON(filePath));
      }

      const fileData = hooksCache.get(filePath);
      const matchers = fileData.hooks[hookRef.event];
      const hook = matchers[hookRef.index];

      if (!mergedHooks.hooks[hookRef.event]) {
        mergedHooks.hooks[hookRef.event] = [];
      }
      mergedHooks.hooks[hookRef.event].push(hook);
    }
  }
  await writeJSON('hooks/hooks.json', mergedHooks);

  // Assemble MCPs - needs file I/O but cached
  const mergedMcps: any = { mcpServers: {} };
  for (const plugin of config.plugins) {
    for (const mcpRef of plugin.mcps || []) {
      const filePath = join(plugin.source, mcpRef.file);

      if (!mcpCache.has(filePath)) {
        mcpCache.set(filePath, await readJSON(filePath));
      }

      const fileData = mcpCache.get(filePath);
      mergedMcps.mcpServers[mcpRef.server] = fileData.mcpServers[mcpRef.server];
    }
  }
  await writeJSON('.mcp.json', mergedMcps);
}
```

**Pros**: Smaller than full metadata, individual selection
**Cons**: Still needs file I/O, index-based selection fragile

---

## Alternative 4: Source + Selectors (Query-Based)

### Data Structure
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugin",
      "commands": ["commands/review.md"],
      "agents": ["agents/analyzer.md"],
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
  ]
}
```

### Type Definitions
```typescript
// src/lib/types.ts
export interface ComponentRef {
  file: string;
  selector: string;  // JSONPath expression
}

export interface Plugin {
  name: string;
  source: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: ComponentRef[];
  mcps?: ComponentRef[];
}
```

### Discovery Code
```typescript
// src/commands/discover.ts
async function discoverHooks(
  pluginPath: string
): Promise<ComponentRef[]> {
  const hooksFile = findHooksFile(pluginPath);
  if (!hooksFile) return [];

  const data = await readJSON(join(pluginPath, hooksFile));
  const result: ComponentRef[] = [];

  for (const [event, matchers] of Object.entries(data.hooks)) {
    for (let i = 0; i < (matchers as any[]).length; i++) {
      result.push({
        file: hooksFile,
        selector: `$.hooks.${event}[${i}]`
      });
    }
  }

  return result;
}

async function discoverMcps(
  pluginPath: string
): Promise<ComponentRef[]> {
  const mcpFile = '.mcp.json';
  const fullPath = join(pluginPath, mcpFile);
  if (!existsSync(fullPath)) return [];

  const data = await readJSON(fullPath);
  const result: ComponentRef[] = [];

  for (const name of Object.keys(data.mcpServers)) {
    result.push({
      file: mcpFile,
      selector: `$.mcpServers.${name}`
    });
  }

  return result;
}
```

### Apply Code
```typescript
// src/commands/apply.ts
import { JSONPath } from 'jsonpath-plus';

export async function applyConfig(options: ApplyOptions): Promise<void> {
  const config = await loadRegistry('./active-config.json');

  // Cache files by path
  const fileCache = new Map<string, any>();

  // Assemble hooks - needs JSONPath library
  const mergedHooks: any = { hooks: {} };
  for (const plugin of config.plugins) {
    for (const hookRef of plugin.hooks || []) {
      const filePath = join(plugin.source, hookRef.file);

      if (!fileCache.has(filePath)) {
        fileCache.set(filePath, await readJSON(filePath));
      }

      const fileData = fileCache.get(filePath);
      const result = JSONPath({ path: hookRef.selector, json: fileData });
      const hook = result[0];

      // Extract event from selector (e.g., "$.hooks.PreToolUse[0]" -> "PreToolUse")
      const eventMatch = hookRef.selector.match(/\.hooks\.(\w+)/);
      const event = eventMatch ? eventMatch[1] : 'unknown';

      if (!mergedHooks.hooks[event]) {
        mergedHooks.hooks[event] = [];
      }
      mergedHooks.hooks[event].push(hook);
    }
  }
  await writeJSON('hooks/hooks.json', mergedHooks);

  // Similar for MCPs...
}
```

**Pros**: Flexible, explicit selection
**Cons**: Requires JSONPath library, complex selectors, still needs file I/O

---

## Alternative 5: Config Fragments (Recommended)

### Data Structure
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "security-guidance",
      "source": "/path/to/plugin",
      "commands": ["commands/review.md"],
      "agents": ["agents/analyzer.md"],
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

### Type Definitions
```typescript
// src/lib/types.ts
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
  source: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: Hook[];
  mcps?: Mcp[];
}
```

### Discovery Code
```typescript
// src/commands/discover.ts
async function discoverHooks(
  pluginPath: string,
  pluginName: string
): Promise<Hook[]> {
  const hooksFile = findHooksFile(pluginPath);
  if (!hooksFile) return [];

  const data = await readJSON(join(pluginPath, hooksFile));
  const result: Hook[] = [];

  for (const [event, matchers] of Object.entries(data.hooks)) {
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
  pluginName: string
): Promise<Mcp[]> {
  const mcpFile = '.mcp.json';
  const fullPath = join(pluginPath, mcpFile);
  if (!existsSync(fullPath)) return [];

  const data = await readJSON(fullPath);
  const result: Mcp[] = [];

  for (const [name, config] of Object.entries(data.mcpServers)) {
    result.push({
      id: `${pluginName}:${name}`,
      name: name,
      config: config as any
    });
  }

  return result;
}
```

### Apply Code (Trivial!)
```typescript
// src/commands/apply.ts
export async function applyConfig(options: ApplyOptions): Promise<void> {
  const config = await loadRegistry('./active-config.json');

  // Assemble hooks - NO FILE I/O!
  const mergedHooks: any = { hooks: {} };
  for (const plugin of config.plugins) {
    for (const hook of plugin.hooks || []) {
      if (!mergedHooks.hooks[hook.event]) {
        mergedHooks.hooks[hook.event] = [];
      }

      mergedHooks.hooks[hook.event].push({
        matcher: hook.config.matcher,
        hooks: [hook.config]
      });
    }
  }
  await writeJSON('hooks/hooks.json', mergedHooks);

  // Assemble MCPs - NO FILE I/O!
  const mergedMcps: any = { mcpServers: {} };
  for (const plugin of config.plugins) {
    for (const mcp of plugin.mcps || []) {
      mergedMcps.mcpServers[mcp.name] = mcp.config;
    }
  }
  await writeJSON('.mcp.json', mergedMcps);
}
```

**Pros**: Zero file I/O, balanced size, individual selection, simple
**Cons**: Slightly larger than path-only

---

## Summary Table

| Alternative | Discovery LOC | Apply LOC | File I/O | Individual Selection | Dependencies |
|-------------|---------------|-----------|----------|---------------------|--------------|
| 1. Path-Based | 10 | 40 | Yes (many) | No | None |
| 2. Resolved Metadata | 25 | 20 | No | Yes | None |
| 3. Hybrid Path+Meta | 20 | 35 | Yes (cached) | Yes | None |
| 4. Source+Selectors | 20 | 45 | Yes (cached) | Yes | JSONPath |
| 5. Config Fragments ⭐ | 20 | 20 | No | Yes | None |

**Winner**: Alternative 5 (Config Fragments) - Best balance of simplicity, performance, and functionality.