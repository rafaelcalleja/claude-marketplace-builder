# Custom Paths Examples

Ejemplos de plugins con paths custom en plugin.json.

---

## Ejemplo 1: Custom commands directory

**plugin.json:**
```json
{
  "name": "custom-plugin",
  "version": "1.0.0",
  "commands": "./my-custom-commands/"
}
```

**Estructura:**
```
custom-plugin/
├── .claude-plugin/
│   └── plugin.json
├── my-custom-commands/
│   ├── do-thing.md
│   └── another.md
└── commands/
    └── ignored.md     ← NO se escanea (plugin.json apunta a otro dir)
```

**registry.json generado:**
```json
{
  "name": "custom-plugin",
  "source": "...",
  "commands": [
    "my-custom-commands/do-thing.md",
    "my-custom-commands/another.md"
  ]
}
```

---

## Ejemplo 2: Array de comandos específicos

**plugin.json:**
```json
{
  "name": "specific-commands",
  "version": "1.0.0",
  "commands": [
    "./commands/commit.md",
    "./special/deploy.md",
    "./utils/helper.md"
  ]
}
```

**registry.json:**
```json
{
  "name": "specific-commands",
  "source": "...",
  "commands": [
    "commands/commit.md",
    "special/deploy.md",
    "utils/helper.md"
  ]
}
```

---

## Ejemplo 3: Mix de default y custom

**plugin.json:**
```json
{
  "name": "mixed-plugin",
  "version": "1.0.0",
  "commands": "./custom-commands/",
  "skills": ["./my-skills/skill1", "./my-skills/skill2"]
}
```
*Nota: `agents` NO está definido → usa default*

**Estructura:**
```
mixed-plugin/
├── custom-commands/     ← Usado (definido en plugin.json)
│   └── cmd1.md
├── agents/              ← Usado (default, no está en plugin.json)
│   └── agent1.md
└── my-skills/           ← Usado (definido en plugin.json)
    ├── skill1/
    │   └── SKILL.md
    └── skill2/
        └── SKILL.md
```

**registry.json:**
```json
{
  "name": "mixed-plugin",
  "commands": ["custom-commands/cmd1.md"],
  "agents": ["agents/agent1.md"],
  "skills": ["my-skills/skill1", "my-skills/skill2"]
}
```

---

## Ejemplo 4: Hooks custom path

**plugin.json:**
```json
{
  "name": "custom-hooks",
  "hooks": "./config/my-hooks.json"
}
```

**Estructura:**
```
custom-hooks/
├── config/
│   └── my-hooks.json   ← Usado
└── hooks/
    └── hooks.json      ← Ignorado
```

---

## Ejemplo 5: Todo custom

**plugin.json:**
```json
{
  "name": "fully-custom",
  "commands": "./src/commands/",
  "agents": "./src/agents/",
  "skills": ["./src/skills/skill1"],
  "hooks": "./config/hooks.json",
  "mcpServers": "./config/mcp.json"
}
```

**Todos los paths custom se respetan.**

---

## Lógica de resolución

```python
def resolve_component_paths(plugin_root, plugin_json):
    # Commands
    if "commands" in plugin_json:
        commands_path = plugin_json["commands"]
    else:
        commands_path = "./commands/"  # DEFAULT

    # Agents
    if "agents" in plugin_json:
        agents_path = plugin_json["agents"]
    else:
        agents_path = "./agents/"  # DEFAULT

    # Skills
    if "skills" in plugin_json:
        skills_paths = plugin_json["skills"]
    else:
        skills_paths = scan_for_skill_dirs("./skills/")  # DEFAULT

    # Hooks
    if "hooks" in plugin_json:
        hooks_file = plugin_json["hooks"]
    else:
        # DEFAULT: buscar en orden
        hooks_file = find_first_existing([
            "./hooks/hooks.json",
            "./settings.json"
        ])

    # MCPs
    if "mcpServers" in plugin_json:
        mcp_file = plugin_json["mcpServers"]
    else:
        mcp_file = "./.mcp.json"  # DEFAULT
```

---

## Resumen

| Campo | Si existe en plugin.json | Si NO existe |
|-------|-------------------------|--------------|
| `commands` | Usar path especificado | Usar `commands/` |
| `agents` | Usar path especificado | Usar `agents/` |
| `skills` | Usar paths especificados | Escanear `skills/` |
| `hooks` | Usar path especificado | Buscar `hooks/hooks.json` o `settings.json` |
| `mcpServers` | Usar path especificado | Buscar `.mcp.json` |

**Prioridad:** plugin.json > defaults
