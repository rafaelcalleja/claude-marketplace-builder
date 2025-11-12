# Plugin Curator - Command Examples

Ejemplos prácticos de cada comando con inputs/outputs reales.

---

## Comando 1: `add-plugin`

### Ejemplo 1.1: Plugin local

**Input:**
```bash
python curator.py add-plugin ../plugins/superclaude-framework
```

**Proceso interno:**
1. Detecta que es path local (no URL)
2. Lee `.claude-plugin/plugin.json` (si existe) - SOLO para metadata
3. **Escanea SIEMPRE directorios por defecto** (aunque no estén en plugin.json):
   - `commands/*.md` → 12 archivos encontrados
   - `agents/*.md` → 8 archivos encontrados
   - `skills/*/SKILL.md` → 5 folders encontrados
   - `hooks/hooks.json` o `settings.json` → 3 eventos con 5 comandos
   - `.mcp.json` → 2 servidores
4. Actualiza `registry.json`

**Nota:** plugin.json puede NO tener `commands`, `agents`, etc. y aún así el plugin tenerlos en los folders por defecto.

**Output (stdout):**
```
✓ Indexed superclaude-framework
  - 12 commands
  - 8 agents
  - 5 skills
  - 5 hooks
  - 2 MCPs
```

**registry.json generado:**
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "superclaude-framework",
      "source": "../plugins/superclaude-framework",
      "commands": [
        "commands/implement.md",
        "commands/analyze.md",
        "commands/design.md",
        "commands/test.md",
        "commands/troubleshoot.md",
        "commands/document.md",
        "commands/build.md",
        "commands/cleanup.md",
        "commands/explain.md",
        "commands/improve.md",
        "commands/git.md",
        "commands/research.md"
      ],
      "agents": [
        "agents/backend-architect.md",
        "agents/frontend-architect.md",
        "agents/devops-architect.md",
        "agents/security-engineer.md",
        "agents/performance-engineer.md",
        "agents/quality-engineer.md",
        "agents/refactoring-expert.md",
        "agents/learning-guide.md"
      ],
      "skills": [
        "skills/deep-research",
        "skills/business-panel-experts",
        "skills/python-expert",
        "skills/system-architect",
        "skills/technical-writer"
      ],
      "hooks": [
        {
          "event": "SessionStart",
          "command": "python ${CLAUDE_PLUGIN_ROOT}/scripts/session-init.py"
        },
        {
          "event": "Stop",
          "command": "python ${CLAUDE_PLUGIN_ROOT}/scripts/cleanup.py"
        },
        {
          "event": "UserPromptSubmit",
          "command": "python ${CLAUDE_PLUGIN_ROOT}/scripts/log-prompt.py"
        }
      ],
      "mcps": [
        "sequential-thinking",
        "tavily"
      ]
    }
  ]
}
```

---

### Ejemplo 1.2: Plugin remoto (Git)

**Input:**
```bash
python curator.py add-plugin https://github.com/getty104/claude-code-marketplace
```

**Proceso interno:**
1. Detecta que es URL (tiene `https://` o `.git`)
2. Crea temp dir: `/tmp/curator-abc123/`
3. Clona: `git clone --depth 1 <url> /tmp/curator-abc123/`
4. Lee estructura del temp dir
5. Escanea componentes
6. Construye entrada del registry
7. **Limpia temp dir:** `rm -rf /tmp/curator-abc123/`
8. Guarda registry

**Output (stdout):**
```
📥 Cloning plugin...
✓ Indexed getty104
  - 5 commands
  - 3 agents
  - 5 skills
  - 2 hooks
  - 4 MCPs
```

**registry.json:**
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "getty104",
      "source": "https://github.com/getty104/claude-code-marketplace",
      "commands": [
        "commands/exec-issue.md",
        "commands/fix-review-point.md",
        "commands/fix-review-point-loop.md",
        "commands/general-task.md",
        "commands/create-worktree.md"
      ],
      "agents": [
        "agents/github-issue-implementer.md",
        "agents/pr-reviewer.md",
        "agents/general-purpose-assistant.md"
      ],
      "skills": [
        "skills/create-git-worktree",
        "skills/high-quality-commit",
        "skills/react-tailwind-markup",
        "skills/read-unresolved-pr-comments",
        "skills/resolve-pr-comments"
      ],
      "hooks": [
        {
          "event": "Stop",
          "command": "afplay /System/Library/Sounds/Funk.aiff"
        },
        {
          "event": "Stop",
          "command": "${CLAUDE_PLUGIN_ROOT}/scripts/remove-merged-worktrees.sh"
        }
      ],
      "mcps": [
        "chrome-devtools",
        "serena",
        "context7",
        "next-devtools"
      ]
    }
  ]
}
```

---

### Ejemplo 1.3: Plugin sin plugin.json

**Input:**
```bash
python curator.py add-plugin ../plugins/simple-commands
```

**Estructura del plugin:**
```
simple-commands/
├── commands/
│   ├── commit.md
│   └── push.md
└── README.md
```
*Nota: No tiene `.claude-plugin/plugin.json`*

**Proceso interno:**
1. ⚠️ No encuentra `.claude-plugin/plugin.json` → usa nombre del directorio
2. **Escanea IGUAL directorios por defecto** (commands/, agents/, skills/, etc.)
3. Encuentra 2 comandos en `commands/`
4. No encuentra agents/, skills/, hooks/, mcps/
5. Crea entrada con lo encontrado

**Output:**
```
⚠️ No plugin.json found, using directory name: simple-commands
✓ Indexed simple-commands
  - 2 commands
  - 0 agents
  - 0 skills
  - 0 hooks
  - 0 MCPs
