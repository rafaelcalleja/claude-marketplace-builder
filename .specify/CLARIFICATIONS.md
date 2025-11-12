# Plugin Curator - Clarifications

**Date:** 2025-11-11
**Status:** Final

---

## Final Decision: Simple Paths-Based Registry

### Registry Format

**Approved Structure:**
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "plugin-name",
      "source": "url-or-path",
      "commands": ["paths/to/files.md"],
      "agents": ["paths/to/files.md"],
      "skills": ["paths/to/folders"],
      "hooks": [{"event": "Name", "command": "script"}],
      "mcps": ["server-names"]
    }
  ]
}
```

---

## Component Format Decisions

### Commands & Agents
**Decision:** Array of file paths (relative to plugin root)

**Format:**
```json
"commands": [
  "commands/exec-issue.md",
  "commands/fix-review-point.md"
]
```

**NOT:**
```json
"commands": [
  {
    "name": "exec-issue",
    "description": "...",
    "file": "commands/exec-issue.md"
  }
]
```

**Reasoning:**
- plugin.json already has paths only
- No need to duplicate name/description
- Keeps registry minimal
- Name can be extracted from filename or frontmatter

---

### Skills
**Decision:** Array of folder paths (containing SKILL.md)

**Format:**
```json
"skills": [
  "skills/create-git-worktree",
  "skills/high-quality-commit"
]
```

**NOT:**
```json
"skills": [
  "skills/create-git-worktree/SKILL.md"
]
```

**Reasoning:**
- Skills are directories, not files
- SKILL.md is inside the folder
- Consistent with Claude Code conventions

---

### Hooks
**Decision:** Array of {event, command} pairs

**Format:**
```json
"hooks": [
  {
    "event": "SessionStart",
    "command": "node ${CLAUDE_PLUGIN_ROOT}/scripts/init.js"
  },
  {
    "event": "Stop",
    "command": "afplay /System/Library/Sounds/Funk.aiff"
  }
]
```

**NOT:**
```json
"hooks": [
  {
    "event": "SessionStart",
    "matchers": [...],
    "actions": [...]
  }
]
```

**Reasoning:**
- One hook can have multiple commands → multiple entries
- Flatten matchers/actions to simple event → command mapping
- Easier to select individual hooks in TUI
- Same event can appear multiple times (different commands)

---

### MCPs
**Decision:** Array of server names only

**Format:**
```json
"mcps": [
  "chrome-devtools",
  "serena",
  "next-devtools"
]
```

**NOT:**
```json
"mcps": [
  {
    "name": "chrome-devtools",
    "command": "npx",
    "args": ["chrome-devtools-mcp@latest"]
  }
]
```

**Reasoning:**
- Full config is in .mcp.json
- Registry only needs names for selection
- Reduces duplication

---

## Temp Clone Pattern

**Decision:** Clone to temp, extract, cleanup immediately

**Pattern:**
```python
import tempfile
import shutil

temp_dir = None
try:
    temp_dir = tempfile.mkdtemp(prefix="curator-")
    subprocess.run(["git", "clone", "--depth", "1", url, temp_dir])

    # Extract all paths
    commands = glob(temp_dir + "/commands/*.md")
    agents = glob(temp_dir + "/agents/*.md")
    # ... etc

    # Add to registry
    registry["plugins"].append({
        "name": plugin_name,
        "source": url,
        "commands": [relative_path(c) for c in commands],
        ...
    })
finally:
    if temp_dir and Path(temp_dir).exists():
        shutil.rmtree(temp_dir)
```

**Benefits:**
- No persistent cache
- No cleanup commands needed
- Simple and stateless

---

## Selection Output Format

**Decision:** Print one line per selected item

**Format:**
```
plugin-name:type:path
```

**Examples:**
```
getty104:command:commands/exec-issue.md
getty104:agent:agents/github-issue-implementer.md
getty104:skill:skills/create-git-worktree
getty104:hook:SessionStart
getty104:mcp:chrome-devtools
```

**NOT:**
```json
{
  "commands": ["..."],
  "agents": ["..."]
}
```

**Reasoning:**
- Easy to parse (split by `:`)
- One item per line (pipeable)
- Type-agnostic format

---

## Example Registry

**Real example from GitHub plugins:**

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
        "commands/create-worktree.md"
      ],
      "agents": [
        "agents/github-issue-implementer.md",
        "agents/pr-reviewer.md"
      ],
      "skills": [
        "skills/create-git-worktree",
        "skills/high-quality-commit"
      ],
      "hooks": [
        {
          "event": "SessionStart",
          "command": "node ${CLAUDE_PLUGIN_ROOT}/scripts/init-config.js"
        },
        {
          "event": "Stop",
          "command": "afplay /System/Library/Sounds/Funk.aiff"
        }
      ],
      "mcps": [
        "chrome-devtools",
        "serena"
      ]
    }
  ]
}
```

---

## Status

- [x] Registry format finalized
- [x] Component formats decided
- [x] Temp clone pattern defined
- [x] Selection output format specified
- [x] Real example created
- [ ] SPEC.md updated
- [ ] PLAN.md updated
- [ ] Implementation
