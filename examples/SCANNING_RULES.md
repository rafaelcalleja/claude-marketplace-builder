# Plugin Curator - Reglas de Escaneo

## Principio Fundamental

**El escaneo usa paths de plugin.json si existen, sino usa defaults**

- plugin.json contiene **metadata** (name, version, author, etc.) - REQUERIDO
- Los campos `commands`, `agents`, `skills`, `hooks`, `mcpServers` son OPCIONALES
- **Si están definidos:** Se usan los paths especificados
- **Si NO están definidos:** Se usan directorios por defecto

**Lógica:**
```python
commands_path = plugin_json.get("commands", "./commands/")  # Fallback a default
agents_path = plugin_json.get("agents", "./agents/")
# etc.
```

---

## Directorios y Paths

### Prioridad de paths

**1. Si plugin.json define el path → Usar ese**
**2. Si NO está en plugin.json → Usar default**

**Ejemplo plugin.json con paths custom:**
```json
{
  "name": "my-plugin",
  "commands": "./custom-commands/",
  "agents": ["./my-agents/reviewer.md"],
  "skills": ["./custom-skills/skill1"]
}
```
→ Escanea `./custom-commands/`, `./my-agents/`, `./custom-skills/`

**Ejemplo plugin.json sin paths:**
```json
{
  "name": "my-plugin",
  "version": "1.0.0"
}
```
→ Escanea `commands/`, `agents/`, `skills/` (defaults)

### Directorios por Defecto

Cuando plugin.json NO define los paths:

```
plugin-root/
├── commands/           ← Default para commands
├── agents/             ← Default para agents
├── skills/             ← Default para skills
├── hooks/hooks.json    ← Default para hooks
├── .mcp.json           ← Default para mcpServers
└── .claude-plugin/
    └── plugin.json
```

---

## Reglas de Escaneo por Tipo

### Commands

**Path determinado por:**
1. `plugin.json["commands"]` si existe
2. `./commands/` si no existe

**Patrón:**
- Si es string (directorio): Glob `<path>/*.md`
- Si es array: Usar paths exactos
- Recursivo: NO (solo archivos directos)

**Ejemplo 1: Default**
```json
// plugin.json sin "commands"
```
→ Escanea `commands/*.md`

**Ejemplo 2: Custom path**
```json
{
  "commands": "./my-commands/"
}
```
→ Escanea `my-commands/*.md`

**Ejemplo 3: Array de paths**
```json
{
  "commands": [
    "./commands/implement.md",
    "./custom/special.md"
  ]
}
```
→ Usa exactamente esos paths

**Resultado:**
```json
"commands": [
  "commands/implement.md",
  "commands/analyze.md"
]
```

---

### Agents
**Directorios escaneados:**
- `agents/` (por defecto)

**Patrón:**
- Glob: `agents/*.md`
- Recursivo: NO

**Resultado:**
```json
"agents": [
  "agents/backend-architect.md",
  "agents/frontend-architect.md"
]
```

---

### Skills
**Directorios escaneados:**
- `skills/` (por defecto)

**Patrón:**
- Glob: `skills/*/SKILL.md` (recursivo 1 nivel)
- Busca folders que contengan `SKILL.md`

**Resultado:**
```json
"skills": [
  "skills/deep-research",
  "skills/python-expert"
]
```

**Ejemplo de estructura:**
```
skills/
├── deep-research/
│   ├── SKILL.md        ✅ → indexa "skills/deep-research"
│   └── scripts/
├── python-expert/
│   └── SKILL.md        ✅ → indexa "skills/python-expert"
└── no-skill-file/
    └── README.md       ❌ NO se indexa (sin SKILL.md)
```

**Nota:** Guarda el **path del folder**, no del SKILL.md

---

### Hooks
**Archivos escaneados (en orden de prioridad):**
1. `hooks/hooks.json`
2. `settings.json` (root)

**Patrón:**
- Parsea JSON
- Extrae `hooks` object
- Flatten eventos → comandos

**Estructura esperada:**
```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": ".*",
        "hooks": [
          {
            "type": "command",
            "command": "node init.js"
          },
          {
            "type": "command",
            "command": "echo 'started'"
          }
        ]
      }
    ],
    "Stop": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "cleanup.sh"
          }
        ]
      }
    ]
  }
}
```

**Resultado (flatten):**
```json
"hooks": [
  {"event": "SessionStart", "command": "node init.js"},
  {"event": "SessionStart", "command": "echo 'started'"},
  {"event": "Stop", "command": "cleanup.sh"}
]
```

**Algoritmo de extracción:**
```python
for event_name, matchers in hooks_json["hooks"].items():
    for matcher_obj in matchers:
        for hook_obj in matcher_obj.get("hooks", []):
            if hook_obj.get("type") == "command":
                registry_hooks.append({
                    "event": event_name,
                    "command": hook_obj["command"]
                })
```

---