```

**registry.json:**
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "simple-commands",
      "source": "../plugins/simple-commands",
      "commands": [
        "commands/commit.md",
        "commands/push.md"
      ],
      "agents": [],
      "skills": [],
      "hooks": [],
      "mcps": []
    }
  ]
}
```

---

## Comando 2: `add-marketplace`

### Ejemplo 2.1: Marketplace local

**Input:**
```bash
python curator.py add-marketplace ../.claude-plugin/marketplace.json
```

**marketplace.json:**
```json
{
  "name": "My Marketplace",
  "description": "Collection of productivity plugins",
  "plugins": [
    {
      "name": "superclaude-framework",
      "source": "../plugins/superclaude-framework"
    },
    {
      "name": "claudekit-skills",
      "source": "../plugins/claudekit-skills"
    },
    {
      "name": "personal-ai-infrastructure",
      "source": "../plugins/personal-ai-infrastructure"
    }
  ]
}
```

**Proceso interno:**
1. Lee marketplace.json
2. Itera sobre cada plugin en `plugins[]`
3. Para cada uno, llama a `add-plugin(plugin.source)`
4. Acumula todos en registry

**Output:**
```
📦 Processing marketplace...
✓ Indexed superclaude-framework (12 commands, 8 agents, 5 skills, 5 hooks, 2 MCPs)
✓ Indexed claudekit-skills (7 commands, 1 agent, 14 skills, 0 hooks, 0 MCPs)
✓ Indexed personal-ai-infrastructure (4 commands, 6 agents, 9 skills, 3 hooks, 3 MCPs)

✓ Marketplace indexed
  - 3 plugins
  - 23 commands
  - 15 agents
  - 28 skills
  - 8 hooks
  - 5 MCPs
```

---

### Ejemplo 2.2: Marketplace remoto

**Input:**
```bash
python curator.py add-marketplace https://github.com/rafaelcalleja/claude-market-place
```

**Proceso interno:**
1. Crea temp: `/tmp/curator-xyz789/`
2. Clona: `git clone --depth 1 <url> /tmp/curator-xyz789/`
3. Lee `/tmp/curator-xyz789/.claude-plugin/marketplace.json`
4. Para cada plugin en marketplace:
   - Resuelve path relativo desde marketplace: `/tmp/curator-xyz789/plugins/superclaude-framework`
   - Llama `add-plugin` con ese path
5. Limpia temp: `rm -rf /tmp/curator-xyz789/`

**Output:**
```
📥 Cloning marketplace...
📦 Processing marketplace...
✓ Indexed superclaude-framework (12 commands, ...)
✓ Indexed claudekit-skills (7 commands, ...)
✓ Indexed personal-ai-infrastructure (4 commands, ...)

✓ Marketplace indexed
  - 3 plugins
  - 247 total components
```

---

## Comando 3: `select`

### Ejemplo 3.1: Selección básica

**Pre-requisito:** registry.json ya existe con 2 plugins indexados

**Input:**
```bash
python curator.py select
```

**TUI mostrado:**
```
┌─ Plugin Curator ────────────────────────────────────────┐
│                                                          │
│ → [ ] [getty104] command: exec-issue                    │
│   [ ] [getty104] command: fix-review-point              │
│   [ ] [getty104] agent: github-issue-implementer        │
│   [ ] [getty104] skill: create-git-worktree             │
│   [ ] [getty104] hook: Stop                             │
│   [ ] [getty104] mcp: chrome-devtools                   │
│   [ ] [superclaude] command: implement                  │
│   [ ] [superclaude] command: analyze                    │
│   [ ] [superclaude] agent: backend-architect            │
│                                                          │
│ ↑↓: Navigate | Space: Toggle | Enter: Confirm | q: Quit │
└──────────────────────────────────────────────────────────┘
```

**Usuario navega y selecciona:**
1. ↓ (cursor a `fix-review-point`)
2. Space (toggle checkbox)
3. ↓↓ (cursor a `github-issue-implementer`)
4. Space (toggle)
5. ↓↓↓ (cursor a `Stop` hook)
6. Space (toggle)
7. Enter (confirmar)

**TUI final antes de Enter:**
```
┌─ Plugin Curator ────────────────────────────────────────┐
│                                                          │
│   [ ] [getty104] command: exec-issue                    │
│   [x] [getty104] command: fix-review-point              │
│   [x] [getty104] agent: github-issue-implementer        │
│   [ ] [getty104] skill: create-git-worktree             │
│ → [x] [getty104] hook: Stop                             │
│   [ ] [getty104] mcp: chrome-devtools                   │
│   [ ] [superclaude] command: implement                  │
│   [ ] [superclaude] command: analyze                    │
│   [ ] [superclaude] agent: backend-architect            │
│                                                          │
│ ↑↓: Navigate | Space: Toggle | Enter: Confirm | q: Quit │
└──────────────────────────────────────────────────────────┘
```