### MCPs
**Archivos escaneados:**
- `.mcp.json` (root)

**Patrón:**
- Parsea JSON
- Extrae `mcpServers` object
- Solo guarda **nombres** (keys)

**Estructura esperada:**
```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest"]
    },
    "serena": {
      "command": "uvx",
      "args": ["serena-mcp-server"]
    }
  }
}
```

**Resultado:**
```json
"mcps": [
  "chrome-devtools",
  "serena"
]
```

---

## Casos Especiales

### Caso 1: Plugin vacío (solo README)
```
my-plugin/
└── README.md
```

**Resultado:**
```json
{
  "name": "my-plugin",
  "source": "...",
  "commands": [],
  "agents": [],
  "skills": [],
  "hooks": [],
  "mcps": []
}
```

**Nota:** Se indexa igual, pero con arrays vacíos.

---

### Caso 2: Plugin con solo commands
```
my-plugin/
└── commands/
    ├── commit.md
    └── push.md
```

**Resultado:**
```json
{
  "name": "my-plugin",
  "source": "...",
  "commands": [
    "commands/commit.md",
    "commands/push.md"
  ],
  "agents": [],
  "skills": [],
  "hooks": [],
  "mcps": []
}
```

---

### Caso 3: Plugin con plugin.json MÍNIMO (solo metadata)
```
my-plugin/
├── .claude-plugin/
│   └── plugin.json     ← {"name": "my-plugin", "version": "1.0.0"}
├── commands/
│   └── do-thing.md
├── agents/
│   └── helper.md
├── skills/
│   └── skill1/
│       └── SKILL.md
├── hooks/
│   └── hooks.json
└── .mcp.json
```

**plugin.json:**
```json
{
  "name": "my-plugin",
  "version": "1.0.0"
}
```

**Comportamiento:**
- ✅ Lee metadata de plugin.json (name, version)
- ✅ NO hay `commands`, `agents`, etc. en plugin.json
- ✅ Escanea TODO igual en directorios por defecto
- ✅ Todos los componentes se indexan

**Resultado:**
```json
{
  "name": "my-plugin",
  "source": "...",
  "commands": ["commands/do-thing.md"],
  "agents": ["agents/helper.md"],
  "skills": ["skills/skill1"],
  "hooks": [...],
  "mcps": [...]
}
```

---

### Caso 4: Plugin SIN .claude-plugin/plugin.json (edge case)

**Comportamiento:**
- ⚠️ Genera warning: "No plugin.json found"
- ✅ Usa nombre del directorio como `name`
- ✅ Escanea componentes igual
- ⚠️ NO tiene metadata (version, description, author)

**Nota:** Esto es un edge case. Lo ideal es siempre tener plugin.json con al menos:
```json
{
  "name": "plugin-name",
  "version": "1.0.0"
}
```

---

### Caso 5: Hooks en settings.json en lugar de hooks/hooks.json
```
my-plugin/
├── settings.json      ← hooks aquí
└── commands/
```

**Prioridad:**
1. Busca `hooks/hooks.json` → no existe
2. Busca `settings.json` → existe ✅
3. Parsea hooks de settings.json

---

## plugin.json: Qué se USA vs Qué es OPCIONAL

### Se USA (Metadata - Recomendado):
- `name` → Nombre del plugin (REQUERIDO mínimo)
- `version` → Versión
- `description` → Descripción
- `author` → Autor
- `license` → Licencia
- `keywords` → Keywords
- `homepage` → Homepage
- `repository` → Repository

### Es OPCIONAL (Campos de Componentes):
- `commands` → OPCIONAL, si existe usa ese path, sino `commands/`
- `agents` → OPCIONAL, si existe usa ese path, sino `agents/`
- `skills` → OPCIONAL, si existe usa ese path, sino `skills/`
- `hooks` → OPCIONAL, si existe usa ese path, sino busca `hooks/hooks.json` o `settings.json`
- `mcpServers` → OPCIONAL, si existe usa ese path, sino busca `.mcp.json`

**Lógica de fallback:**
```python
# Pseudocódigo
commands_path = plugin_json.get("commands", "./commands/")
if is_directory(commands_path):
    scan_glob(f"{commands_path}/*.md")
elif is_array(commands_path):
    use_exact_paths(commands_path)
```

---

## Resumen

| Componente | Directorio/Archivo | Patrón | Resultado |
|------------|-------------------|--------|-----------|
| Commands | `commands/` | `*.md` | Array de paths a .md |
| Agents | `agents/` | `*.md` | Array de paths a .md |
| Skills | `skills/` | `*/SKILL.md` | Array de paths a folders |
| Hooks | `hooks/hooks.json` o `settings.json` | Parse JSON → flatten | Array de {event, command} |
| MCPs | `.mcp.json` | Parse JSON → extract keys | Array de nombres |

**Principio:** El filesystem es la fuente de verdad, NO plugin.json.