**Output (stdout):**
```
getty104:command:commands/fix-review-point.md
getty104:agent:agents/github-issue-implementer.md
getty104:hook:Stop
```

**Uso del output:**
```bash
# Guardar selección en archivo
python curator.py select > selected.txt

# Usar en pipeline
python curator.py select | while read line; do
  echo "Selected: $line"
done
```

---

### Ejemplo 3.2: Selección múltiple de hooks

**registry.json tiene:**
```json
{
  "plugins": [
    {
      "name": "hook-sounds",
      "hooks": [
        {"event": "SessionStart", "command": "play start.wav"},
        {"event": "SessionEnd", "command": "play end.wav"},
        {"event": "Stop", "command": "play stop.wav"},
        {"event": "Stop", "command": "cleanup.sh"}
      ]
    }
  ]
}
```

**TUI:**
```
┌─ Plugin Curator ────────────────────────────────────────┐
│                                                          │
│   [ ] [hook-sounds] hook: SessionStart                  │
│   [ ] [hook-sounds] hook: SessionEnd                    │
│ → [x] [hook-sounds] hook: Stop                          │
│   [x] [hook-sounds] hook: Stop                          │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

*Nota: Aparecen 2 entradas "Stop" porque hay 2 comandos diferentes para ese evento*

**Output (selecciona ambos Stop):**
```
hook-sounds:hook:Stop:0
hook-sounds:hook:Stop:1
```

---

### Ejemplo 3.3: Registry vacío

**Input:**
```bash
python curator.py select
```

**registry.json:**
```json
{
  "version": "1.0",
  "plugins": []
}
```

**Output:**
```
⚠ Registry is empty
Run 'add-marketplace' or 'add-plugin' first
```

**Exit code:** 1

---

## Flujo completo de ejemplo

```bash
# 1. Crear registry vacío (automático al primer comando)
python curator.py add-plugin https://github.com/getty104/claude-code-marketplace

# Output:
# 📥 Cloning plugin...
# ✓ Indexed getty104
#   - 5 commands
#   - 3 agents
#   - 5 skills
#   - 2 hooks
#   - 4 MCPs

# 2. Añadir otro plugin
python curator.py add-plugin ../plugins/superclaude-framework

# Output:
# ✓ Indexed superclaude-framework
#   - 12 commands
#   - 8 agents
#   - 5 skills
#   - 5 hooks
#   - 2 MCPs

# 3. Ver registry.json (opcional)
cat registry.json
# {
#   "version": "1.0",
#   "plugins": [
#     { "name": "getty104", ... },
#     { "name": "superclaude-framework", ... }
#   ]
# }

# 4. Seleccionar componentes
python curator.py select

# TUI se abre, usuario selecciona, presiona Enter

# Output:
# getty104:command:commands/exec-issue.md
# superclaude:agent:agents/backend-architect.md
# superclaude:hook:SessionStart

# 5. Usar selección
python curator.py select > my-selection.txt
cat my-selection.txt
# getty104:command:commands/exec-issue.md
# superclaude:agent:agents/backend-architect.md
# superclaude:hook:SessionStart
```

---

## Casos especiales

### Error: Git no instalado

**Input:**
```bash
python curator.py add-plugin https://github.com/user/plugin
```

**Output:**
```
❌ Error: git command not found
Install git to clone remote plugins
```

**Exit code:** 1

---

### Error: Plugin no válido

**Input:**
```bash
python curator.py add-plugin https://github.com/torvalds/linux
```

**Output:**
```
📥 Cloning plugin...
⚠ Warning: No commands, agents, skills, hooks, or MCPs found
✓ Indexed linux
  - 0 commands
  - 0 agents
  - 0 skills
  - 0 hooks
  - 0 MCPs
```

*Nota: No falla, solo indexa vacío*

---

### Re-indexar plugin (actualizar)

**Input:**
```bash
# Primera vez
python curator.py add-plugin ../plugins/my-plugin
# ✓ Indexed my-plugin (5 commands)

# Modificar plugin (añadir más comandos)

# Segunda vez (mismo comando)
python curator.py add-plugin ../plugins/my-plugin
# ✓ Updated my-plugin (7 commands)
```

**Comportamiento:** Reemplaza entrada anterior en registry con nueva.

---

## Resumen de comandos

| Comando | Input | Output | Side Effects |
|---------|-------|--------|--------------|
| `add-plugin <url-or-path>` | URL o path local | Mensaje de éxito + conteo | Actualiza `registry.json` |
| `add-marketplace <url-or-path>` | URL o path a marketplace.json | Mensaje + conteo total | Actualiza `registry.json` |
| `select` | Ninguno (interactivo) | Lista de selecciones (stdout) | Ninguno (read-only) |
